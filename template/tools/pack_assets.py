#!/usr/bin/env python3
"""Pack images into assets.js as data URLs (a file:// page can't hand local images to WebGL).

  python3 tools/pack_assets.py lead=assets/lead.png:640 parchment=assets/parchment.png:1024 --dir assets/world:1600
name=path[:size] packs one image (size = longest edge in px, default 768); --dir folder[:size] packs every .png in
the folder under its file name (skipping *.raw.png). assets.js is rewritten from scratch each run, so always pass
the full list; keep the command in PROGRESS.md. After packing, run tools/check_assets.py.
"""
import argparse, base64, glob, json, os, subprocess
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('items', nargs='*'); ap.add_argument('--dir', action='append', default=[])
a = ap.parse_args()
todo = []
for arg in a.items:
    name, rest = arg.split('=', 1); path, _, size = rest.partition(':'); todo.append((name, path, int(size or 768)))
for d in a.dir:
    folder, _, size = d.partition(':')
    for p in sorted(glob.glob(os.path.join(folder, '*.png'))):
        if p.endswith('.raw.png'): continue
        todo.append((os.path.basename(p)[:-4], p, int(size or 1600)))
out = {}
for name, path, size in todo:
    jpg = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-vf', f"scale='if(gt(iw,ih),{size},-2)':'if(gt(iw,ih),-2,{size})'",
                          '-q:v', '3', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-'], capture_output=True, check=True).stdout
    out[name] = 'data:image/jpeg;base64,' + base64.b64encode(jpg).decode()
    print(f'{name}: {path} -> {len(jpg) // 1024} KB')
open('assets.js', 'w').write('window.ASSETS = ' + json.dumps(out) + ';\n')
print(f'assets.js: {len(out)} images, {sum(len(v) for v in out.values()) // 1024} KB')
