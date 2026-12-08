#!/usr/bin/env python3
"""Render each chapter as its own part (frame-aligned), then join the parts with the mix.

  python3 tools/render_chapters.py render 0 2 5      # those chapters -> out/parts/cNN.mp4 (overwrites)
  python3 tools/render_chapters.py render missing    # every chapter without a part yet
  python3 tools/render_chapters.py render all
  python3 tools/render_chapters.py join out/NAME.mp4 # concat every part + audio/mix.wav

Chapters come from audio/timeline.json: a chapter starts at each scene named cN_00. Cuts fall on whole frames,
so the joined film has exactly round(total * fps) frames whatever chapters were re-rendered.
Options: --workers 8 (browsers per chapter), --fps 30, --size 1920x1080.
"""
import argparse, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _skill import scripts_dir

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('cmd', choices=['render', 'join']); ap.add_argument('args', nargs='*')
ap.add_argument('--workers', type=int, default=8); ap.add_argument('--fps', type=int, default=30); ap.add_argument('--size', default='1920x1080')
a = ap.parse_args()
tl = json.load(open('audio/timeline.json')); FPS = a.fps
starts = [s['start'] for s in tl['scenes'] if s['name'].endswith('_00')]
F = [round(x * FPS) for x in starts] + [round(tl['total'] * FPS)]
N = len(starts)
part = lambda i: f'out/parts/c{i:02d}.mp4'
os.makedirs('out/parts', exist_ok=True)
if a.cmd == 'render':
    if a.args == ['missing']: chs = [i for i in range(N) if not os.path.exists(part(i))]
    elif a.args == ['all']: chs = list(range(N))
    else: chs = [int(x) for x in a.args]
    R = os.path.join(scripts_dir(), 'render_parallel.py')
    for i in chs:
        t0 = time.time(); tmp = part(i) + '.tmp.mp4'
        subprocess.run(['python3', R, 'index.html', tmp, '--size', a.size, '--fps', str(FPS), '--start', f'{F[i] / FPS:.6f}',
                        '--duration', f'{(F[i + 1] - F[i]) / FPS:.6f}', '--workers', str(a.workers)], check=True, stdout=subprocess.DEVNULL)
        os.replace(tmp, part(i)); print(f'c{i}: frames {F[i]}-{F[i + 1] - 1} in {time.time() - t0:.0f}s', flush=True)
else:
    out = a.args[0]; lst = 'out/parts/list.txt'
    miss = [part(i) for i in range(N) if not os.path.exists(part(i))]
    if miss: sys.exit('missing parts: ' + ' '.join(miss))
    open(lst, 'w').write(''.join(f"file '{os.path.basename(part(i))}'\n" for i in range(N)))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', 'audio/mix.wav', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    print(out)
