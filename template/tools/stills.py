#!/usr/bin/env python3
"""Fullest state of each scene (0.3 s before the next one), in one browser session, tiled into one sheet.

  python3 tools/stills.py qa/w --from c3_ --to c6_ --cols 6 --width 320
  python3 tools/stills.py qa/fix --times 12.5,40,41.2 --cols 3 --width 480
Writes qa/<name>-sheet.png (single frames in qa/<name>-frames/). One browser for the whole range, so a sheet of
40 scenes takes about a minute instead of 40 separate renders.
"""
import argparse, json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _skill import scripts_dir
sys.path.insert(0, scripts_dir())
from render import launch, page_url
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--from', dest='a', default=''); ap.add_argument('--to', dest='b', default='')
ap.add_argument('--cols', type=int, default=6); ap.add_argument('--width', type=int, default=320); ap.add_argument('--times', default='')
a = ap.parse_args()
tl = json.load(open('audio/timeline.json')); sc = tl['scenes']
if a.times:
    shots = [(f't{x}', float(x)) for x in a.times.split(',')]
else:
    shots, on = [], not a.a
    for k, s in enumerate(sc):
        if a.a and s['name'].startswith(a.a): on = True
        if a.b and s['name'].startswith(a.b): on = False
        if on: shots.append((s['name'], round((sc[k + 1]['start'] if k + 1 < len(sc) else tl['total']) - .3, 2)))
d = a.out + '-frames'; os.makedirs(d, exist_ok=True)
for f in os.listdir(d): os.unlink(os.path.join(d, f))
with sync_playwright() as p:
    br = launch(p); pg = br.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto(page_url('index.html'))
    pg.wait_for_function("window.ready === true", timeout=180000)
    for i, (n, t) in enumerate(shots):
        pg.evaluate("t => window.render(t)", t); pg.screenshot(path=f'{d}/{i:03d}.png'); print(i, n, t, flush=True)
    br.close()
rows = (len(shots) + a.cols - 1) // a.cols
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', f'{d}/*.png', '-vf', f'scale={a.width}:-1,tile={a.cols}x{rows}:padding=4', '-frames:v', '1', a.out + '-sheet.png'], check=True)
print(a.out + '-sheet.png')
