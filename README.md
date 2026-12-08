<div align="center">

# novel-world-film

**把一部网文的整个世界观讲成一条二十分钟的横版长片：开场摆出这本书独有的东西，正文做推演，主角放最后。画面是代码一帧一帧渲出来的。**

[English](README_EN.md) | 中文

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.9%2B-blue.svg)](https://www.python.org/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-required-007808.svg)](https://ffmpeg.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r160-black.svg)](https://threejs.org/)
[![Agent Skill](https://img.shields.io/badge/Agent-Skill-d97757.svg)](SKILL.md)

![示例片的全部镜头](examples/sample-sheet.jpg)

</div>

抖音上有一类长片，标题形如一口气看懂《某书》世界全图：横版，十几到二十几分钟，暖琥珀色的 3D 发光火柴人，左上角一排章节导航，底部衬线字幕，做这类片子的头部账号单条点赞最高到 39 万。这个仓库是做这类片子的完整流程和一套可以直接渲的模板。

用它完整做过一期 23 分 22 秒的成片，之后又拆了一个头部账号点赞最高的五条，把故事脉络改成先讲世界；再用新骨架做了一条《玄鉴仙族》样片，听着还是像报名单，又对照那五条改了开场、正文和字卡。流程、数字和坑都来自这几次的记录。

## 故事怎么讲

这五条片子的共同骨架：

- **冷开场摆出这本书独有的东西**：比如一列火车和一颗当太阳用的眼球，或者灰雾上的一张青铜长桌和 22 把椅子，而不是换哪本书都成立的山水。3 到 5 句从远到近，接一句这里是某某的世界，再给一条最核心的规则，第一章在 24 到 52 秒之间开始。这件东西在后面的章里一直回来。

- **正文一章讲世界的一层，做推演不报名单**：地理和时间、力量体系、势力和等级、规则怎么运作，历史放在最后。每章从一条规则推到它的后果，落到一句结论上；一串等级和地名只留后面还会用到的一两个。上集 5 章左右，平均每章约 3 分钟，导航一章一个字，取自书里的名词。

- **章间停下来放字卡**：点题之后停 8 到 11 秒放片名卡，书名·世界全图加三项副题；之后每章开头停 4 到 8 秒放章卡，导航字加三项副题；片尾放一张收尾卡。

- **章与章用问题接**：每章最后一句抛一个问题，下一章第一句接住。

- **主角放在尾声**：上集正文不点主角的名字，最后 30 秒主角醒来，名字放在倒数第二句，最后一句是故事从这里开始。

- **语速放慢**：转写稿实测每秒 3.8 到 4.3 字。

完整的数据、骨架和每段的写法见 [docs/story-arc.md](docs/story-arc.md)。这些规则写进了 `tools/plan_copy.py`：它检查骨架，开场那件东西有没有在后面的章里回来、每章有没有结论、beats 里是不是堆了名单；把规则写进每一段的文案任务单；拼旁白稿时再查一遍主角名字、列举密度和开场名词的回收，并检查字卡副题是不是原样出自旁白。

## 示例

`template/` 自带一部虚构小说《雾港纪事》的示例：冷开场 6 句摆出钟楼和刻着七个名字的灯芯，两章分别推到名字就是命、守灯人拿记忆换全城人的名字，尾声 3 句，共 24 句，加上片名卡、章卡和片尾卡约 2 分 21 秒。背景全部用代码手绘，不需要任何生成图，拷出来就能渲。

| 片名卡 | 章卡 |
|:---:|:---:|
| ![](examples/frame-title.jpg) | ![](examples/frame-chapter.jpg) |
| **第 2 章的大数字** | **尾声** |
| ![](examples/frame-ring.jpg) | ![](examples/frame-coda.jpg) |

封面是一套固定版式：上方两行金色粗宋体，下方一张世界地图，节点旁贴地名标签，地名全部取自旁白。

<img src="examples/cover.jpg" width="300" alt="示例封面">

## 流程

| 步骤 | 做什么 | 工具 |
|---|---|---|
| 1. 叙事骨架 | 主题、开场摆出的那件东西、每章讲世界的哪一层和推出的结论、章尾的问题、尾声、每条事实的出处 | `outline.json`，`plan_copy.py lint` |
| 2. 文案 | 每段一份任务单，交给 Gemini 写，写完一段把最后一句接进下一段；旁白写完再写字卡 | `plan_copy.py briefs / cards`，`gemini_copy.py gen / check`，`plan_copy.py assemble` |
| 3. 出图 | 文案定稿就排背景图，缺图时用手绘背景顶上 | `gen_world_images.sh` |
| 4. 配音 | 分段合成，按段统一拉到每秒约 4.2 字，再拼接 | `tts.py`，`align.py`，`join_voice.py` |
| 5. 镜头表 | 一句一个镜头，屏上的字全部原样取自稿子；字卡放进章间停顿 | `shot_table.py`，`build_world.py`，`cards.py` |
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
python3 tools/cards.py                                   # 把字卡放进章间停顿
T=$(python3 -c "import json;print(json.load(open('audio/timeline.json'))['total'])")
ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t $T audio/mix.wav  # 一条和全片一样长的静音混音
python3 tools/stills.py qa/sheet                         # 每个镜头最满的一帧，拼成一张图
python3 tools/render_chapters.py render all              # 分章渲染
python3 tools/render_chapters.py join out/sample.mp4     # 拼接
```

换成自己的书：照 `outline.example.json` 写 `outline.json`，跑 `plan_copy.py lint` 和 `briefs`，用 Gemini 逐段写完文案，`assemble` 出旁白稿，再 `cards` 写字卡、`assemble` 出 `audio/cards.json`，最后改 `shot_table.py`。

## 作为 Agent Skill 使用

仓库根目录的 [SKILL.md](SKILL.md) 是给编码 agent 读的入口。把仓库软链进 agent 的 skills 目录，比如 `~/.claude/skills/novel-world-film` 或 `~/.codex/skills/novel-world-film`，再对 agent 说做一期一口气看懂某书世界全图，它会按这里的流程走。

## 目录

```
SKILL.md          agent 入口
docs/
  story-arc.md    故事脉络：五条对标片的数据、骨架和字卡
  workflow.md     完整流程、命令、坑和时间预算
template/         拷进工程目录就能渲的模板
  outline.example.json, copy/     示例骨架、文案和字卡
  shot_table.py, audio/script.txt 示例镜头表和旁白稿
  index.html, main.js, kit.js, sets.js, paint.js, world.js, shots-lib.js, cast.js   渲染引擎
  cover/          封面模板
  tools/          plan_copy、build_world、dry_timeline、cards、join_voice、render_chapters、stills、pack_assets、check_assets、gen_world_images
examples/         README 用的截图
```

## 许可

MIT，见 [LICENSE](LICENSE)。第三方代码和依赖见 [NOTICE.md](NOTICE.md)。
