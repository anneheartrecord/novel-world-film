#!/usr/bin/env python3
"""Story arc -> copy briefs -> narration script. The world-first arc lives here.

  python3 tools/plan_copy.py lint     outline.json               # check the arc before any copy is written
  python3 tools/plan_copy.py briefs   outline.json [--out copy]  # copy/00/brief.json (cold open), 01..N (chapters), coda
  python3 tools/plan_copy.py cards    outline.json [--copy copy] # copy/cards/brief.json, once every section is written
  python3 tools/plan_copy.py assemble outline.json [--copy copy] [--script audio/script.txt] [--cards audio/cards.json]

The arc follows the most-liked films of one leading account in this format (docs/story-arc.md):
  cold open  3-5 lines showing the book's own core device (opening.device) from far to near, then "this is the world
             of <book>", then the core rule; the device keeps coming back in the chapters
  chapters   one layer of the world each, 2-4 minutes, written as a chain that derives the chapter's claim from the
             rules instead of listing names; never retelling the protagonist's plot; may end on a question
  coda       the protagonist wakes up / steps in, named in the last lines: the story starts here
  cards      silent text in the gaps between chapters: a title card with a three-item subtitle before chapter 1,
             a card with the nav word and three items before every later chapter, and an end card after the last
             line (上集完 and the next part's title for a part one, a short closing line written by the model otherwise)
Briefs go to the copy model through charles-video-maker's gemini_copy.py (gen, then check); this script never writes a
narration line or a card itself. `assemble` stitches the approved copy into the script format tools/build_world.py
reads and the cards into audio/cards.json for tools/cards.py.
"""
import argparse, json, os, re, sys

LAYERS = ['setting', 'power', 'faction', 'rules', 'place', 'history', 'ending']
LINE_SEC = 4.8          # a beat becomes one line of ~20 spoken characters
SLOT_SEC = {'open': 6.0, 'body': 6.5, 'coda': 7.0}
CARD_SEC, END_SEC = 4.0, 2.4   # card slots: at most 16 and 10 characters (the copy check caps a slot at max_sec * cps)
# a listing line: an explicit enumerator, or three or more items joined by 、. The reference films stay at 0-2.2 of
# these per 1000 spoken characters; the first 玄鉴仙族 sample's power chapter had 30, and sounded like a roll call.
LIST_RE = re.compile(r'依次|一共|分别|包括')
ENUM_RE = re.compile(r'[^，。：；、\s,]{1,8}(?:、[^，。：；、\s,]{1,8}){2,}')
LIST_MAX = 5.0          # per 1000 spoken characters in one written chapter

COMMON = ('这是一条二十分钟上下的横版长视频，标题是一口气看懂《{book}》世界全图。它按世界本身的结构讲，不按小说剧情顺序复述，'
          '观众听完要能在脑子里拼出这个世界的全图，并且明白这个世界的规矩说到底是什么：{theme}。每一章都往这件事上推。'
          '全篇第三人称平静陈述：不用你做主语，不问观众问题，不自我介绍，'
          '不在结尾求评论。短句，一句只说一件事，名词第一次出现时用某某叫什么的说法交代清楚。'
          '句与句靠可、但是、所以、于是这类词推进，不堆形容词。标点一律中文全角，不用引号或尖角括号包普通词语。')
OPEN = ('这是全片的冷开场。前 {n} 个 slot 是画面，画的是这本书独有的东西：{device}。按 scene 里给的要素从远到近写，'
        '只写看得见的东西，不解释，不下结论。它在后面每一章都还会出现，第一次出现就要让人记住它的样子。'
        '接着一句点出这里是《{book}》的世界。最后一句给出这个世界最核心的一条规则。'
        '冷开场里不出现主角的名字，就算这件东西属于主角，也只写东西，不写人；不说今天我们来讲，也不预告后面讲什么。')
BODY = ('这一章讲世界的{layer_zh}，要推出的结论是：{claim}。按推演写，不按名单写：每一句从上一句推出来，'
        '用所以、于是、可、这就意味着，把一条规则推到它的后果，结论那个 slot 把它直接说出来。'
        '一串名字、等级、地名，只说后面还会用到的一两个，其余不提，也不用依次是、一共有、分别是这类说法报名单。'
        '{device}不顺着主角的经历讲，需要举例时用一个身份来说，比如一个修行者、一个参与者，不用主角的名字。{take}{give}')
DEVICE = '冷开场里的{device}在这一章出现时，直接用它举例，让观众认出它。'
CARDS = ('这一份不是旁白，是片子里不念出来的几张字卡，停在屏幕中央，章与章之间没有旁白的那几秒。'
         'narration 是已经写好的全片旁白，按段给出。副题都是三个短语，用 · 隔开，前后各空一格，'
         '每个短语尽量是一个数量词加一个具体的东西，比如 一颗眼球 · 三种回响 · 二十五只眼睛，或者 七位正神 · 二十二条途径 · 一座蒸汽之城。'
         '每个短语都要从 narration 里原样摘出来，一个字都不改，不另起说法；三个短语按旁白里出现的顺序排。'
         '有片尾字卡时，它是一句不超过八个字的话，把全片收住，比如 十日，终焉。可以不从旁白里摘。'
         '标题、简介、tags 照常写，不会用到。')
TAKE = '上一章最后抛了一个问题：{q}。本章第一句先接住这个问题，再往下讲。'
GIVE = '本章最后一个 slot 用一句话抛出这个问题，不回答：{q}。'
CODA = ('这是全片的尾声：把镜头交给主角。只写画面和动作，比如他在哪里醒来、看到了什么、身上发生了什么。'
        '倒数第二句才说出他的名字，最后一句让故事从这里开始，可以呼应冷开场里的{device}。不总结全片，不升华。')
LAYER_ZH = {'setting': '地理与时间', 'power': '力量体系', 'faction': '势力与等级', 'rules': '运转规则',
            'place': '关键地点', 'history': '历史与真相', 'ending': '终局'}


def load(p):
    o = json.load(open(p, encoding='utf-8'))
    o.setdefault('part', 'full'); o.setdefault('cps', 4.2); o.setdefault('protagonist', []); o.setdefault('card_title', '世界全图')
    return o


def is_list(s):
    return bool(LIST_RE.search(s) or ENUM_RE.search(s))


def list_hits(text):
    return len(LIST_RE.findall(text)) + len(ENUM_RE.findall(text))


def spoken(text):
    return len(re.sub(r'[\s，。：；！？、（）《》—…·]', '', text))


def ch_text(c):
    return ''.join(c.get('beats', [])) + c.get('bridge', '') + c.get('claim', '')


def est(beats):
    return len(beats) * LINE_SEC


def lint(o):
    err, warn = [], []
    op, chs, coda = o.get('opening') or {}, o.get('chapters') or [], o.get('coda')
    if len(op.get('image') or []) < 3: err.append('opening.image: give 3-5 visual elements of the core device, far to near')
    if not op.get('core_rule'): err.append('opening.core_rule: the one rule that follows "this is the world of ..."')
    if not o.get('theme'): err.append('theme: the one thing the film argues about this world, e.g. in this world you cultivate as a clan, not alone')
    dev, img = op.get('device') or [], ''.join(op.get('image') or [])
    if not dev: err.append('opening.device: the book\'s own core device the cold open shows and the chapters keep using '
                           '(a train and a throne, a bronze table with 22 chairs), not scenery any novel could have')
    for d in dev:
        if d not in img: err.append(f'opening.device {d} is not in opening.image: the cold open has to show it')
    if dev and chs:
        hit = [i for i, c in enumerate(chs) if any(d in ch_text(c) for d in dev)]
        if not hit: err.append(f'opening.device {"、".join(dev)} never comes back in a chapter: the cold open sets it up, the chapters pay it off')
        elif len(hit) < len(chs) / 2: warn.append(f'opening.device comes back in {len(hit)} of {len(chs)} chapters; the reference films keep using it')
    terms = [k for k in dict.fromkeys(o.get('keep_terms', []) + dev) if k in img]
    gone = [k for k in terms if not any(k in ch_text(c) for c in chs)]
    if gone: warn.append(f'opening nouns that never come back in a chapter: {"、".join(gone)}; show what the film will explain, not scenery')
    if not chs: err.append('no chapters')
    elif not 4 <= len(chs) <= 10: warn.append(f'{len(chs)} chapters: the reference films use 4-10, about 2-4 minutes each (fine for a preview)')
    t_open = est(op.get('image', [])) + 2 * LINE_SEC
    if t_open > 50: warn.append(f'cold open ~{t_open:.0f}s: chapter 1 starts at 24-52s in the reference films')
    names = [n for n in o['protagonist'] if n]
    early = o['part'] != 'part2'   # a part one (or a single full film) keeps the protagonist out until the coda
    if o['part'] == 'part1' and not coda: warn.append('part1 without a coda: the reference part ones end on the protagonist waking up')
    hist = [i for i, c in enumerate(chs) if c.get('layer') == 'history']
    for i, c in enumerate(chs):
        tag = f'chapter {i + 1} {c.get("nav", "")}·{c.get("name", "")}'
        if not c.get('nav'): err.append(f'{tag}: nav word missing (one character, shown top left)')
        if not c.get('claim'): err.append(f'{tag}: claim missing: the one sentence this chapter derives from its rules')
        lists = [b for b in c.get('beats', []) if is_list(b)]
        if len(lists) > 1: warn.append(f'{tag}: {len(lists)} beats are lists ({lists[0][:16]}...); keep the one or two names the film uses again and derive, don\'t enumerate')
        if c.get('layer') not in LAYERS: warn.append(f'{tag}: layer should be one of {", ".join(LAYERS)}')
        s = est(c.get('beats', []))
        if not 110 <= s <= 330: warn.append(f'{tag}: ~{s:.0f}s from {len(c.get("beats", []))} beats; aim for 25-60 beats (110-330s, about 2-4 minutes)')
        text = json.dumps([c.get('beats'), c.get('bridge')], ensure_ascii=False)
        if early:
            for n in names:
                if n in text: err.append(f'{tag}: names the protagonist {n}; the body explains the world, the protagonist waits for the coda')
        ids = {f['id']: f for f in c.get('facts', [])}
        for n in c.get('nums', []):
            f = ids.get(n[2] if len(n) > 2 else None)
            if not f: err.append(f'{tag}: big number {n[0]} has no fact id (third item)')
            elif not f.get('chapter'): warn.append(f'{tag}: big number {n[0]} cites {f["id"]} with no chapter; on-screen numbers need a chapter, not the book page')
        for f in c.get('facts', []):
            if not f.get('source'): err.append(f'{tag}: fact {f.get("id")} has no source')
    for n in names:
        if n in json.dumps(op, ensure_ascii=False) and early: err.append(f'cold open names the protagonist {n}; he waits for the coda')
    if hist and o['part'] in ('full', 'part1') and hist[0] < len(chs) * .6:
        warn.append(f'history is chapter {hist[0] + 1} of {len(chs)}: the reference part ones keep it in the last third')
    total = t_open + sum(est(c.get('beats', [])) for c in chs) + (est(coda.get('beats', [])) if coda else 0)
    return err, warn, total


def cmd_lint(o):
    err, warn, total = lint(o)
    print(f'《{o["book"]}》 {o["part"]}  cold open + {len(o.get("chapters", []))} chapters'
          f'{" + coda" if o.get("coda") else ""}  ~{total / 60:.1f} min at {LINE_SEC}s a line')
    for i, c in enumerate(o.get('chapters', [])):
        print(f'  {i + 1:2d} {c.get("nav", "?")}·{c.get("name", "")}  {c.get("layer", "?"):8s} {len(c.get("beats", [])):3d} beats ~{est(c.get("beats", [])) / 60:.1f} min')
    for e in err: print('ERROR', e)
    for w in warn: print('warn ', w)
    return 1 if err else 0


def slots(beats, kind, roles=None):
    return [{'id': f'L{i}', 'role': (roles[i] if roles and i < len(roles) else ('尾声' if kind == 'coda' else '推演')),
             'scene': b, 'max_sec': SLOT_SEC[kind]} for i, b in enumerate(beats)]


def brief(o, idx, nav, name, kind, beats, facts, notes, roles=None, prev=''):
    b = {'platform': 'douyin', 'cps': o['cps'],
         'topic': f'一口气看懂《{o["book"]}》世界全图 · ' + ('冷开场' if kind == 'open' else '尾声' if kind == 'coda' else f'第 {idx} 章：{name}'),
         'chapter': {'index': idx, 'nav': nav, 'name': name, 'previous_chapter_last_lines': prev},
         'audience': o.get('audience', '刷抖音的年轻网文读者，有人读过这本书，有人只听过名字；要听一遍就懂整本书的世界'),
         'angle': name, 'facts': [{'text': f['text'], 'source': f.get('source', '')} for f in facts],
         # gemini_copy check treats keep_terms as must-appear, so only pass the ones this section's beats plan to say
         # (a fact can name something the section must not say yet, like the cold open's device owner)
         'keep_terms': [k for k in o.get('keep_terms', []) if k in ''.join(beats)],
         'notes': COMMON.format(book=o['book'], theme=o.get('theme', '')) + notes}
    if kind == 'open': roles = ['开场画面'] * len(beats[:-2]) + ['点题', '核心规则']
    b['slots'] = slots(beats, kind, roles)
    if o.get('reference'): b['reference'] = o['reference']
    return b


def cmd_briefs(o, out):
    op, chs, coda = o['opening'], o['chapters'], o.get('coda')
    dev = '、'.join(op.get('device', []))
    jobs = [('00', brief(o, 0, '', '冷开场', 'open', op['image'] + [f'这里是《{o["book"]}》的世界', op['core_rule']],
                         op.get('facts', []), OPEN.format(book=o['book'], device=dev, n=len(op['image']))))]
    for i, c in enumerate(chs):
        take = TAKE.format(q=chs[i - 1]['bridge']) if i and chs[i - 1].get('bridge') else ''
        give = GIVE.format(q=c['bridge']) if c.get('bridge') else ''
        beats = c['beats'] + [f'落到本章结论：{c["claim"]}'] + ([f'抛出问题：{c["bridge"]}'] if c.get('bridge') else [])
        roles = ['推演'] * len(c['beats']) + ['结论'] + (['抛问题'] if c.get('bridge') else [])
        used = '、'.join(d for d in op.get('device', []) if d in ch_text(c))
        b = brief(o, i + 1, c['nav'], c['name'], 'body', beats, c.get('facts', []),
                  BODY.format(layer_zh=LAYER_ZH.get(c.get('layer'), c.get('layer', '')), claim=c['claim'],
                              device=DEVICE.format(device=used) if used else '', take=take, give=give), roles)
        if c.get('nums'): b['big_nums'] = [n[:2] for n in c['nums']]
        jobs.append((f'{i + 1:02d}', b))
    if coda: jobs.append(('coda', brief(o, len(chs) + 1, chs[-1]['nav'], '尾声', 'coda', coda['beats'], coda.get('facts', []), CODA.format(device=dev))))
    for key, b in jobs:
        d = os.path.join(out, key); os.makedirs(d, exist_ok=True)
        json.dump(b, open(os.path.join(d, 'brief.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(jobs)} briefs in {out}/. Write each with the copy model, one at a time so the next can quote the last line:')
    for key, _ in jobs:
        print(f'  python3 $S/scripts/gemini_copy.py gen {out}/{key}/brief.json {out}/{key}/copy.json && '
              f'python3 $S/scripts/gemini_copy.py check {out}/{key}/brief.json {out}/{key}/copy.json')
    print('After each chapter, rerun `briefs` only if you change the outline; previous_chapter_last_lines is filled by `assemble --link`.')
    print('When every section passes check: python3 tools/plan_copy.py cards <outline>, then gen and check copy/cards the same way.')


def read_copy(d, ids=False):
    p = os.path.join(d, 'copy.json')
    if not os.path.exists(p): sys.exit(f'missing {p}: write it with gemini_copy.py gen first')
    ls = json.load(open(p, encoding='utf-8'))['lines']
    return {l['id']: l['text'].strip() for l in ls} if ids else [l['text'].strip() for l in ls]


def cmd_cards(o, cdir):
    """one brief for every card in the film, written after the narration so each subtitle can quote it"""
    chs, coda = o['chapters'], o.get('coda')
    nar = {'冷开场': read_copy(os.path.join(cdir, '00'))}
    for i, c in enumerate(chs): nar[f'第 {i + 1} 章 {c["nav"]}·{c["name"]}'] = read_copy(os.path.join(cdir, f'{i + 1:02d}'))
    if coda: nar['尾声'] = read_copy(os.path.join(cdir, 'coda'))
    sl = [{'id': 'K1', 'role': '片名卡副题', 'max_sec': CARD_SEC,
           'scene': f'冷开场点题之后、第 1 章之前的片名卡。大字是 {o["book"]}·{o["card_title"]}，这一句写大字下面的副题：'
                    '三个短语概括整条片子，从全片旁白里摘。'}]
    for i, c in enumerate(chs[1:], 2):
        sl.append({'id': f'K{i}', 'role': '章卡副题', 'max_sec': CARD_SEC,
                   'scene': f'第 {i} 章 {c["name"]} 开始前的章卡。大字是导航字 {c["nav"]}，这一句写大字下面的副题：'
                            f'三个短语概括这一章，只从第 {i} 章的旁白里摘。'})
    if o['part'] != 'part1':   # a part one ends on a fixed card: 上集完 and the next part's title
        sl.append({'id': 'KE', 'role': '片尾字卡', 'max_sec': END_SEC,
                   'scene': f'最后一句旁白念完之后停在屏幕中央的一行字，不超过八个字，收住全片要讲清的那件事：{o.get("theme", "")}'})
    facts = [f for sec in [o['opening']] + chs + ([coda] if coda else []) for f in sec.get('facts', [])]
    b = {'platform': 'douyin', 'cps': o['cps'], 'topic': f'一口气看懂《{o["book"]}》世界全图 · 字卡',
         'audience': o.get('audience', ''), 'angle': '字卡', 'facts': [{'text': f['text'], 'source': f.get('source', '')} for f in facts],
         'keep_terms': [], 'notes': CARDS, 'narration': nar, 'slots': sl}
    d = os.path.join(cdir, 'cards'); os.makedirs(d, exist_ok=True)
    json.dump(b, open(os.path.join(d, 'brief.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{d}/brief.json: {len(sl)} cards. Write and check it like the sections:')
    print(f'  python3 $S/scripts/gemini_copy.py gen {d}/brief.json {d}/copy.json --model gemini-4-hydrogen-high && '
          f'python3 $S/scripts/gemini_copy.py check {d}/brief.json {d}/copy.json')
    print('then assemble again: it checks every subtitle item against the narration and writes audio/cards.json')


def items(sub):
    return [x.strip() for x in re.split(r'\s*·\s*', sub) if x.strip()]


def check_cards(o, blocks, cdir):
    """copy/cards/copy.json -> (errors, cards); every subtitle item has to be quoted from the narration it sums up"""
    k = read_copy(os.path.join(cdir, 'cards'), ids=True)
    chs, err, cards = o['chapters'], [], []
    flat = lambda ls: re.sub(r'\s', '', ''.join(ls))
    for i in range(1, len(chs) + 1):
        key = f'K{i}'; sub = k.get(key, '')
        scope = flat(l for b in blocks for l in b[1:]) if i == 1 else flat(blocks[i][1:])
        its = items(sub)
        if not 3 <= len(its) <= 4: err.append(f'{key}: {len(its)} items in "{sub}"; a card subtitle has three, joined by ·')
        for x in its:
            if x not in scope: err.append(f'{key}: "{x}" is not in the {"narration" if i == 1 else f"chapter {i} narration"} word for word')
        cards.append({'before': i, 'kind': 'title' if i == 1 else 'chapter',
                      'title': f'{o["book"]}·{o["card_title"]}' if i == 1 else chs[i - 1]['nav'], 'sub': ' · '.join(its)})
    if o['part'] == 'part1':
        nxt = o.get('next_part', '')
        cards.append({'before': 'end', 'kind': 'end', 'title': '上集完', 'sub': f'下集《{nxt}》' if nxt else ''})
        return err, cards
    end = k.get('KE', '').strip()
    if not end: err.append('KE: the end card is missing')
    elif spoken(end) > 10: err.append(f'KE: {spoken(end)} characters; the end card holds eight or so')
    cards.append({'before': 'end', 'kind': 'end', 'title': end, 'sub': ''})
    return err, cards


def check_written(o, blocks):
    """what the copy model actually wrote: listing density per chapter, and whether the cold open's nouns come back"""
    dev, warn = o['opening'].get('device', []), []
    img = ''.join(blocks[0][1:])
    terms = [t for t in dict.fromkeys(dev + o.get('keep_terms', [])) if t in img]
    body = blocks[1:]
    for b in body:
        text = ''.join(b[1:]); n, d = list_hits(text), list_hits(text) / max(1, spoken(text)) * 1000
        if d > LIST_MAX and n > 1: warn.append(f'{b[0]} has {n} listings ({d:.1f} per 1000 characters; the reference films stay under 2.2)')
    for t in terms:
        per = [sum(l.count(t) for l in b[1:]) for b in body]
        if not any(per): warn.append(f'{t} opens the film and never comes back in a chapter')
        elif t in dev: print(f'device {t}: ' + ' '.join(f'{b[0]}x{n}' for b, n in zip(body, per)))
    return warn


def cmd_assemble(o, cdir, script, link, cards_out):
    chs, coda = o['chapters'], o.get('coda')
    keys = ['00'] + [f'{i + 1:02d}' for i in range(len(chs))] + (['coda'] if coda else [])
    if link:   # copy each chapter's last line into the next brief, so the model can bridge
        for a, b in zip(keys, keys[1:]):
            pa, pb = os.path.join(cdir, a, 'copy.json'), os.path.join(cdir, b, 'brief.json')
            if os.path.exists(pa) and os.path.exists(pb):
                br = json.load(open(pb, encoding='utf-8')); br['chapter']['previous_chapter_last_lines'] = read_copy(os.path.join(cdir, a))[-1]
                json.dump(br, open(pb, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('linked previous_chapter_last_lines where both files exist'); return 0
    blocks = [['【冷开场】'] + read_copy(os.path.join(cdir, '00'))]
    for i, c in enumerate(chs):
        blocks.append([f'【{c["nav"]}·{c["name"]}】'] + read_copy(os.path.join(cdir, f'{i + 1:02d}')))
    if o['part'] != 'part2':   # the outline can pass lint and the written copy still name him early: check what was written
        early = [(b[0], n, l) for b in blocks for l in b[1:] for n in o['protagonist'] if n and n in l]
        for head, n, l in early: print(f'ERROR {head} names the protagonist {n} before the coda: {l}')
        if early: print('rewrite those sections with gemini_copy.py gen --feedback; audio/script.txt was not written'); return 1
    for w in check_written(o, blocks): print('warn ', w)
    if coda: blocks[-1] += read_copy(os.path.join(cdir, 'coda'))   # the coda plays under the last chapter's nav
    os.makedirs(os.path.dirname(script) or '.', exist_ok=True)
    open(script, 'w', encoding='utf-8').write('\n\n'.join('\n'.join(b) for b in blocks) + '\n')
    n = sum(len(b) - 1 for b in blocks); chars = sum(spoken(l) for b in blocks for l in b[1:])
    print(f'{script}: {len(blocks)} chapters, {n} lines, {chars} spoken characters, ~{chars / o["cps"] / 60:.1f} min at {o["cps"]} chars/s')
    print("shot_table.py: NAV = " + json.dumps([''] + [c['nav'] for c in chs], ensure_ascii=False) + "   # '' = the cold open, nothing lit")
    pub = json.load(open(os.path.join(cdir, '00', 'copy.json'), encoding='utf-8'))
    if pub.get('title'): print('title:', pub['title'], '\ntags:', ' '.join(pub.get('tags', [])))
    if not os.path.exists(os.path.join(cdir, 'cards', 'copy.json')):
        print(f'no cards yet: python3 tools/plan_copy.py cards <outline>, write copy/cards, then assemble again'); return 0
    err, cards = check_cards(o, blocks, cdir)
    for e in err: print('ERROR', e)
    if err: print(f'rewrite copy/cards with gemini_copy.py gen --feedback; {cards_out} was not written'); return 1
    json.dump(cards, open(cards_out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for c in cards: print(f'card before {c["before"]}: {c["title"]}' + (f'  /  {c["sub"]}' if c['sub'] else ''))
    print(f'{cards_out}: {len(cards)} cards; tools/cards.py places them in the chapter gaps once the timeline exists')
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cmd', choices=['lint', 'briefs', 'cards', 'assemble']); ap.add_argument('outline')
    ap.add_argument('--out', default='copy'); ap.add_argument('--copy', default='copy'); ap.add_argument('--script', default='audio/script.txt')
    ap.add_argument('--cards', default='audio/cards.json')
    ap.add_argument('--link', action='store_true', help='assemble: only copy each chapter\'s last line into the next brief')
    a = ap.parse_args(); o = load(a.outline)
    if a.cmd == 'lint': sys.exit(cmd_lint(o))
    if a.cmd == 'briefs':
        if lint(o)[0]: sys.exit(cmd_lint(o))
        cmd_briefs(o, a.out)
    if a.cmd == 'cards': cmd_cards(o, a.copy)
    if a.cmd == 'assemble': sys.exit(cmd_assemble(o, a.copy, a.script, a.link, a.cards))


if __name__ == '__main__':
    main()
