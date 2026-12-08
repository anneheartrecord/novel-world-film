#!/usr/bin/env python3
"""Every image name the page asks for must be in assets.js. A missing one does not error: a backdrop falls back
to its painted version, a card to parchment, a face to nothing. So run this after every pack and before a render.

  python3 tools/check_assets.py
Reads assets.js, world-data.js (img / face / gface in every spec, WCONF.leadFace / phonePhoto) and IMG.name / IMG['name']
in the page's .js files. Exit code 1 when something is missing.
"""
import glob, json, re, sys

def obj_after(src, marker):
    i = src.find(marker)
    return json.JSONDecoder().raw_decode(src[src.index('{', i):])[0] if i >= 0 else {}

have = set(obj_after(open('assets.js').read(), 'ASSETS'))
wd = open('world-data.js', encoding='utf-8').read()
spec, conf = obj_after(wd, 'WSPEC'), obj_after(wd, 'WCONF')
want = {}
for name, s in spec.items():
    for key in ('img', 'face', 'gface'):
        if s.get(key): want.setdefault(s[key], set()).add(name)
for key in ('leadFace', 'phonePhoto'):
    if conf.get(key): want.setdefault(conf[key], set()).add('WCONF.' + key)
for f in glob.glob('*.js'):
    if f in ('three.iife.js', 'assets.js', 'world-data.js', 'timeline.js'): continue
    for m in re.findall(r"IMG\.([A-Za-z_]\w*)|IMG\[['\"]([\w-]+)['\"]\]", open(f, encoding='utf-8').read()):
        want.setdefault(m[0] or m[1], set()).add(f)
painted = set(re.findall(r'^  (\w+)\(g\)', open('paint.js', encoding='utf-8').read(), re.M))
bad = 0
for k in sorted(want):
    if k in have: continue
    where = ', '.join(sorted(want[k])[:6])
    if k in painted: print(f'painted  {k:14s} no image, the painted fallback will show   ({where})')
    else: print(f'MISSING  {k:14s} no image and no painted fallback              ({where})'); bad += 1
print(f'{len(have)} images packed, {len(want)} names used, {bad} missing')
sys.exit(1 if bad else 0)
