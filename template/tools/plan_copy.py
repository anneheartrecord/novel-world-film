#!/usr/bin/env python3
"""Story arc -> copy briefs -> narration script. The world-first arc lives here.

  python3 tools/plan_copy.py lint     outline.json               # check the arc before any copy is written
  python3 tools/plan_copy.py briefs   outline.json [--out copy]  # copy/00/brief.json (cold open), 01..N (chapters), coda
  python3 tools/plan_copy.py assemble outline.json [--copy copy] [--script audio/script.txt]

The arc follows the five most-liked films of one leading account in this format (docs/story-arc.md):
  cold open  3-5 lines of one place seen from far to near, then "this is the world of <book>", then the core rule
  chapters   one layer of the world each (setting, power, factions, rules, places, history, ending), 2-4 minutes,
             never retelling the protagonist's plot; a chapter may end on a question the next one answers
  coda       the protagonist wakes up / steps in, named in the last lines: the story starts here
Briefs go to the copy model through charles-video-maker's gemini_copy.py (gen, then check); this script never writes a
narration line itself. `assemble` stitches the approved copy into the script format tools/build_world.py reads.
"""
import argparse, json, os, re, sys

LAYERS = ['setting', 'power', 'faction', 'rules', 'place', 'history', 'ending']
LINE_SEC = 4.8          # a beat becomes one line of ~20 spoken characters
SLOT_SEC = {'open': 6.0, 'body': 6.5, 'coda': 7.0}

COMMON = ('这是一条二十分钟上下的横版长视频，标题是一口气看懂《{book}》世界全图。它按世界本身的结构讲，不按小说剧情顺序复述，'
          '观众听完要能在脑子里拼出这个世界的全图。全篇第三人称平静陈述：不用你做主语，不问观众问题，不自我介绍，'
          '不在结尾求评论。短句，一句只说一件事，名词第一次出现时用某某叫什么的说法交代清楚。'
          '句与句靠可、但是、所以、于是这类词推进，不堆形容词。标点一律中文全角，不用引号或尖角括号包普通词语。')
OPEN = ('这是全片的冷开场，前三个 slot 是画面：按 scene 里给的要素从远到近写，只写看得见的东西，不解释，不下结论。'
        '接着一句点出这里是《{book}》的世界。最后一句给出这个世界最核心的一条规则。'
        '冷开场里不出现主角的名字，不说今天我们来讲，也不预告后面讲什么。')
BODY = ('这一章只讲世界的{layer_zh}这一层。不顺着主角的经历讲，需要举例时用一个身份来说，比如一个修行者、一个参与者，'
        '不用主角的名字。{take}{give}')
TAKE = '上一章最后抛了一个问题：{q}。本章第一句先接住这个问题，再往下讲。'
GIVE = '本章最后一个 slot 用一句话抛出这个问题，不回答：{q}。'
CODA = ('这是全片的尾声：把镜头交给主角。只写画面和动作，比如他在哪里醒来、看到了什么、身上发生了什么。'
        '倒数第二句才说出他的名字，最后一句让故事从这里开始，可以呼应冷开场的画面。不总结全片，不升华。')
LAYER_ZH = {'setting': '地理与时间', 'power': '力量体系', 'faction': '势力与等级', 'rules': '运转规则',
            'place': '关键地点', 'history': '历史与真相', 'ending': '终局'}


def load(p):
    o = json.load(open(p, encoding='utf-8'))
    o.setdefault('part', 'full'); o.setdefault('cps', 4.2); o.setdefault('protagonist', [])
    return o


def est(beats):
    return len(beats) * LINE_SEC


def lint(o):
    err, warn = [], []
    op, chs, coda = o.get('opening') or {}, o.get('chapters') or [], o.get('coda')
    if len(op.get('image') or []) < 3: err.append('opening.image: give 3-5 visual elements of one place, far to near')
    if not op.get('core_rule'): err.append('opening.core_rule: the one rule that follows "this is the world of ..."')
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
    return [{'id': f'L{i}', 'role': (roles[i] if roles and i < len(roles) else ('尾声' if kind == 'coda' else '讲规则')),
             'scene': b, 'max_sec': SLOT_SEC[kind]} for i, b in enumerate(beats)]


def brief(o, idx, nav, name, kind, beats, facts, notes, prev=''):
    b = {'platform': 'douyin', 'cps': o['cps'],
         'topic': f'一口气看懂《{o["book"]}》世界全图 · ' + ('冷开场' if kind == 'open' else '尾声' if kind == 'coda' else f'第 {idx} 章：{name}'),
         'chapter': {'index': idx, 'nav': nav, 'name': name, 'previous_chapter_last_lines': prev},
         'audience': o.get('audience', '刷抖音的年轻网文读者，有人读过这本书，有人只听过名字；要听一遍就懂整本书的世界'),
         'angle': name, 'facts': [{'text': f['text'], 'source': f.get('source', '')} for f in facts],
         # gemini_copy check treats keep_terms as must-appear, so only pass the ones this section's beats or facts use
         'keep_terms': [k for k in o.get('keep_terms', []) if k in ''.join(beats) + ''.join(f['text'] for f in facts)],
         'notes': COMMON.format(book=o['book']) + notes}
    roles = None
    if kind == 'open': roles = ['开场画面'] * len(beats[:-2]) + ['点题', '核心规则']
    b['slots'] = slots(beats, kind, roles)
    if o.get('reference'): b['reference'] = o['reference']
    return b


def cmd_briefs(o, out):
    op, chs, coda = o['opening'], o['chapters'], o.get('coda')
    jobs = [('00', brief(o, 0, '', '冷开场', 'open', op['image'] + [f'这里是《{o["book"]}》的世界', op['core_rule']],
                         op.get('facts', []), OPEN.format(book=o['book'])))]
    for i, c in enumerate(chs):
        take = TAKE.format(q=chs[i - 1]['bridge']) if i and chs[i - 1].get('bridge') else ''
        give = GIVE.format(q=c['bridge']) if c.get('bridge') else ''
        beats = c['beats'] + ([f'抛出问题：{c["bridge"]}'] if c.get('bridge') else [])
        b = brief(o, i + 1, c['nav'], c['name'], 'body', beats, c.get('facts', []),
                  BODY.format(layer_zh=LAYER_ZH.get(c.get('layer'), c.get('layer', '')), take=take, give=give))
        if c.get('nums'): b['big_nums'] = [n[:2] for n in c['nums']]
        jobs.append((f'{i + 1:02d}', b))
    if coda: jobs.append(('coda', brief(o, len(chs) + 1, chs[-1]['nav'], '尾声', 'coda', coda['beats'], coda.get('facts', []), CODA)))
    for key, b in jobs:
        d = os.path.join(out, key); os.makedirs(d, exist_ok=True)
        json.dump(b, open(os.path.join(d, 'brief.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(jobs)} briefs in {out}/. Write each with the copy model, one at a time so the next can quote the last line:')
    for key, _ in jobs:
        print(f'  python3 $S/scripts/gemini_copy.py gen {out}/{key}/brief.json {out}/{key}/copy.json && '
              f'python3 $S/scripts/gemini_copy.py check {out}/{key}/brief.json {out}/{key}/copy.json')
    print('After each chapter, rerun `briefs` only if you change the outline; previous_chapter_last_lines is filled by `assemble --link`.')


def read_copy(d):
    p = os.path.join(d, 'copy.json')
    if not os.path.exists(p): sys.exit(f'missing {p}: write it with gemini_copy.py gen first')
    return [l['text'].strip() for l in json.load(open(p, encoding='utf-8'))['lines']]


def cmd_assemble(o, cdir, script, link):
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
    if coda: blocks[-1] += read_copy(os.path.join(cdir, 'coda'))   # the coda plays under the last chapter's nav
    os.makedirs(os.path.dirname(script) or '.', exist_ok=True)
    open(script, 'w', encoding='utf-8').write('\n\n'.join('\n'.join(b) for b in blocks) + '\n')
    n = sum(len(b) - 1 for b in blocks); chars = sum(len(re.sub(r'[\s，。：；！？、（）《》—…·]', '', l)) for b in blocks for l in b[1:])
    print(f'{script}: {len(blocks)} chapters, {n} lines, {chars} spoken characters, ~{chars / o["cps"] / 60:.1f} min at {o["cps"]} chars/s')
    print("shot_table.py: NAV = " + json.dumps([''] + [c['nav'] for c in chs], ensure_ascii=False) + "   # '' = the cold open, nothing lit")
    pub = json.load(open(os.path.join(cdir, '00', 'copy.json'), encoding='utf-8'))
    if pub.get('title'): print('title:', pub['title'], '\ntags:', ' '.join(pub.get('tags', [])))
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cmd', choices=['lint', 'briefs', 'assemble']); ap.add_argument('outline')
    ap.add_argument('--out', default='copy'); ap.add_argument('--copy', default='copy'); ap.add_argument('--script', default='audio/script.txt')
    ap.add_argument('--link', action='store_true', help='assemble: only copy each chapter\'s last line into the next brief')
    a = ap.parse_args(); o = load(a.outline)
    if a.cmd == 'lint': sys.exit(cmd_lint(o))
    if a.cmd == 'briefs':
        if lint(o)[0]: sys.exit(cmd_lint(o))
        cmd_briefs(o, a.out)
    if a.cmd == 'assemble': sys.exit(cmd_assemble(o, a.copy, a.script, a.link))


if __name__ == '__main__':
    main()
