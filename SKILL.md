---
name: novel-world-film
description: Make a 10 to 25 minute horizontal film that explains a web novel's whole world, in the style of Douyin's "一口气看懂《某书》世界全图" films, with glowing 3D stick figures, a chapter nav at the top left and serif subtitles. The story arc follows the five most-liked films of a leading account in the genre - a cold open on the book's own core device, one chapter per layer of the world derived down to a claim, title and chapter cards in the gaps, the protagonist only in the coda. Covers the story skeleton, copy written by Gemini, backdrops, voice, shot table, chapter rendering, QA, cover and delivery. Use for「一口气看懂《某书》世界全图」「网文世界观长片」「小说世界观解说」「讲清楚这本书的世界」, or when given such a film as the benchmark. Needs charles-video-maker for rendering, voice, images and copy. Not for short novel clips under two minutes.
---

# novel-world-film：网文世界全图长片

把一部网文或小说的整个世界观讲成一条横版长片。仓库里有两样东西：一套流程文档，和一个拷进工程目录就能渲的模板 `template/`。

## 先读

1. `docs/story-arc.md`：故事脉络。开场摆出这本书独有的东西，正文做推演，章间放字卡，主角放最后；章数、时长、点题时间、停顿、语速都有实测数字。写骨架前必读。

2. `docs/workflow.md`：完整流程，从出图、事实、骨架、文案、配音、镜头表、渲染、质检到封面和交付，每一步的命令和踩过的坑。

## 依赖

渲染、配音、出图、文案脚本来自 [charles-video-maker](https://github.com/anneheartrecord/charles-video-maker)。模板的工具按 `$CVM_SKILL`、`~/.claude/skills`、`~/.codex/skills`、`~/.agents/skills` 的顺序找它，找不到会直接报错。文档里的 `$S` 就是它的 skill 目录。开工前跑一次 `python3 $S/scripts/check_env.py`。

## 硬规则

1. **按世界讲，不按剧情讲**：冷开场先摆出这本书独有的那件东西（`opening.device`），再点题，再给核心规则，这件东西在后面的章里要一直回来；正文一章讲世界的一层，从规则推到这一章的结论（`claim`），不报名单；上集正文不出现主角的名字，主角在尾声醒来。骨架写进 `outline.json`，过 `python3 tools/plan_copy.py lint`，有错误不往下走。

2. **章间放字卡**：点题之后停 7 秒左右放片名卡，之后每章开头停 5 秒左右放章卡，副题三项，每项原样摘自旁白；片尾放一张收尾卡。停顿写在 `joins.json`，字卡由 `plan_copy.py cards` 交给 Gemini 写，`tools/cards.py` 放进时间轴。

3. **文案交给 Gemini**：旁白、字卡、标题、简介、tags 都由 `$S/scripts/gemini_copy.py` 写，`gen` 加 `--model gemini-4-hydrogen-high`。agent 只写骨架和事实、跑 `check`、把问题写进 `feedback.txt` 让它重写，不自己改措辞。一段写完，`plan_copy.py assemble outline.json --link` 把最后一句接进下一段的任务单，再写下一段。

4. **事实带出处**：每条事实写出处，屏上的大数字挂到一条写了具体章节的事实上。拿不准的设定不写。

5. **屏上的字取自稿子**：镜头表里的标签和砸字、字卡上的副题，都是稿子里原样出现的短语，不在表里现编。封面上的地名也只用旁白里念到的。

6. **出图开工就排**：文案一定稿就列地点、排出图，其余步骤同时往下做；缺图时手绘背景自动顶上，图到了只重渲用到它的章。

7. **一条片子一种声音**：配音加 `--no-fallback`，额度用完就等，不换声音。

8. **镜头要一直动**：每分钟静止段控制在 2.2 段以内，长镜头的机位按线性进度走。

9. **交付前核帧数**：拼完用 ffprobe 数帧，必须等于全片时长乘帧率。

## 起步

```bash
cp -r <本仓库>/template <工程目录> && cd <工程目录>
cp outline.example.json outline.json          # 改成自己的书
python3 tools/plan_copy.py lint outline.json
python3 tools/plan_copy.py briefs outline.json
# 逐段：gemini_copy.py gen -> check -> plan_copy.py assemble outline.json --link
python3 tools/plan_copy.py assemble outline.json   # 出 audio/script.txt，并打印镜头表要用的 NAV
python3 tools/plan_copy.py cards outline.json      # 字卡任务单；gen -> check 之后再 assemble 一次，写出 audio/cards.json
```

之后按 `docs/workflow.md` 的第 4 步往下：配音、镜头表、时间轴、`tools/cards.py` 放字卡、静帧检查、配乐混音、分章渲染、拼接、质检、封面、交付。
