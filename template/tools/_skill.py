"""Where the charles-video-maker scripts live: $CVM_SKILL if set, else the usual skill folders."""
import os

def scripts_dir():
    cands = [os.environ.get('CVM_SKILL', '')] + [os.path.expanduser(f'~/{d}/skills/charles-video-maker')
                                                 for d in ('.claude', '.codex', '.agents')]
    for d in cands:
        if d and os.path.exists(os.path.join(d, 'scripts', 'render_parallel.py')):
            return os.path.join(d, 'scripts')
    raise SystemExit('charles-video-maker not found: set CVM_SKILL to the skill folder')
