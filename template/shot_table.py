# Shot table for tools/build_world.py: one row per scene (chapter, line index, kind, options).
# This sample uses only painted backdrops (haze, lake, tower, relics ... in paint.js), so it renders with no images.
# Every lab and slam quotes a phrase from audio/script.txt, which the copy model wrote; nothing on screen is made up here.
EP = '全图'                      # the word before the chapter nav, top left
NAV = ['', '地', '灯']           # one short word per chapter; '' for the cold open, which lights nothing
CONF = {
    'leadFace': None,            # assets.js name of the protagonist's portrait, shown in his head ring (lead=1 rows)
    'phonePhoto': None,          # assets.js name of the photo on the phone screen (phone kind)
    'backLift': {},              # per backdrop image: how far to move it down so its subject isn't cropped, e.g. {'tower': .3}
}
T = [
    # ---- c0 cold open: one place from far to near, the title line, then the core rule ----
    (0, 0, 'back', dict(img='haze', v=1, fig='none', lab='灰雾')),
    (0, 1, 'back', dict(img='lake', v=0, fig='none', lab='雾港')),
    (0, 2, 'back', dict(img='tower', v=2, fig='none', lab='钟楼')),
    (0, 3, 'back', dict(img='lake', v=3, fig='none', lab='铁笼', red=1)),
    (0, 4, 'card', dict(img='haze', v=0, slam=['雾港纪事', '雾港纪事', 0])),
    (0, 5, 'crowd', dict(v=0, n=8, walk=1, ghosts=2, reveal=1, slam=['散成雾', '名字忘光就会散成雾', 1])),
    # ---- c1 地: the place and how it works ----
    (1, 0, 'back', dict(img='lake', v=1, fig='hero', lab='栈桥')),
    (1, 1, 'back', dict(img='haze', v=2, fig='none', lab='往城里涨')),
    (1, 2, 'ghostwalk', dict(v=0, dark=1, slam=['不许点灯', '一律不许点灯', 1])),
    (1, 3, 'slump', dict(v=1, lab='忘了叫什么')),
    (1, 4, 'crowd', dict(v=2, n=6, ghosts=3, lab='雾又浓了', red=1)),
    (1, 5, 'door', dict(lab='门牌')),
    (1, 6, 'back', dict(img='tower', v=2, fig='none', lab='一直亮着', end=1)),
    # ---- c2 灯: the power that answers chapter 1's question ----
    (2, 0, 'back', dict(img='tower', v=0, fig='hero', lab='守灯人')),
    (2, 1, 'card', dict(img='relics', v=1, fig='hero', lab='灯契')),
    (2, 2, 'pre', dict(pre='demoGold', lab='刻在灯芯上')),
    (2, 3, 'slump', dict(v=0, slam=['代价', '这也有代价', 1])),
    (2, 4, 'ring', dict(v=1, n=7, out=1, num=['7', '守灯人'], lab='轮流上钟楼')),
    (2, 5, 'domain', dict(v=3, lab='淹掉整座雾港', red=1)),
    # ---- coda, appended to the last chapter: the protagonist wakes, his name is the second-to-last line ----
    (2, 6, 'back', dict(img='tower', v=3, fig='hero', lab='熄灭的灯')),
    (2, 7, 'card', dict(img='relics', v=3, fig='hero', slam=['沈舟', '沈舟', 0])),
    (2, 8, 'back', dict(img='tower', v=2, fig='none', end=1)),
]
