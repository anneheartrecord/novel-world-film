<div align="center">

# novel-world-film

**Explain a web novel's whole world in one 20-minute horizontal film: open on the book's own core device, derive the world chapter by chapter, keep the protagonist for last. Every frame is rendered from code.**

English | [中文](README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.9%2B-blue.svg)](https://www.python.org/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-required-007808.svg)](https://ffmpeg.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r160-black.svg)](https://threejs.org/)
[![Agent Skill](https://img.shields.io/badge/Agent-Skill-d97757.svg)](SKILL.md)

![Every shot of the sample film](examples/sample-sheet.jpg)

</div>

On Douyin there is a genre of long films titled like "the whole world of *Some Novel* in one go": horizontal, 10 to 25 minutes, glowing amber 3D stick figures, a row of chapter words at the top left, serif subtitles at the bottom. A leading account in the genre has single films at 390k likes. This repository is the full workflow for making one, plus a template that renders as is.

The workflow produced one finished 23 min 22 s film. After that, the five most-liked films of one leading account were taken apart, and the story arc was changed to tell the world first. A sample of 《玄鉴仙族》 made with that arc still sounded like a roll call, so the opening, the chapters and the cards were reworked against the same five films. The steps, numbers and pitfalls here come from all of these.

## How the story is told

The skeleton those five films share:

- **The cold open shows the book's own core device**: a train and an eyeball that serves as the sun, or a bronze table with 22 chairs above the grey fog, not scenery any novel could have. 3 to 5 lines describe it from far to near, then "this is the world of X", then the one rule that matters most. Chapter 1 starts between 24 and 52 seconds, and the device keeps coming back in the chapters.

- **One chapter per layer of the world, derived rather than listed**: geography and time, the power system, factions and ranks, how the rules work, and history last. Each chapter follows one rule to its consequences and lands on a one-sentence claim; of a list of ranks or places, only the one or two the film uses again are named. A part one has about 5 chapters of about 3 minutes each, and the nav shows one character per chapter, taken from the book's own nouns.

- **Cards in the gaps**: after the title line the narration stops for 8 to 11 seconds for a title card, the book name and "world map" over a three-item subtitle; each later chapter opens with a 4 to 8 second pause for a card with its nav character and three items; an end card closes the film.

- **Chapters hand over with a question**: each chapter ends on a question, and the next one opens by answering it.

- **The protagonist waits for the coda**: a part one never names the protagonist in the body. He wakes up in the last 30 seconds, his name is the second-to-last line, and the last line says the story starts here.

- **A slower voice**: transcripts measure 3.8 to 4.3 Chinese characters per second.

The data, the skeleton and how to write each part are in [docs/story-arc.md](docs/story-arc.md) (Chinese). The rules are built into `tools/plan_copy.py`. It lints the outline: does the device come back, does every chapter have a claim, are the beats piling up lists. It writes the rules into each section's copy brief. On the assembled narration it checks again for the protagonist's name before the coda, listing density and whether the opening's nouns return, and it checks that every card item is quoted from the narration.

## Sample

`template/` ships with a sample built on a made-up novel, 《雾港纪事》 (*Chronicles of the Fog Harbour*): a 6-line cold open showing the clock tower and a lamp wick carved with seven names, two chapters that derive "a name is a life" and "the lamp keepers trade their memories for everyone's names", and a 3-line coda: 24 lines, about 2 min 21 s with the title, chapter and end cards. Every backdrop is painted in code, so it renders with no generated images.

| Title card | Chapter card |
|:---:|:---:|
| ![](examples/frame-title.jpg) | ![](examples/frame-chapter.jpg) |
| **A big number in chapter 2** | **Coda** |
| ![](examples/frame-ring.jpg) | ![](examples/frame-coda.jpg) |

The cover follows a fixed layout: two lines of gold heavy Song type on top and a world map below, with place tags beside its nodes, every place name taken from the narration.

<img src="examples/cover.jpg" width="300" alt="Sample cover">

## Workflow

| Step | What | Tools |
|---|---|---|
| 1. Story skeleton | The theme, the device the cold open shows, which layer of the world each chapter covers and the claim it derives, the question at each chapter's end, the coda, a source for every fact | `outline.json`, `plan_copy.py lint` |
| 2. Copy | One brief per section, written by Gemini; each section's last line is passed to the next brief; the cards are written once the narration is done | `plan_copy.py briefs / cards`, `gemini_copy.py gen / check`, `plan_copy.py assemble` |
| 3. Images | Queue the backdrops as soon as the copy is final; painted backdrops stand in until they arrive | `gen_world_images.sh` |
| 4. Voice | Synthesize in parts, slow each part to about 4.2 characters per second, then join | `tts.py`, `align.py`, `join_voice.py` |
| 5. Shot table | One shot per line; every word on screen is quoted from the copy; the cards go into the chapter gaps | `shot_table.py`, `build_world.py`, `cards.py` |
| 6. Render | Chapters render in parallel and join losslessly | `render_chapters.py` |
| 7. QA | Asset names, still stretches, subtitle follow-through, contact sheets, loudness, pronunciation | `check_assets.py`, `still_check.py`, `stills.py` |
| 8. Cover and delivery | 3:4 and 4:3 covers, copy-ready post text, subtitles, a delivery report | `cover/cover.html` |

Commands, options and pitfalls for each step are in [docs/workflow.md](docs/workflow.md) (Chinese).

## Quick start

Rendering the sample needs Python 3.9+, FFmpeg and Playwright's Chromium. Making your own film also needs numpy (for `join_voice.py`) and the local agy CLI with Gemini access, which writes the copy, the voice and the backdrops. The rendering, voice, image and copy scripts come from [charles-video-maker](https://github.com/anneheartrecord/charles-video-maker), so install it first:

```bash
git clone https://github.com/anneheartrecord/charles-video-maker.git
export CVM_SKILL=$PWD/charles-video-maker/skills/charles-video-maker
python3 $CVM_SKILL/scripts/check_env.py
```

Without `CVM_SKILL`, the tools look for `charles-video-maker` under `~/.claude/skills`, `~/.codex/skills` and `~/.agents/skills`.

Render the sample:

```bash
git clone https://github.com/anneheartrecord/novel-world-film.git
cp -r novel-world-film/template my-film && cd my-film

python3 tools/plan_copy.py lint outline.example.json    # lint the sample skeleton
python3 tools/build_world.py --script audio/script.txt  # shot table -> scenes
python3 tools/dry_timeline.py --script audio/script.txt --cps 4.2   # a timeline paced by speech rate, before any voice
python3 tools/cards.py                                   # put the cards into the chapter gaps
T=$(python3 -c "import json;print(json.load(open('audio/timeline.json'))['total'])")
ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t $T audio/mix.wav  # a silent mix as long as the film
python3 tools/stills.py qa/sheet                         # the fullest frame of every shot on one sheet
python3 tools/render_chapters.py render all              # render by chapter
python3 tools/render_chapters.py join out/sample.mp4     # join
```

For your own book: write `outline.json` after `outline.example.json`, run `plan_copy.py lint` and `briefs`, have Gemini write each section, `assemble` the narration script, run `cards` and have Gemini write the cards, `assemble` again for `audio/cards.json`, then edit `shot_table.py`.

## As an agent skill

[SKILL.md](SKILL.md) at the repository root is the entry point for coding agents. Symlink the repository into your agent's skills folder, for example `~/.claude/skills/novel-world-film` or `~/.codex/skills/novel-world-film`, then ask the agent for a world-explainer film of a novel; it follows the workflow here.

## Layout

```
SKILL.md          agent entry point
docs/
  story-arc.md    the story arc: data, skeleton and cards from the five reference films
  workflow.md     full workflow, commands, pitfalls, time budget
template/         copy it into a project folder and render
  outline.example.json, copy/     sample skeleton, copy and cards
  shot_table.py, audio/script.txt sample shot table and narration
  index.html, main.js, kit.js, sets.js, paint.js, world.js, shots-lib.js, cast.js   the renderer
  cover/          cover template
  tools/          plan_copy, build_world, dry_timeline, cards, join_voice, render_chapters, stills, pack_assets, check_assets, gen_world_images
examples/         screenshots for the README
```

## License

MIT, see [LICENSE](LICENSE). Third-party code and dependencies are listed in [NOTICE.md](NOTICE.md).
