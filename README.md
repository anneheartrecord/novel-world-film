<div align="center">

# novel-world-film

**把一部网文的整个世界观讲成一条二十分钟的横版长片：先讲世界，主角放最后。画面是代码一帧一帧渲出来的。**

[English](README_EN.md) | 中文

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.9%2B-blue.svg)](https://www.python.org/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-required-007808.svg)](https://ffmpeg.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r160-black.svg)](https://threejs.org/)
[![Agent Skill](https://img.shields.io/badge/Agent-Skill-d97757.svg)](SKILL.md)

![示例片的全部镜头](examples/sample-sheet.jpg)

</div>

抖音上有一类长片，标题形如一口气看懂《某书》世界全图：横版，十几到二十几分钟，暖琥珀色的 3D 发光火柴人，左上角一排章节导航，底部衬线字幕，做这类片子的头部账号单条点赞最高到 39 万。这个仓库是做这类片子的完整流程和一套可以直接渲的模板。

用它完整做过一期 23 分 22 秒的成片，之后又拆了一个头部账号点赞最高的五条，把故事脉络改成先讲世界。流程、数字和坑都来自这两次的记录。

## 故事怎么讲

这五条片子的共同骨架：

- **冷开场**：3 到 5 句把一个地方从远到近讲出来，接一句这里是某某的世界，再给一条最核心的规则，第一章在 24 到 52 秒之间开始。

- **正文一章讲世界的一层**：地理和时间、力量体系、势力和等级、规则怎么运作，历史放在最后。上集 5 章左右，平均每章约 3 分钟，导航一章一个字。

- **章与章用问题接**：每章最后一句抛一个问题，下一章第一句接住。

- **主角放在尾声**：上集正文不点主角的名字，最后 30 秒主角醒来，名字放在倒数第二句，最后一句是故事从这里开始。

- **语速放慢**：转写稿实测每秒 3.8 到 4.3 字。

完整的数据、骨架和每段的写法见 [docs/story-arc.md](docs/story-arc.md)。这些规则写进了 `tools/plan_copy.py`：它检查骨架，把规则写进每一段的文案任务单，拼旁白稿时再查一遍尾声之前有没有出现主角的名字。

## 示例

`template/` 自带一部虚构小说《雾港纪事》的示例：冷开场 6 句、两章、尾声 3 句，共 22 句，约 1 分 50 秒。背景全部用代码手绘，不需要任何生成图，拷出来就能渲。

| 冷开场点题 | 第 2 章的大数字 | 尾声 |
|:---:|:---:|:---:|
| ![](examples/frame-title.jpg) | ![](examples/frame-ring.jpg) | ![](examples/frame-coda.jpg) |

封面是一套固定版式：上方两行金色粗宋体，下方一张世界地图，节点旁贴地名标签，地名全部取自旁白。

<img src="examples/cover.jpg" width="300" alt="示例封面">

## 流程

| 步骤 | 做什么 | 工具 |
|---|---|---|
| 1. 叙事骨架 | 冷开场、每章讲世界的哪一层、章尾的问题、尾声、每条事实的出处 | `outline.json`，`plan_copy.py lint` |
| 2. 文案 | 每段一份任务单，交给 Gemini 写，写完一段把最后一句接进下一段 | `plan_copy.py briefs`，`gemini_copy.py gen / check`，`plan_copy.py assemble` |
| 3. 出图 | 文案定稿就排背景图，缺图时用手绘背景顶上 | `gen_world_images.sh` |
| 4. 配音 | 分段合成，按段统一拉到每秒约 4.2 字，再拼接 | `tts.py`，`align.py`，`join_voice.py` |
| 5. 镜头表 | 一句一个镜头，屏上的字全部原样取自稿子 | `shot_table.py`，`build_world.py` |
| 6. 渲染 | 分章并行渲，无损拼接 | `render_chapters.py` |
| 7. 质检 | 素材名、静止段、字幕跟随、抽帧、响度、读音 | `check_assets.py`，`still_check.py`，`stills.py` |
| 8. 封面和交付 | 3:4 和 4:3 封面、可复制的发布文案、字幕、交付报告 | `cover/cover.html` |

每一步的命令、参数和踩过的坑见 [docs/workflow.md](docs/workflow.md)。

## 快速开始

渲示例片需要 Python 3.9 以上、FFmpeg 和 Playwright 的 Chromium。做自己的片子还要 numpy（`join_voice.py` 用），以及能调 Gemini 的本机 agy 命令行：文案、配音和背景图都靠它。渲染、配音、出图、文案这些底层脚本来自 [charles-video-maker](https://github.com/anneheartrecord/charles-video-maker)，先把它装好：

```bash
git clone https://github.com/anneheartrecord/charles-video-maker.git
export CVM_SKILL=$PWD/charles-video-maker/skills/charles-video-maker
python3 $CVM_SKILL/scripts/check_env.py
```

`CVM_SKILL` 不设时，工具会依次在 `~/.claude/skills`、`~/.codex/skills`、`~/.agents/skills` 下找 `charles-video-maker`。

渲出示例片：

```bash
git clone https://github.com/anneheartrecord/novel-world-film.git
cp -r novel-world-film/template my-film && cd my-film

python3 tools/plan_copy.py lint outline.example.json    # 检查示例骨架
python3 tools/build_world.py --script audio/script.txt  # 镜头表 -> 场景
python3 tools/dry_timeline.py --script audio/script.txt --cps 4.2   # 没配音时按语速排时间轴
ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t 111 audio/mix.wav  # 一条静音混音
python3 tools/stills.py qa/sheet                         # 每个镜头最满的一帧，拼成一张图
python3 tools/render_chapters.py render all              # 分章渲染
python3 tools/render_chapters.py join out/sample.mp4     # 拼接
```

换成自己的书：照 `outline.example.json` 写 `outline.json`，跑 `plan_copy.py lint` 和 `briefs`，用 Gemini 逐段写完文案，`assemble` 出旁白稿，再改 `shot_table.py`。

## 作为 Agent Skill 使用

仓库根目录的 [SKILL.md](SKILL.md) 是给编码 agent 读的入口。把仓库软链进 agent 的 skills 目录，比如 `~/.claude/skills/novel-world-film` 或 `~/.codex/skills/novel-world-film`，再对 agent 说做一期一口气看懂某书世界全图，它会按这里的流程走。

## 目录

```
SKILL.md          agent 入口
docs/
  story-arc.md    故事脉络：五条对标片的数据和骨架
  workflow.md     完整流程、命令、坑和时间预算
template/         拷进工程目录就能渲的模板
  outline.example.json, copy/     示例骨架和文案
  shot_table.py, audio/script.txt 示例镜头表和旁白稿
  index.html, main.js, kit.js, sets.js, paint.js, world.js, shots-lib.js, cast.js   渲染引擎
  cover/          封面模板
  tools/          plan_copy、build_world、dry_timeline、join_voice、render_chapters、stills、pack_assets、check_assets、gen_world_images
examples/         README 用的截图
```

## 许可

MIT，见 [LICENSE](LICENSE)。第三方代码和依赖见 [NOTICE.md](NOTICE.md)。
