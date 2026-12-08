#!/usr/bin/env python3
"""Bring every voice part to one pace, cut it at its chapter boundaries, and join everything into audio/voice.wav.

  python3 tools/join_voice.py [--dir audio/world] [--target 4.2] [--min-tempo .8]
In --dir: pNN.wav (one TTS run, usually two chapters), pNN-seg.json (voice/align.py on that wav), pNN.txt (its text),
pNN-lines.txt (the same text one narration line per line) and joins.json:
  {"parts": ["w01", "w02"], "splits": {"w01": ["first words of chapter 1"]}, "title_pause": 7, "pause": 5, "lead": 0.6}
title_pause is the silence after the cold open, where the title card goes; pause is the silence before every later
chapter, where its chapter card goes (tools/cards.py). The reference films stop the narration 4 to 11 seconds there.
Each part is slowed to --target characters per second with atempo (never sped up, never below --min-tempo): TTS
runs come back at different speeds (4.7–5.6 chars/s seen), and a long film sounds rushed above about 4.8.
The cut before a chapter goes in the longest silence among the few words around that chapter's first phrase, found
by its position in the script, so a recognition error near the boundary can't move the cut. If the widest silence there
is under --min-gap, the words around the boundary are probably garbage (Whisper sometimes hallucinates over 10-20 s of
a long part): the join stops instead of cutting through a word. Re-run voice/align.py on a clip around that spot, put
its segments into pNN-seg.json in place of the bad ones (shift their times by the clip start), and join again.
Writes audio/voice.wav, audio/narration.txt (one line per narration line) and <dir>/chapters.json (chapter starts).
"""
import argparse, json, re, subprocess, wave
import numpy as np
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--dir', default='audio/world'); ap.add_argument('--target', type=float, default=4.2); ap.add_argument('--min-tempo', type=float, default=.8)
ap.add_argument('--min-gap', type=float, default=.15, help='stop when the silence at a chapter cut is shorter than this')
A = ap.parse_args()
TARGET, MIN_TEMPO, DIR = A.target, A.min_tempo, A.dir
J = json.load(open(f'{DIR}/joins.json'))
PAUSE, TITLE_PAUSE = J.get('pause', 5.0), J.get('title_pause', 7.0)
def rd(p):
    with wave.open(p) as w: return w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), np.int16)
out, sr0, lines, chap, pos = [], None, [], [], 0.0
for p in J['parts']:
    base = f'{DIR}/{p}'
    ref = re.sub(r'\W', '', open(f'{base}.txt', encoding='utf-8').read())
    with wave.open(f'{base}.wav') as w: dur = w.getnframes() / w.getframerate()
    tempo = max(MIN_TEMPO, min(1.0, TARGET / (len(ref) / dur)))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{base}.wav', '-af', f'atempo={tempo:.4f}', f'{base}-slow.wav'], check=True)
    sr, x = rd(f'{base}-slow.wav'); sr0 = sr0 or sr; assert sr == sr0
    words = [w for s in json.load(open(f'{base}-seg.json')) for w in s.get('words', [])]
    for w in words: w['start'] /= tempo; w['end'] /= tempo
    chars, idx = '', []
    for wi, w in enumerate(words):
        c = re.sub(r'\W', '', w['word']); chars += c; idx += [wi] * len(c)
    cuts = []
    for ph in J['splits'].get(p, []):
        key = re.sub(r'\W', '', ph); expect = ref.find(key); j = -1
        for L in range(len(key), 1, -1):          # longest prefix of the phrase found near where the script puts it
            hits = [m.start() for m in re.finditer(re.escape(key[:L]), chars)]
            hits = [h for h in hits if abs(h - expect) < 40]
            if hits: j = min(hits, key=lambda h: abs(h - expect)); break
        if j < 0: j = expect
        wi = idx[j]; best = None
        for k in range(max(1, wi - 2), min(len(words), wi + 3)):
            gap = words[k]['start'] - words[k - 1]['end']
            if best is None or gap > best[0]: best = (gap, (words[k]['start'] + words[k - 1]['end']) / 2)
        cuts.append(best[1]); print(f'{p}: tempo {tempo:.3f}, cut at {best[1]:.2f}s (gap {best[0]:.2f}s) before {ph}')
        if best[0] < A.min_gap:
            raise SystemExit(f'{p}: no silence near "{ph}" (widest {best[0]:.2f}s at {best[1] * tempo:.1f}s of {p}.wav); '
                             f'the alignment there is probably wrong: re-align a clip around it and patch {p}-seg.json')
    if not cuts: print(f'{p}: tempo {tempo:.3f}')
    bounds = [0] + [int(c * sr) for c in cuts] + [len(x)]
    for a, b in zip(bounds, bounds[1:]):
        if out: gap = TITLE_PAUSE if len(chap) == 1 else PAUSE; out.append(np.zeros(int(gap * sr), np.int16)); pos += gap
        chap.append(round(J.get('lead', .6) + pos, 2)); out.append(x[a:b]); pos += (b - a) / sr
    lines += [l.strip() for l in open(f'{base}-lines.txt', encoding='utf-8') if l.strip()]
y = np.concatenate([np.zeros(int(J.get('lead', .6) * sr0), np.int16)] + out)
with wave.open('audio/voice.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr0); w.writeframes(y.tobytes())
open('audio/narration.txt', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
json.dump(chap, open(f'{DIR}/chapters.json', 'w'))
print(f'audio/voice.wav {len(y)/sr0:.1f}s, {len(lines)} lines, chapters at {chap}')
