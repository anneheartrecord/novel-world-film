// ===== timeline, nav, slams, subtitles, frame =====
const SC = {}; TL.scenes.forEach((s, i) => SC[s.name] = { ...s.cues, start: s.start, end: (TL.scenes[i + 1] || { start: TL.total }).start, name: s.name });
const sceneAt = t => { let s = TL.scenes[0]; for (const x of TL.scenes) if (t >= x.start) s = x; return s.name; };
const chapterOf = nm => { const m = /^c(\d+)/.exec(nm); return m ? +m[1] : -1; };   // scene names start with c<chapter>
// a blank nav word (the cold open before chapter 1) takes no slot and lights nothing, like the reference films
$('nav').innerHTML = `<span class="ep">${WORDS.ep}</span>` + WORDS.nav.map((w, i) => w ? `<i>·</i><span id="nv${i}">${w}</span>` : '').join('');
const SLAMS = TL.scenes.filter(s => s.cues.slam != null && WORDS.slams && WORDS.slams[s.name]).map(s => ({ T: s.cues.slam, ...WORDS.slams[s.name] }));
// cards (tools/cards.py): silent text in the gaps between chapters, drawn over the moving scene like the reference films
// TL.cards rows: [start, end, title, subtitle, chapter it announces (-1 for the end card), kind title|chapter|end]
const TC = TL.cards || []; let tcKey = '';
function drawCard(t0) {
  const c = TC.find(c => t0 >= c[0] && t0 < c[1]), el = $('tcard');
  if (!c) { el.style.display = 'none'; $('labs').style.opacity = 1; return null; }
  const [a, b, title, sub, , kind] = c;
  if (tcKey !== a + title) { tcKey = a + title;
    el.className = kind; el.querySelector('.t').innerHTML = title.replace('·', '<b>·</b>');
    el.querySelector('.s').innerHTML = sub ? sub.split(/\s*·\s*/).join('<i>·</i>') : ''; }
  const op = ss(a, a + .6, t0) * (1 - ss(b - .5, b, t0)), u = clamp((t0 - a) / (b - a));
  el.style.display = 'flex'; el.style.opacity = op; $('labs').style.opacity = 1 - op;   // the last shot's labels give way
  el.querySelector('.t').style.transform = `scale(${1 + .04 * u})`;   // a slow push and a drifting glow keep the card
  el.querySelector('.glow').style.transform = `translateX(${lerp(-640, 640, u)}px)`;   // alive on a long gap (still_check)
  el.querySelector('.s').style.opacity = ss(a + .5, a + 1.1, t0); el.querySelector('.ln').style.opacity = ss(a + .3, a + .9, t0);
  return c;
}
let AIR = {};   // per-frame look settings a shot may change
function resetFrame() {
  FIGS.forEach(resetFig); CARDS.forEach(cd => cd.g.visible = false); smoke.visible = false; clearLabels(); bigNum('', '', 0);
  resetStreet(); resetClassroom(); resetProps && resetProps();
  AIR = { dust: 0xffb870, dustOp: .8, bloom: 1, exposure: 1.05 };
}
window.render = t0 => {
  let t = t0; for (const s of SLAMS) if (t >= s.T - .1 && t < s.T) t = s.T - .1;   // freeze the last 3 frames before a slam
  resetFrame();
  const nm = sceneAt(t), c = SC[nm]; (SHOTS[nm] || worldShot(nm) || SHOTS.missing)(t, c);
  renderer.toneMappingExposure = AIR.exposure;
  drawDust(t0, AIR.dust, AIR.dustOp); renderer.render(scene, camera); bloom(AIR.bloom); grainAt(t0);
  const card = drawCard(t0), ch = card && card[4] >= 0 ? card[4] : chapterOf(nm);   // a chapter card already lights its chapter
  WORDS.nav.forEach((w, i) => { if (w) $('nv' + i).className = i === ch ? 'on' : ''; });
  // dim -> freeze -> slam
  const s = SLAMS.find(s => t0 >= s.T - .8 && t0 < s.T + 2.4), big = $('big'), ring = $('ring');
  const dim = s ? ss(s.T - .75, s.T - .1, t) * (1 - ss(s.T, s.T + .08, t0)) : 0; $('dim').style.opacity = .68 * dim;
  if (s && t0 >= s.T) { const kb = clamp((t0 - s.T) / .18); big.textContent = s.text; big.className = s.red ? 'red' : ''; big.style.opacity = 1 - ss(s.T + 1.6, s.T + 2.0, t0);
    big.style.transform = `translate(-50%,-50%) scale(${lerp(1.9, 1, eout(kb))})`;
    const kr = clamp((t0 - s.T) / .5); ring.style.opacity = kr < 1 ? 1 - kr : 0; ring.style.transform = `scale(${.3 + 2.4 * eout(kr)})`; $('flash').style.opacity = .18 * (1 - clamp((t0 - s.T) / .2)); }
  else { big.style.opacity = 0; ring.style.opacity = 0; $('flash').style.opacity = 0; }
  const cur = TL.subs.find(([a, b]) => t0 >= a - .05 && t0 < b + .04), sub = $('sub');
  sub.textContent = cur ? cur[2] : ''; sub.style.opacity = cur && !card ? clamp((t0 - cur[0] + .05) / .08) : 0;
};
window.ready = false;
Promise.all(Object.entries(window.ASSETS || {}).map(([k, f]) => loadImg(k, f))).then(() => document.fonts.ready).then(() => { boardKey = ""; window.render(0); window.ready = true; });
