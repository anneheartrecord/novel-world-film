// Cover content. Edit this file only; cover.html reads it.
// img: a text-free 3:4 map made with agy_image.py (paths are relative to this folder). Leave it empty to preview the layout on a plain background.
// nodes: x, y in source-image pixels. Take every label verbatim from the narration.
//   lake: 1 draws no ring (for a lake or pit already in the art); red: 1 tints the tag; dx, dy nudge the tag.
// fitV / fitH: scale and offset of the art in the 3:4 and 4:3 layouts.
// mark: optional account name and avatar in the top-left corner. Use your own account, never the benchmark's.
window.COVER = {
  title: ['雾港纪事', '世界全图'],   // the sample book; line two is 世界全图, or a keyword plus 真相
  img: 'sample-map.jpg',
  srcW: 1080, srcH: 1440,
  fitV: { s: 1.15 },
  fitH: { s: 1.0, ox: 440, oy: -405 },
  mark: null,   // e.g. { img: 'mark.png', text: '账号名' }
  nodes: [      // every label is a place the sample narration names
    { x: 650, y: 935, t: '铁笼', lake: 1, red: 1, dx: 96, dy: 10 },
    { x: 538, y: 944, t: '钟楼' },
    { x: 437, y: 767, t: '雾港' },
    { x: 308, y: 860, t: '断崖' },
    { x: 780, y: 843, t: '栈桥' },
    { x: 741, y: 1037, t: '海面' },
  ],
};
