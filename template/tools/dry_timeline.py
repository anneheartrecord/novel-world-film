#!/usr/bin/env python3
"""A stand-in timeline before the voice exists: every narration line gets a fixed number of seconds.

  python3 tools/dry_timeline.py --script audio/script.txt [--sec 4 | --cps 4.2] [--pause 5 --title-pause 7]
Reads audio/scenes.json (from build_world.py) and writes audio/timeline.json, timeline.js and audio/subs.srt in the same shape as the
skill's voice/timeline.py, subtitles included, so stills, chapter renders and the join can all be tried early.
--cps gives each line its length at that speech rate instead of a fixed --sec, so the cut is close to the voiced one.
The chapter gaps default to audio/world/joins.json ("title_pause", "pause") when it exists, so the cards that
tools/cards.py puts in them get the same room they will have once the voice is in.
Once the voice is aligned, voice/timeline.py overwrites all three.
"""
import argparse, json, os, re
ap = argparse.ArgumentParser(); ap.add_argument('--script', required=True); ap.add_argument('--sec', type=float, default=4.0)
ap.add_argument('--cps', type=float, default=0)
J = json.load(open('audio/world/joins.json')) if os.path.exists('audio/world/joins.json') else {}
ap.add_argument('--pause', type=float, default=J.get('pause', 5.0)); ap.add_argument('--title-pause', type=float, default=J.get('title_pause', 7.0))
ap.add_argument('--lead', type=float, default=.4)
a = ap.parse_args()
t = open(a.script, encoding='utf-8').read()
chs = [b.strip().split('\n')[1:] for b in re.split(r'\n\s*\n', t.strip()) if b.strip()]
start, pos, subs = {}, a.lead, []
for ch, lines in enumerate(chs):
    if ch: pos += a.title_pause if ch == 1 else a.pause
    for ln, line in enumerate(lines):
        sec = max(2.5, len(re.sub(r'[^\w]', '', line)) / a.cps + .35) if a.cps else a.sec
        start[(ch, ln)] = pos; subs.append([round(pos + .1, 3), round(pos + sec - .2, 3), line.strip('，。')]); pos += sec
total = round(pos + 1.5, 3)
sc = json.load(open('audio/scenes.json'))['scenes']
scenes = []
for name, anchor, cues in sc:
    ch, ln = map(int, re.match(r'c(\d+)_(\d+)', name).groups())
    s = 0.0 if not scenes else round(start[(ch, ln)], 3)
    scenes.append({'name': name, 'start': s, 'cues': {k: round(s + 2.0, 3) for k in cues}})
tl = {'total': total, 'offset': a.lead, 'scenes': scenes, 'subs': subs, 'dry': True}
json.dump(tl, open('audio/timeline.json', 'w'), ensure_ascii=False, indent=1)
open('timeline.js', 'w').write('window.TL = ' + json.dumps(tl, ensure_ascii=False) + ';\n')
ts = lambda x: f'{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)) % 1000:03d}'
open('audio/subs.srt', 'w', encoding='utf-8').write('\n'.join(f'{k + 1}\n{ts(a)} --> {ts(b)}\n{t}\n' for k, (a, b, t) in enumerate(subs)))
print(f'{len(scenes)} scenes, {len(subs)} lines, {total}s -> audio/timeline.json, timeline.js')
