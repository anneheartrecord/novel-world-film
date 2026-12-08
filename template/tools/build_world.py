#!/usr/bin/env python3
"""Shot table -> audio/scenes.json (scene anchors for the skill's voice/timeline.py) and world-data.js (specs for world.js).

  python3 tools/build_world.py --script audio/script.txt [--table shot_table.py]
--script: the narration by chapter. Chapters are separated by a blank line; a chapter's first line is its header
          (【00:00 标题】 or anything), every following line is one narration line.
--table:  a Python file defining EP (nav prefix), NAV (one short word per chapter), CONF (WCONF: leadFace,
          phonePhoto, backLift) and T, one row per scene: (chapter, line index in that chapter, kind, options).
          A scene runs until the next row. Every chapter needs a row on its line 0.
Kinds are drawn by world.js; 'pre' replays a hand-made shot from cast.js by name (pre='demoGold').
Options: img backdrop/card image, v camera variant, fig hero|ghost|headless|crowd|none, lead=1 puts the
protagonist's face on the figure, lab label text (red=1 for danger), num [big number, small line],
slam [text, a phrase from this or the next 3 lines, red], plus kind-specific ones (n, lv, of, walk, kill ...).
"""
import argparse, json, re, runpy

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--script', required=True); ap.add_argument('--table', default='shot_table.py')
a = ap.parse_args()
tab = runpy.run_path(a.table)
T, NAV, EP, CONF = tab['T'], tab['NAV'], tab.get('EP', '全图'), tab.get('CONF', {})
t = open(a.script, encoding='utf-8').read()
chs = [b.strip().split('\n')[1:] for b in re.split(r'\n\s*\n', t.strip()) if b.strip()]
assert len(NAV) == len(chs), f'{len(NAV)} nav words for {len(chs)} chapters'
scenes, spec, slams, kind = [], {}, {}, {}
for ch, ln, k, o in T:
    o = dict(o); line = chs[ch][ln]; name = f'c{ch}_{ln:02d}'
    cues = {}
    if 'slam' in o:
        text, phrase, red = o.pop('slam')
        assert phrase in ''.join(chs[ch][ln:ln + 4]), (name, phrase)
        cues['slam'] = phrase; slams[name] = {'text': text, **({'red': True} if red else {})}; kind[f'{name}.slam'] = 'stamp'
    scenes.append([name, line[:7], cues]); spec[name] = {'k': k, **o}
for ch in range(len(chs)):
    assert any(r[0] == ch and r[1] == 0 for r in T), f'chapter {ch} has no row on its first line'
order = [(r[0], r[1]) for r in T]; assert order == sorted(order), 'rows must be in script order'
json.dump({'scenes': scenes, 'kind': kind, 'offs': {}}, open('audio/scenes.json', 'w'), ensure_ascii=False, indent=1)
open('world-data.js', 'w', encoding='utf-8').write(
    'window.WSPEC = ' + json.dumps(spec, ensure_ascii=False) + ';\n'
    'window.WCONF = ' + json.dumps(CONF, ensure_ascii=False) + ';\n'
    'Object.assign(WORDS, ' + json.dumps({'ep': EP, 'nav': NAV, 'slams': slams}, ensure_ascii=False) + ');\n')
print(f'{len(scenes)} scenes in {len(chs)} chapters, {len(slams)} slams -> audio/scenes.json, world-data.js')
