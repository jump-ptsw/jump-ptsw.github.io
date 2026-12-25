const root = document.documentElement, $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Dark is the site's own look. The button switches the whole page. */
const label = () => {
  const day = root.dataset.look === 'light';
  const words = day ? 'Use dark pages' : 'Use light pages';
  $('theme').textContent = words;
  const top = document.querySelector('.switch'); top.setAttribute('aria-label', words); top.title = words;
  document.querySelector('meta[name=theme-color]').content = day ? '#ffffff' : '#000000';
};
const flip = () => {
  root.dataset.look = root.dataset.look === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('look', root.dataset.look); } catch (e) {}
  label(); draw();
};
for (const b of document.querySelectorAll('[data-theme]')) b.onclick = async () => {
  if (still || !document.startViewTransition) return flip();
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('wipe');
  const t = document.startViewTransition(flip);
  t.finished.finally(() => root.classList.remove('wipe'));
  try { await t.ready; } catch (e) { return; }
  root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
};

/* The cursor's light, for the dividing lines. */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  let mx = 0, my = 0, due = 0;
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    due ||= requestAnimationFrame(() => { due = 0; root.style.setProperty('--mx', mx + 'px'); root.style.setProperty('--my', my + 'px'); });
  }, { passive: true });
}
label();

/* Resume window. Without script, the links simply open the PDF. */
const cv1 = $('resume'), sheet = cv1.querySelector('.page');
for (const a of document.querySelectorAll('[data-resume]')) a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || !cv1.showModal) return;
  e.preventDefault(); cv1.showModal(); sheet.scrollTop = 0;
});
$('shut').onclick = () => cv1.close();
cv1.addEventListener('click', e => { if (e.target === cv1) cv1.close(); });
$('zoom').onclick = () => {
  const big = sheet.classList.toggle('big');
  $('zoom').textContent = big ? 'Fit page' : 'Zoom in';
  $('zoom').setAttribute('aria-pressed', big);
};
/* On claude.ai a plain download link is blocked, so save through the page's own route there. */
const saver = self.claude?.use?.('downloads');
$('save').addEventListener('click', async e => {
  if (!saver) return;
  e.preventDefault();
  const b = $('save');
  try {
    const d = await saver, r = await fetch('resume.pdf');
    if (!d || !r.ok) throw 0;
    await d.save({ filename: 'Jump_Pratumsuwan_Resume.pdf', data: await r.blob() });
  } catch (err) { b.textContent = 'Not saved, try again'; setTimeout(() => b.textContent = 'Download', 2500); }
});

/* Galleries: arrow buttons, arrow keys, and videos pause when you move on. */
for (const g of document.querySelectorAll('.gallery')) {
  const strip = g.querySelector('.strip'), slides = [...strip.children];
  if (slides.length < 2) { strip.removeAttribute('tabindex'); continue; }
  const bar = document.createElement('div'), text = document.createElement('span');
  bar.className = 'steps';
  const make = (sign, name, d) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = sign; b.setAttribute('aria-label', name);
    b.onclick = () => go(at + d);
    return b;
  };
  const prev = make('\u2190', 'Previous picture', -1), next = make('\u2192', 'Next picture', 1);
  let at = 0;
  const show = () => {
    text.textContent = `${at + 1} of ${slides.length}`;
    prev.disabled = !at; next.disabled = at === slides.length - 1;
    slides.forEach((s, i) => { s.inert = i !== at; if (i !== at) s.querySelector('video')?.pause(); });
  };
  const go = i => {
    if (i < 0 || i >= slides.length) return;
    strip.scrollTo({ left: i * strip.clientWidth, behavior: still ? 'auto' : 'smooth' });
  };
  strip.addEventListener('scroll', () => {
    const i = Math.min(slides.length - 1, Math.max(0, Math.round(strip.scrollLeft / strip.clientWidth)));
    if (i !== at) { at = i; show(); }
  }, { passive: true });
  strip.addEventListener('keydown', e => {
    if (e.target !== strip) return;
    if (e.key === 'Enter') { slides[at].querySelector('img')?.click(); return; }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); go(at + (e.key === 'ArrowRight' ? 1 : -1));
  });
  text.setAttribute('aria-live', 'polite');
  bar.append(prev, next, text); strip.after(bar); show();
}

/* Click a picture to see it larger. */
const view = $('view');
let from = null;
document.addEventListener('click', e => {
  const pic = e.target.closest('.certs button')?.querySelector('img') || (e.target.matches('.gallery img') && e.target);
  if (!pic || !view.showModal) return;
  const big = view.querySelector('img');
  big.src = pic.src; big.alt = pic.alt; from = pic;
  grow(pic, big, () => view.showModal());
});
view.addEventListener('click', e => { if (e.target === view || e.target.closest('button')) grow(view.querySelector('img'), from, () => view.close()); });
async function grow(a, b, change) {       // the same picture moves from a to b
  if (still || !document.startViewTransition) return change();
  a.style.viewTransitionName = 'pic';
  const t = document.startViewTransition(async () => {
    a.style.viewTransitionName = ''; change(); b.style.viewTransitionName = 'pic';
    try { await b.decode(); } catch (e) {}
  });
  try { await t.finished; } finally { b.style.viewTransitionName = ''; }
}

/* The rover mascot glances at the cursor, and looks up when pressed. */
const pal = document.querySelector('.pal'), pupils = pal.querySelectorAll('.pupil');
if (!still) addEventListener('pointermove', e => {
  const r = pal.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .4), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 4;
  for (const p of pupils) p.style.transform = `translate(${dx / d * k}px,${Math.max(-1, dy / d * k)}px)`;
}, { passive: true });
let calm = 0;
pal.onclick = () => { pal.classList.add('up'); clearTimeout(calm); calm = setTimeout(() => pal.classList.remove('up'), 1400); };

/* Copy email */
$('copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('thakorn.ptsw@gmail.com'); b.textContent = 'Copied'; }
  catch (err) { b.textContent = 'Select the address to copy it'; }
  setTimeout(() => b.textContent = 'Copy email', 2000);
};

/* One lamp sits behind the tabs. It rests on the section being read
   and slides to whichever tab is hovered or focused. */
const tabs = [...document.querySelectorAll('.tabs a')], lamp = document.querySelector('.tabs .lamp');
let current = null, held = null, letGo = 0;
let aim = null, settle = 0;               // where a click is heading, until the scroll settles
function light() {
  const a = held || current;
  if (a) {
    const hidden = getComputedStyle(lamp).opacity < .05;
    if (hidden) lamp.style.transition = 'none';      // appear in place, do not fly in
    lamp.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`;
    if (hidden) { lamp.offsetWidth; lamp.style.transition = ''; }
  }
  lamp.style.opacity = a ? (held ? 1 : .8) : 0;
  tabs.forEach(t => t.classList.toggle('lit', t === a));
}
const hold = t => { clearTimeout(letGo); held = t; light(); };
const release = () => { clearTimeout(letGo); letGo = setTimeout(() => { held = null; light(); }, 140); };
const head = (tab, r) => {
  aim = { tab, role: r };
  clearTimeout(settle); settle = setTimeout(arrive, 400);
  onScroll();
};
const arrive = () => { aim = null; onScroll(); };
for (const t of tabs) {
  t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold(t); });
  t.addEventListener('focus', () => { if (t.matches(':focus-visible')) hold(t); });
  t.addEventListener('blur', () => { if (held === t && !t.matches(':hover')) release(); });
  t.addEventListener('click', () => head(t, t.hash === '#experience' ? 0 : role));
}
document.querySelector('.tabs').addEventListener('pointerleave', release);

/* The timeline: light passes to the role being read. */
const rows = [...document.querySelectorAll('.rail a')], roles = rows.map(r => document.querySelector(r.hash));
let role = -1;
rows.forEach((r, i) => r.addEventListener('click', () => head(tabs.find(t => t.hash === '#experience'), i)));
function setRole(i) {
  if (i === role) return;
  role = i;
  rows.forEach((r, k) => { r.classList.toggle('lit', k === i); k === i ? r.setAttribute('aria-current', 'true') : r.removeAttribute('aria-current'); });
  roles.forEach((r, k) => r.classList.toggle('lit', k === i));
  document.querySelector('.rail .lamp').style.transform = `translateY(${i * 100}%)`;
}
function onScroll() {
  const line = innerHeight * .4;
  let cur = null;
  for (const t of tabs) if (document.querySelector(t.hash).getBoundingClientRect().top < line) cur = t;
  const end = innerHeight + scrollY >= root.scrollHeight - 4 && scrollY > 0;
  if (end) cur = tabs.at(-1);
  if (aim) cur = aim.tab;                 // keep the light on the target while passing other sections
  if (cur !== current) {
    current = cur;
    tabs.forEach(t => t === cur ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    light();
  }
  let i = 0;
  roles.forEach((r, k) => { if (r.getBoundingClientRect().top < line) i = k; });
  setRole(aim ? aim.role : i);
}
addEventListener('scroll', () => {
  if (aim) { clearTimeout(settle); settle = setTimeout(arrive, 160); }
  onScroll();
}, { passive: true });
addEventListener('resize', light);
document.fonts?.ready.then(light);
onScroll();

/* Particle filter: a small version of the method the maze rover uses.
   As on the real rover, it starts parallel to the walls.
   One maze cell is 30.48 cm and the simulated sonar stops at 65 cm. */
const WIDE = innerWidth > 700;
const MAP = WIDE
  ? ['...#....#...', '.#.#.##...#.', '.#......#.#.', '...##.#...#.']
  : ['...#....', '.#.#.##.', '.#......', '...##.#.'];
const W = MAP[0].length, H = 4, N = WIDE ? 1400 : 900, CELL = 30.48, RANGE = 65 / CELL;
const cv = $('maze'), cx = cv.getContext('2d');
const open = (x, y) => x > 0 && y > 0 && x < W && y < H && MAP[y | 0][x | 0] === '.';
const rnd = s => (Math.random() + Math.random() + Math.random() - 1.5) * 2 * s;
const free = () => { let x, y; do { x = Math.random() * W; y = Math.random() * H; } while (!open(x, y)); return { x, y, a: (Math.random() * 4 | 0) * Math.PI / 2 + rnd(.05) }; };
function sonar(p, i) {
  const a = p.a + i * Math.PI / 3, dx = Math.cos(a) * .05, dy = Math.sin(a) * .05;
  let x = p.x, y = p.y, d = 0;
  while (d < RANGE && open(x, y)) { x += dx; y += dy; d += .05; }
  return d;
}
function route(from, to) {               // shortest path between cells
  const prev = { [from]: null }, q = [from];
  while (q.length) {
    const c = q.shift(); if (c === to) break;
    const x = c % W, y = c / W | 0;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (open(x + i + .5, y + j + .5) && !((c + i + j * W) in prev)) { prev[c + i + j * W] = c; q.push(c + i + j * W); }
  }
  const out = []; for (let c = to; c != null; c = prev[c]) out.unshift(c);
  return out;
}

const CELLS = [...Array(W * H).keys()].filter(c => open(c % W + .5, (c / W | 0) + .5));
const ROUTES = CELLS.flatMap(a => CELLS.map(b => route(a, b))).filter(p => p.length > 7);

let bot, ps, moves, frame = 0, clock = 0, running = false;
let over = -1;                            // the open cell under the cursor
function reset(cell) {                    // cell: where a visitor dropped the rover
  let all = ROUTES;
  if (cell != null) {
    const mine = CELLS.map(c => route(cell, c)), top = Math.max(...mine.map(p => p.length));
    all = mine.filter(p => p.length >= Math.min(8, top));
  }
  const path = all[Math.random() * all.length | 0], from = path[0];
  let a = (Math.random() * 4 | 0) * Math.PI / 2;
  bot = { x: from % W + .5, y: (from / W | 0) + .5, a };
  ps = Array.from({ length: N }, free);
  moves = [];
  for (let i = 1; i < path.length; i++) {
    const d = path[i] - path[i - 1], want = d === 1 ? 0 : d === W ? Math.PI / 2 : d === -1 ? Math.PI : -Math.PI / 2;
    const turn = Math.atan2(Math.sin(want - a), Math.cos(want - a));
    if (Math.abs(turn) > .01) moves.push({ turn, go: 0, n: 24 });
    moves.push({ turn: 0, go: 1, n: 32 });
    a = want;
  }
}
function sense() {
  const z = [0, 1, 2, 3, 4, 5].map(i => sonar(bot, i) + rnd(.03));
  let sum = 0;
  const w = ps.map(p => {
    if (!open(p.x, p.y)) return 0;
    let e = 0; for (let i = 0; i < 6; i++) e += Math.min((sonar(p, i) - z[i]) ** 2, 1);
    const v = Math.exp(-e / .16); sum += v; return v;
  });
  if (!sum) { ps = Array.from({ length: N }, free); return; }
  let r = Math.random() * sum / N, c = w[0], i = 0;
  ps = ps.map((_, k) => {
    const t = r + k * sum / N;
    while (c < t && i < N - 1) c += w[++i];
    return k % 50 ? { x: ps[i].x + rnd(.03), y: ps[i].y + rnd(.03), a: ps[i].a + rnd(.03) } : free();
  });
}
function step() {                         // returns false when the run is over
  const m = moves[0]; if (!m) return false;
  const move = (p, s) => {
    p.a += m.turn / m.n + (s && rnd(.006));
    const d = m.go / m.n + (s && rnd(.006));
    p.x += Math.cos(p.a) * d; p.y += Math.sin(p.a) * d;
  };
  move(bot, 0); ps.forEach(p => move(p, 1));
  m.k = (m.k || 0) + 1;
  if (m.k % 8 === 0) sense();
  if (m.k === m.n) moves.shift();
  return moves.length > 0;
}
const NIGHT = { floor: '#050b1c', wall: '#142a5e', dot: '#9dbbff', bot: '#fff', nose: '#000', beam: ['rgba(255,255,255,.75)', 'rgba(214,226,255,.3)', 'rgba(160,186,255,0)'] };
const DAY = { floor: '#e9eef9', wall: '#0b1a3e', dot: '#2450c8', bot: '#0b1a3e', nose: '#fff', beam: ['rgba(74,114,224,.6)', 'rgba(74,114,224,.24)', 'rgba(74,114,224,0)'] };
function draw() {
  const ink = root.dataset.look === 'light' ? DAY : NIGHT;
  const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, s = w / W;
  if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(w * r * H / W); }
  cx.setTransform(s * r, 0, 0, s * r, 0, 0);
  cx.fillStyle = ink.floor; cx.fillRect(0, 0, W, H);
  /* The rover's lamp: trace rays to the walls, then fill the shape they make. */
  const g = cx.createRadialGradient(bot.x, bot.y, .1, bot.x, bot.y, 2.6);
  [0, .35, 1].forEach((at, i) => g.addColorStop(at, ink.beam[i]));
  cx.fillStyle = g; cx.beginPath();
  for (let i = 0; i < 300; i++) {
    const a = i / 300 * Math.PI * 2, dx = Math.cos(a) * .03, dy = Math.sin(a) * .03;
    let x = bot.x, y = bot.y, d = 0;
    while (d < 2.6 && open(x, y)) { x += dx; y += dy; d += .03; }
    cx.lineTo(x, y);
  }
  cx.fill();
  cx.fillStyle = ink.wall;
  MAP.forEach((row, y) => [...row].forEach((c, x) => c === '#' && cx.fillRect(x, y, 1.004, 1.004)));
  cx.fillStyle = ink.dot;
  const q = Math.max(.035, 2 / s);
  for (const p of ps) if (open(p.x, p.y)) cx.fillRect(p.x - q / 2, p.y - q / 2, q, q);
  if (over >= 0) {
    cx.strokeStyle = ink.dot; cx.lineWidth = Math.max(.02, 2 / s);
    cx.beginPath(); cx.arc(over % W + .5, (over / W | 0) + .5, .3, 0, 7); cx.stroke();
  }
  cx.fillStyle = ink.bot; cx.beginPath(); cx.arc(bot.x, bot.y, .17, 0, 7); cx.fill();
  cx.strokeStyle = ink.nose; cx.lineWidth = .05;
  cx.beginPath(); cx.moveTo(bot.x, bot.y); cx.lineTo(bot.x + Math.cos(bot.a) * .16, bot.y + Math.sin(bot.a) * .16); cx.stroke();
}
function finish() {
  running = false; $('again').textContent = 'Lose it again';
  const near = ps.filter(p => Math.hypot(p.x - bot.x, p.y - bot.y) < .5);
  if (near.length < N * .6) { $('status').textContent = 'Fooled by a lookalike corridor this time.'; return; }
  const m = k => near.reduce((t, p) => t + p[k], 0) / near.length;
  const cm = Math.max(1, Math.round(Math.hypot(m('x') - bot.x, m('y') - bot.y) * CELL));
  $('status').textContent = `Found itself, to within ${cm}\u00a0cm.`;
}
function run(cell) {
  cancelAnimationFrame(frame); reset(cell);
  running = true; $('again').textContent = 'Stop';
  $('status').textContent = 'A lost rover working out where it is.';
  if (still) { while (step()); draw(); finish(); return; }
  clock = performance.now();
  (function tick(t = clock) {
    let go = true;
    for (let i = 0; go && clock <= t && i < 4; i++) { go = step(); clock += 16.7; }
    if (clock < t) clock = t;
    draw();
    if (go) frame = requestAnimationFrame(tick); else finish();
  })();
}
function stop() {
  cancelAnimationFrame(frame); running = false;
  $('again').textContent = 'Lose it again';
  $('status').textContent = 'Stopped before it was sure.';
}
$('again').onclick = () => running ? stop() : run();
/* Pick up the rover and drop it in any open cell. */
const cellAt = e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  return open(x, y) ? (x | 0) + (y | 0) * W : -1;
};
cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const c = cellAt(e); if (c === over) return;
  over = c; cv.classList.toggle('can', c >= 0); if (!running) draw();
});
cv.addEventListener('pointerleave', () => { over = -1; if (!running) draw(); });
cv.addEventListener('click', e => { const c = cellAt(e); if (c >= 0) run(c); });
run();
const mazeSize = new ResizeObserver(draw); mazeSize.observe(cv);
