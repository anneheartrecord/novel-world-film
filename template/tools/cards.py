#!/usr/bin/env python3
"""Place the cards from audio/cards.json in the silent gaps of the timeline.

  python3 tools/cards.py [--end 3.2] [--min 2.0]
Run it right after voice/timeline.py (or tools/dry_timeline.py), before score.py and mix.py: it can lengthen the
film for the end card, and both read the length from audio/timeline.json.

The reference films stop the narration for 4 to 11 seconds between chapters and hold a card there: the title card with
a three-item subtitle before chapter 1, the nav word with three items before later chapters. join_voice.py leaves those
gaps (joins.json "title_pause" and "pause"); this script finds each one from the spoken words and writes
TL.cards = [[start, end, title, subtitle, chapter, kind]] into audio/timeline.json and timeline.js. main.js draws them.
It also cuts any subtitle short that would still be on screen when a card comes up (voice/timeline.py keeps a line up
to 6 s), rewrites audio/subs.srt to match, and checks every subtitle item is still in audio/script.txt word for word.
Running it again gives the same result.
"""
import argparse, json, os, re, sys

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--end', type=float, default=3.2, help='seconds the end card holds after the last line')
ap.add_argument('--min', type=float, default=2.0, help='skip a card whose gap is shorter than this')
a = ap.parse_args()
if not os.path.exists('audio/cards.json'): sys.exit('no audio/cards.json: write copy/cards and run plan_copy.py assemble first')
cards = json.load(open('audio/cards.json', encoding='utf-8'))
tl = json.load(open('audio/timeline.json', encoding='utf-8'))
script = re.sub(r'\s', '', open('audio/script.txt', encoding='utf-8').read())
bad = [(c['before'], x) for c in cards if c['kind'] != 'end' for x in re.split(r'\s*·\s*', c['sub']) if x and x not in script]
if bad: sys.exit('card items not in audio/script.txt (rerun plan_copy.py assemble after changing the copy): ' + str(bad))

# when speech starts and stops, in video time
if not tl.get('dry') and os.path.exists('audio/voice_segments.json'):
    words = [w for s in json.load(open('audio/voice_segments.json')) for w in s.get('words', [])]
    spans = [(w['start'] + tl['offset'], w['end'] + tl['offset']) for w in words]
else:
    spans = [(s[0], s[1]) for s in tl['subs']]
starts, ends = sorted(s for s, _ in spans), sorted(e for _, e in spans)
first = {int(m.group(1)): s['start'] for s in tl['scenes'] for m in [re.match(r'c(\d+)_00$', s['name'])] if m}

rows = []
for c in cards:
    if c['before'] == 'end':
        s0 = ends[-1] + .6; e0 = s0 + a.end
        tl['total'] = round(max(tl['total'], e0 + .3), 2); rows.append([round(s0, 3), round(e0, 3), c['title'], c['sub'], -1, 'end']); continue
    k = int(c['before'])
    if k not in first: sys.exit(f'card before chapter {k}: no scene c{k}_00 in the timeline')
    speak = min(s for s in starts if s >= first[k] - .05)            # the chapter's first word
    quiet = max(e for e in ends if e <= speak - .05)                # the last word before it
    s0, e0 = quiet + .35, speak - .25
    if e0 - s0 < a.min:
        print(f'skip the card before chapter {k}: only {speak - quiet:.1f}s of silence; raise "pause" in joins.json'); continue
    rows.append([round(s0, 3), round(e0, 3), c['title'], c['sub'], k, c['kind']])

for s0, e0, *_ in rows:   # no subtitle lingers into a card
    for sub in tl['subs']:
        if sub[0] < s0 < sub[1] + .05: sub[1] = round(max(sub[0] + .5, s0 - .3), 3)
tl['cards'] = rows
json.dump(tl, open('audio/timeline.json', 'w'), ensure_ascii=False, indent=1)
open('timeline.js', 'w').write('window.TL = ' + json.dumps(tl, ensure_ascii=False) + ';\n')
ts = lambda x: f'{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)) % 1000:03d}'
open('audio/subs.srt', 'w', encoding='utf-8').write('\n'.join(f'{i + 1}\n{ts(p)} --> {ts(q)}\n{t}\n' for i, (p, q, t) in enumerate(tl['subs'])))
for r in rows: print(f'{r[0]:8.2f}-{r[1]:8.2f}  {r[5]:7s} {r[2]}' + (f'  /  {r[3]}' if r[3] else ''))
print(f'{len(rows)} cards, total {tl["total"]}s -> audio/timeline.json, timeline.js, audio/subs.srt')
