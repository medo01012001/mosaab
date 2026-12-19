{
const $ = s => document.querySelector(s), cv = $('#cv'), c = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, f) => a + (b - a) * f, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, f) => `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], f)))})`;

// كل مشهد: السما فوق، وسط، لتحت، جبال، تلال، أرض، ضو الأرض، علو الشمس، الغبرة، حجم العود، النجوم
const SKY = [
  ['#7a1230', '#d8403a', '#ffb15e', '#a03a4c', '#7c2438', '#c5672f', '#e8924a', .50, 'sand', 1, 0],
  ['#0b5f7d', '#2b9bb0', '#bfe6d4', '#5a93a3', '#3b7a6c', '#cf8a45', '#ecb469', .16, 'sand', 1, 0],
  ['#0d5670', '#3f9fa8', '#ffe0a6', '#6f95a0', '#4c7d62', '#cb7f3b', '#eeb064', .24, 'sand', .37, 0],
  ['#6a2350', '#c9526a', '#ffc48c', '#8c4a6c', '#68345a', '#b8623a', '#dd8a50', .42, 'law', 1, 0],
  ['#3c1650', '#93346f', '#ff9470', '#6d2f68', '#4c1f50', '#8f4238', '#b85f48', .58, 'code', 1, .4],
  ['#1b0c33', '#4a1c55', '#b03a5c', '#3b1a4c', '#2a123a', '#6b2f36', '#8f4540', .9, 'sand', .62, 1],
];
const GLYPH = { code: ['{ }', '< >', ';', '=>', '( )', '//', '[ ]', '0', '1'], law: ['§', 'مادة', 'حق', 'عدل', 'فصل'] };
const DUSTS = ['code', 'تراب', 'ورد'];
const secs = [...document.querySelectorAll('section')], strip = $('#strip');
let W, H, CH, dist = 0, phase = 0, vel = 0, lastY = scrollY, last = 0, now = 0;
let coat = 'كميت', speed = 1, dustKind = 'code', jumpV = 0, jumpY = 0, sorba = 0, aim = 0, flash = 0, shotAt = -1;
let parts = [], name = [];
// نفخة رطبة ديال الدخان، كترسم مرة وحدة
const puff = col => { const o = document.createElement('canvas'), x = o.getContext('2d'); o.width = o.height = 96; const g = x.createRadialGradient(48, 48, 4, 48, 48, 48); g.addColorStop(0, `rgba(${col},.95)`); g.addColorStop(.5, `rgba(${col},.5)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 96, 96); return o; };
const SMOKE = puff('245,230,224'), SAND = puff('240,186,118');

// ---------- التصاور
// الدخلة: الساحة خاوية، من بعد كيدخل الفارس، من بعد الكتبة
let intro = still ? 99 : 0, ready = !FACE;
setTimeout(() => ready = true, 4000);
const RIDE = 1.5, TITLE = 3.5, SUB = 4.3;
let face = null;
if (FACE) { const im = new Image(); im.onload = () => { face = im; ready = true; }; im.onerror = () => ready = true; im.src = FACE; }
const shoe = i => `<svg viewBox="0 0 200 250" role="img" aria-label="بلاصة تصويرة"><rect width="200" height="250" fill="#f4d9a8"/><circle cx="150" cy="60" r="26" fill="#e8603c"/><path d="M0 160l50-60 34 36 40-52 76 80v90H0z" fill="#d08a4f"/><path d="M0 200q100-40 200 0v50H0z" fill="#a9542f"/><path d="M70 92C44 150 62 190 100 190s56-40 30-98" fill="none" stroke="#7a1230" stroke-width="20"/><path d="M70 92C44 150 62 190 100 190s56-40 30-98" fill="none" stroke="#f2b632" stroke-width="5" stroke-dasharray="1 24" stroke-dashoffset="-12" stroke-linecap="round"/><text x="100" y="236" text-anchor="middle" font-size="17" font-weight="600" fill="#fff6e6" font-family="Readex Pro">التصويرة ${i + 1}</text></svg>`;
PHOTOS.forEach((p, i) => {
  const f = document.createElement('figure');
  f.innerHTML = `<div class="flag">${p.src ? '<button><img></button>' : shoe(i)}<figcaption></figcaption><span class="fr"></span></div>`;
  f.querySelector('figcaption').textContent = p.cap;
  if (p.src) {
    const im = f.querySelector('img'); im.src = p.src; im.alt = p.cap; im.style.objectPosition = p.pos || 'center';
    f.querySelector('button').onclick = () => { const b = $('#big img'); b.src = p.src; b.alt = p.cap; $('#big').showModal(); };
  }
  strip.append(f);
});
$('#big').onclick = e => e.currentTarget.close();

// ---------- الصوت: شاعل من اللول. المتصفح كيمنعو حتى يورك الزائر أول مرة، وديك الساعة كينطلق بوحدو
let ac, master, snd = true;
const files = {}, clips = {}, playing = new Set();
for (const n of ['sorba']) files[n] = fetch(`sounds/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
const live = () => ac && ac.state === 'running';
function label() {
  const on = snd && live();
  $('#snd').textContent = on ? 'طفي الصوت' : snd ? 'ورك باش يخدم الصوت' : 'شعل الصوت';
  $('#snd').setAttribute('aria-pressed', !!on);
}
function wake() {
  if (!ac) {
    ac = new (window.AudioContext || webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination);
    ac.onstatechange = label;
    for (const n in files) files[n].then(d => d && ac.decodeAudioData(d)).then(d => clips[n] = d).catch(() => {});
  }
  if (!live()) ac.resume().then(label).catch(() => {});
}
function noise(dur, freq, vol, type = 'lowpass', at = 0) {
  if (!live()) return;
  const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start(ac.currentTime + at);
}
function play(n, vol = 1) {
  if (!live() || !clips[n]) return null;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = clips[n]; g.gain.value = vol;
  s.connect(g).connect(master); s.start(); playing.add(s); s.onended = () => playing.delete(s); return ac.currentTime;
}
const volume = () => { if (master) master.gain.value = snd ? 1 : 0; };
function setSound(on) { snd = on; wake(); volume(); label(); }
$('#snd').onclick = () => setSound(!(snd && live()));
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(ev, e => { if (snd && !live() && !e.target.closest?.('#snd')) wake(); }, { passive: true });
wake(); label();

// ---------- اللعب بالكود
const names = Object.keys(COATS);
const put$ = (b, text) => { b.querySelector('b').textContent = text; $('pre').classList.add('tried'); };
const swatch = () => { $('#coat s').style.background = COATS[coat].base; }; swatch();
$('#coat').onclick = e => { coat = names[(names.indexOf(coat) + 1) % names.length]; put$(e.currentTarget, `"${coat}"`); swatch(); };
$('#speed').onclick = e => { speed = speed % 3 + 1; put$(e.currentTarget, speed); };
$('#dust').onclick = e => { dustKind = DUSTS[(DUSTS.indexOf(dustKind) + 1) % 3]; put$(e.currentTarget, `"${dustKind}"`); };
const jump = () => { if (jumpY === 0 && !still) jumpV = 620; };
$('#jump').onclick = jump;

// ---------- البارود
$('#shot').onclick = () => {
  if (shotAt >= 0) return;
  playing.forEach(s => s.stop()); t0 = null; held = 0; name = [];
  shotAt = 0; $('#fire').classList.add('on');
};
function nameTargets() { // كنحولو السمية لنقط
  const o = document.createElement('canvas'), x = o.getContext('2d', { willReadFrequently: true });
  const w = Math.min(W * .86, 900), h = Math.min(H * .42, w * .6); o.width = w; o.height = h;
  let fs = h * .8; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  x.font = `${fs}px Lalezar`; const mw = x.measureText('مصعب').width; if (mw > w * .94) x.font = `${fs *= w * .94 / mw}px Lalezar`;
  x.fillText('مصعب', w / 2, h / 2);
  const d = x.getImageData(0, 0, o.width, o.height).data, pts = [], st = Math.max(3.5, w / 170);
  for (let j = 0; j < o.height; j += st) for (let i = 0; i < o.width; i += st) if (d[((j | 0) * o.width + (i | 0)) * 4 + 3] > 120) pts.push([(W - w) / 2 + i, H * .08 + j]);
  return { pts, st };
}
// تسجيل حقيقي ديال سربة: AIM = ملي كيهزو المكاحل، FIRE = الطلقة فالتسجيل (بالثواني)
const START = .2, AIM = START + 5, FIRE = START + 8.96;
let t0 = null, held = 0; // t0: وقت بداية التسجيل، باش الصورة تبقى مع الصوت
// السرعة ديال السربة مع التسجيل: -1 = جرية مهدنة مع العيطة، 1 = الكسيرة ديال الطلقة
let rush = 0;
const pace = s => s < 0 || s > FIRE + 1.2 ? 0 : s < AIM ? -1 : mix(-1, 1, clamp((s - AIM) / (FIRE - AIM - .7)) ** 1.3);
function stopShot() { shotAt = -1; t0 = null; held = 0; name = []; $('#fire').classList.remove('on'); }
let muzzles = [];
function fire() {
  flash = 1;
  muzzles.forEach(m => { for (let i = 0; i < 16; i++) parts.push({ k: 'smoke', x: m[0], y: m[1], vx: rnd(-60, 160), vy: rnd(-200, -10), r: rnd(8, 26), g: rnd(16, 42), l: rnd(1.6, 3.4), a: 0 }); });
  const { pts, st } = nameTargets(), cols = ['#ffd45e', '#ffe9a8', '#ffc247', '#ffdc7a'];
  name = pts.map(p => { const m = muzzles[Math.random() * muzzles.length | 0] || [W / 2, H * .6]; return { x: m[0], y: m[1], sx: m[0], sy: m[1], tx: p[0], ty: p[1], d: rnd(0, .5), vx: rnd(-40, 40), vy: rnd(-60, 10), r: st * rnd(.36, .56), c: cols[Math.random() * 4 | 0] }; });
}

// ---------- المشهد
let VH = innerHeight; // علو ثابت: ما كيتبدلش ملي كيتخبى شريط المتصفح فالتيليفون
function resize() {
  const r = cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2);
  const vh = $('#hero .in').offsetHeight;
  // H = العلو اللي كيبان بصح ملي كيكونو الشرائط ديال المتصفح محلولين، باش ما يتقطعوش رجلين الخيل.
  // CH = الكانڤاس كامل: كيزيد غير الأرض لتحت ملي كيتخبى الشريط
  H = Math.min(vh, innerHeight, r.width === W && vh === VH ? H : Infinity); VH = vh;
  if (r.width === W && r.height === CH && cv.width === Math.floor(W * q)) return; // بلا ما نمسحو الرسم على والو
  W = r.width; CH = r.height; cv.width = W * q; cv.height = CH * q; c.setTransform(q, 0, 0, q, 0, 0);
}
addEventListener('resize', () => { resize(); if (still) draw(0); });
function scene() {
  const y = scrollY + VH * .5;
  let i = secs.findIndex(s => y < s.offsetTop + s.offsetHeight); if (i < 0) i = secs.length - 1;
  const end = secs[i].offsetTop + secs[i].offsetHeight, z = VH * .6;
  const f = i < secs.length - 1 ? clamp(1 - (end - y) / z) : 0;
  const a = SKY[i], b = SKY[Math.min(i + 1, secs.length - 1)];
  return { i, f, s: a.map((v, j) => typeof v === 'number' ? mix(v, b[j], f) : v[0] === '#' ? blend(v, b[j], f) : f > .5 ? b[j] : v) };
}
const hill = (x, a, b) => Math.sin(x * a) * .5 + Math.sin(x * a * 2.3 + 1) * .3 + Math.sin(x * b) * .2;
function ridge(base, amp, par, a, b, col, snow) {
  const off = dist * par;
  const Y = x => base - amp * (.55 + .45 * hill(x - off, a, b)) - (snow ? Math.abs(((x - off) * a * .9 % 2 + 2) % 2 - 1) * amp * .7 : 0);
  c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, Y(x)); c.lineTo(W, H); c.fill();
  if (snow) { // ثلج الأطلس
    c.save(); c.clip(); c.fillStyle = 'rgba(255,246,232,.75)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0);
    for (let x = W + 8; x >= -8; x -= 8) c.lineTo(x, base - amp * 1.08 + Math.sin((x - off) * .09) * 5 + Math.sin((x - off) * .23) * 3); c.fill(); c.restore();
  }
}
function tent(x, y, s, dark) { // الخزانة
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = dark ? '#cdb7b8' : '#fff6e6'; c.beginPath(); c.moveTo(-70, 0); c.lineTo(-62, -34); c.quadraticCurveTo(-20, -52, 0, -84); c.quadraticCurveTo(20, -52, 62, -34); c.lineTo(70, 0); c.fill();
  c.fillStyle = dark ? '#a88f95' : '#ead6bd'; c.beginPath(); c.moveTo(0, -84); c.quadraticCurveTo(20, -52, 62, -34); c.lineTo(70, 0); c.lineTo(22, 0); c.fill();
  c.fillStyle = '#25141c'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 24, -28); c.lineTo(i * 24 + 6, -19); c.lineTo(i * 24, -10); c.lineTo(i * 24 - 6, -19); c.fill(); }
  c.fillStyle = '#3a1620'; c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-9, -24, 0, -28); c.quadraticCurveTo(9, -24, 9, 0); c.fill();
  c.strokeStyle = '#7a4a30'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -84); c.lineTo(0, -106); c.stroke();
  c.fillStyle = '#c2132f'; c.beginPath(); c.moveTo(0, -106); c.lineTo(24, -100 + Math.sin(now * 5 + x * .01) * 2); c.lineTo(0, -92); c.fill();
  c.restore();
}
const stars = Array.from({ length: 70 }, () => [Math.random(), Math.random() * .5, rnd(.6, 1.7), rnd(0, 6)]);
const SORBA = [['أشهب', '#0c6b4f'], ['أدهم', '#c2132f'], ['أشقر', '#d98a1c'], ['أدهم', '#1d5f8a']];

function draw(dt) {
  const { i, f, s } = scene(), [top, midc, low, far, near, gr, grl, sun, dust, zoom, night] = s;
  const wide = W > 820, gy = H * (wide ? .86 : .9);
  const hz = gy - H * .13 * (1 - (1 - sorba) ** 2); // الأفق: كيطلع فالختام باش السربة كاملة تجري فوق الأرض
  // السما
  let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, top); g.addColorStop(.55, midc); g.addColorStop(.92, low);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (night > .02) { c.fillStyle = '#fff'; stars.forEach(p => { c.globalAlpha = night * (.5 + .4 * Math.sin(now * 2 + p[3])); c.beginPath(); c.arc(p[0] * W, p[1] * H, p[2], 0, 7); c.fill(); }); c.globalAlpha = 1; }
  const sx = W * (wide ? .3 : .34), sy = hz * mix(.12, 1.05, wide ? sun : Math.max(sun, H < 620 ? .64 : H < 740 ? .58 : .42)), sr = Math.min(W, H) * (wide ? .15 : .17);
  c.fillStyle = 'rgba(255,226,160,.16)'; c.beginPath(); c.arc(sx, sy, sr * 1.5, 0, 7); c.fill();
  c.fillStyle = '#ffdf9a'; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
  ridge(hz - H * .05, H * .13, .05, .006, .013, far, true);
  ridge(hz - H * .01, H * .07, .14, .004, .011, near);
  // الخزاين
  const gap = Math.max(420, W * .5), ts = Math.min(1.15, H / 780), td = dist * .32;
  for (let k = Math.floor(-td / gap) - 1; k * gap + td < W + 160; k++) { const x = k * gap + td; if (x > -160) { tent(x, hz - H * .012, ts, night > .5); tent(x + 128 * ts, hz - H * .012, ts * .66, night > .5); } }
  // الأرض
  g = c.createLinearGradient(0, hz - H * .02, 0, H); g.addColorStop(0, grl); g.addColorStop(1, gr);
  c.fillStyle = g; c.fillRect(0, hz - H * .02, W, H);
  c.strokeStyle = 'rgba(70,20,10,.2)'; c.lineCap = 'round';
  for (let k = 0; k < 26; k++) { const d = (k % 6 + 1) / 6, x = mod(k * 397 + dist * mix(.7, 1.5, d), W + 240) - 120; c.lineWidth = 1 + d * 3; c.beginPath(); c.moveTo(x, hz + d * (H - hz)); c.lineTo(x + 40 + d * 70, hz + d * (H - hz)); c.stroke(); }

  // العود
  const sc = (wide ? Math.min(H * .60 / 265, W * .40 / 250) : Math.min(H * (H < 620 ? .33 : .37) / 265, W * .74 / 250)) * zoom * mix(1, wide ? 1 : .68, sorba);
  const away = (1 - clamp((intro - RIDE) / 2.3)) ** 3 * (W + 260 * sc);
  // السربة صف واحد مقاد، ومصعب (اللي كيحكمها) فالطرف ديال اليسر
  const e = 1 - (1 - sorba) ** 3, sp = Math.min(W * (wide ? .18 : .172), 215 * sc);
  const bx = away + mix(W * (wide ? mix(.29, .5, clamp((1 - zoom) / .38)) : .5), W * .5 - sp * 2, e);
  if (i === 5 || (i === 4 && f > 0)) sorba = Math.min(1, sorba + dt * .9); else sorba = Math.max(0, sorba - dt * 1.6);
  const want = shotAt >= AIM && shotAt < FIRE + 1.3 ? 1 : 0; aim += (want - aim) * Math.min(1, dt * 7);
  muzzles = [];
  const put = (x, y, o, k = 1) => {
    const z = sc * k;
    c.fillStyle = 'rgba(50,12,10,.28)'; c.beginPath(); c.ellipse(x, y + 4, 105 * z * (1 - Math.min(.5, (o.jy || 0) / 400)), 9 * z, 0, 0, 7); c.fill();
    c.save(); c.translate(x, y - GROUND * z - (o.jy || 0)); c.scale(-z, z); const m = drawRider(c, { time: now, aim, ...o }).muzzle; c.restore();
    muzzles.push([x - m[0] * z, y - GROUND * z + m[1] * z]);
  };
  const hy = gy + H * .035;
  put(bx, hy, { t: jumpY > 0 ? .9 : phase, coat, face, jy: jumpY, pitch: jumpY > 0 ? clamp(jumpV / 2200, -.22, .22) : 0 });
  if (sorba > 0) SORBA.forEach(([ct, col], n) => put(mix(W + 260 + n * 90, bx + (n + 1) * sp, e), hy, { t: phase + (n + 1) * .04, coat: ct, saddle: col }));

  // الغبرة: رمل، ولا كود، ولا قانون
  if (dt && jumpY === 0 && Math.random() < dt * (16 + vel * .02 + Math.max(0, rush) * 70)) {
    const kind = i === 4 || (i === 3 && f > .5) ? (dustKind === 'code' ? 'code' : dustKind === 'ورد' ? 'rose' : 'sand') : dust;
    const n = kind === 'sand' ? 2 : 1;
    for (let q = 0; q < n; q++) parts.push({ k: kind === 'sand' ? 'sand' : 'glyph', rose: kind === 'rose', ch: GLYPH[kind]?.[Math.random() * GLYPH[kind].length | 0], x: bx + rnd(10, 95) * sc + (sorba > .9 ? Math.floor(rnd(0, 5)) * sp : 0), y: hy - 4, vx: rnd(90, 240) + vel * .25 + Math.max(0, rush) * 420, vy: rnd(-130, -25) * (kind === 'sand' ? .55 : 1.5), r: kind === 'sand' ? rnd(4, 11) * sc : rnd(17, 27) * Math.min(1.2, sc), g: 16, l: rnd(.7, 1.5), a: 0, w: rnd(-.6, .6) });
  }
  c.textAlign = 'center';
  parts = parts.filter(p => (p.a += dt) < p.l);
  for (const p of parts) {
    const q = p.a / p.l; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.k === 'glyph') {
      p.vy += 130 * dt; c.save(); c.globalAlpha = Math.min(1, (1 - q) * 2); c.translate(p.x, p.y); c.rotate(p.w * q);
      if (p.rose) { c.fillStyle = '#ff5f7c'; c.beginPath(); c.ellipse(0, 0, p.r * .42, p.r * .25, p.w * 3, 0, 7); c.fill(); }
      else { c.fillStyle = '#ffe3a1'; c.font = `600 ${p.r}px "JetBrains Mono","Readex Pro",monospace`; c.fillText(p.ch, 0, 0); }
      c.restore();
    } else {
      p.r += p.g * dt; p.vx *= 1 - dt * .9; p.vy *= 1 - dt * .9;
      const R = p.r * 1.5; c.globalAlpha = (1 - q) * (p.k === 'smoke' ? .4 : .6); c.drawImage(p.k === 'smoke' ? SMOKE : SAND, p.x - R, p.y - R, R * 2, R * 2);
    }
  }
  c.globalAlpha = 1;

  // السمية بالبارود
  if (shotAt >= 0) {
    const before = shotAt; shotAt += dt || 5;
    if (t0 === null && shotAt >= START) {
      const sound = play('sorba');
      if (sound !== null) t0 = sound; else if (snd && (held += dt || 5) < 2) shotAt = START; else t0 = -1;
    } else if (t0 !== null && t0 >= 0 && live()) shotAt = Math.max(before, START + ac.currentTime - t0);
    if (before < FIRE && shotAt >= FIRE) fire();
    const a = shotAt - FIRE;
    for (const p of name) {
      const e = clamp((a - p.d) / .9), q = 1 - (1 - e) ** 3, fall = Math.max(0, a - 5.2 - p.d);
      p.x = mix(p.sx, p.tx, q) + p.vx * fall; p.y = mix(p.sy, p.ty, q) - Math.sin(e * Math.PI) * 60 + p.vy * fall + 190 * fall * fall;
      c.globalAlpha = clamp(1 - fall / 1.3) * (.82 + .18 * Math.sin(now * 9 + p.d * 40)); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (a > 7) { stopShot(); $('#shot').textContent = 'عاود الطلقة'; }
    else if (i < 5) { stopShot(); playing.forEach(s => s.stop()); } // خرج من المشهد
  }
  if (flash > 0) { c.fillStyle = `rgba(255,238,200,${flash * .75})`; c.fillRect(0, 0, W, CH); flash = Math.max(0, flash - dt * 2.4); if (!dt) flash = 0; }
}

function pics() {
  const s = $('#pics'), p = clamp((scrollY - s.offsetTop) / (s.offsetHeight - VH));
  strip.style.transform = `translateX(${p * Math.max(0, strip.offsetWidth - document.documentElement.clientWidth)}px)`;
}
// ---------- المصعد: مقبض كيتشد ويتهبط، والصفحة كتبعو بنعومة
const bar = $('#lift'), knob = $('#knob');
let goal = null, pos = 0, grab = null, knobY = -1;
const maxY = () => document.documentElement.scrollHeight - innerHeight;
const run = () => bar.clientHeight - knob.offsetHeight;
// الطوابق: البلاصة فين كل مشهد كيكون واقف وباين كامل
const floors = () => secs.map(s => [s.offsetTop, Math.min(maxY(), s.offsetTop + s.offsetHeight - VH)]);
function settle(y) {
  let best = y, d = Infinity;
  for (const [a, b] of floors()) { const t = clamp(y, a, b); if (Math.abs(t - y) < d) { d = Math.abs(t - y); best = t; } }
  return best;
}
function glide(y) {
  if (goal === null) pos = scrollY;
  goal = clamp(y, 0, maxY());
  if (still) { scrollTo(0, goal); goal = null; }
}
function place() {
  const y = grab ? grab.y : clamp(scrollY / maxY()) * run();
  if (Math.abs(y - knobY) < .2) return;
  knobY = y; knob.style.transform = `translateY(${y}px)`; bar.style.setProperty('--p', y / run());
  if (y / run() > .9) bar.classList.add('used'); // وصل للخر، ما بقاش محتاج التعليمة
  knob.setAttribute('aria-valuenow', Math.round(y / run() * 100));
}
function elevate(dt) {
  if (goal !== null) {
    pos += (goal - pos) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(goal - pos) < .6) pos = goal;
    scrollTo(0, pos);
    if (pos === goal && !grab) goal = null;
  }
  place();
}
knob.addEventListener('pointerdown', e => {
  e.preventDefault(); knob.setPointerCapture(e.pointerId); knob.focus({ preventScroll: true });
  grab = { id: e.pointerId, off: e.clientY - Math.max(0, knobY), y: Math.max(0, knobY) };
  bar.classList.add('held', 'used');
});
knob.addEventListener('pointermove', e => {
  if (grab?.id !== e.pointerId) return;
  grab.y = clamp(e.clientY - grab.off, 0, run()); glide(grab.y / run() * maxY()); place();
});
const drop = e => {
  if (grab?.id !== e.pointerId) return;
  grab = null; bar.classList.remove('held');
  if (goal !== null) glide(settle(goal));
};
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) knob.addEventListener(n, drop);
knob.addEventListener('keydown', e => { // بالكلافيي: طابق بطابق
  const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d) return;
  e.preventDefault(); const f = floors().map(x => x[0]), y = goal ?? scrollY;
  glide(d > 0 ? f.find(t => t > y + 5) ?? maxY() : f.findLast(t => t < y - 5) ?? 0);
});
// اللي رجع للسكرول العادي كنخليوه براحتو
for (const n of ['wheel', 'touchmove']) addEventListener(n, () => { if (!grab) goal = null; }, { passive: true });
if (still) { addEventListener('scroll', place, { passive: true }); place(); }

function frame(ms) {
  const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; now += dt;
  if (intro < 6) {
    if (ready) intro += dt;
    if (scrollY > innerHeight * .25) intro = 99; // اللي هبط دغيا ما يتسناش
    const L = document.documentElement.classList;
    if (intro > TITLE) L.remove('t1'); if (intro > SUB) L.remove('t2');
  }
  elevate(dt);
  const dy = Math.abs(scrollY - lastY); lastY = scrollY;
  vel += (Math.min(1600, dy / dt) - vel) * Math.min(1, dt * 2.5);
  const v = (330 + vel * .35) * (scene().i === 4 ? mix(1, speed, .5) : 1);
  const to = pace(shotAt); rush += (to - rush) * Math.min(1, dt * (to === 0 ? 1.3 : 4)); // من بعد الطلقة كيهدنو بشوية
  const up = Math.max(0, rush), calm = 1 + Math.min(0, rush) * .35;
  dist += (v * calm + 1500 * up) * dt; const old = phase; phase += dt * ((1.55 + (v - 330) / 800) * calm + 1.1 * up);
  if (jumpV || jumpY > 0) { jumpY += jumpV * dt; jumpV -= 1500 * dt; if (jumpY <= 0) { jumpY = jumpV = 0; if (snd) noise(.2, 260, .5); } }
  else if (snd && shotAt < 0) for (const o of [0, .1, .38, .5]) if (Math.floor(old - o) !== Math.floor(phase - o)) noise(.09, rnd(300, 520), .28);
  pics(); draw(dt); requestAnimationFrame(frame);
}
resize();
if (still) { // بلا حركة: كنرسمو غير مع السكرول
  const one = () => { pics(); sorba = scene().i === 5 ? 1 : 0; aim = 0; phase = .3; draw(0); };
  addEventListener('scroll', one, { passive: true }); one(); document.fonts?.ready.then(one);
  $('#shot').addEventListener('click', () => { shotAt = -1; $('#fire').classList.remove('on'); const n = nameTargets(); one(); c.fillStyle = '#ffd45e'; n.pts.forEach(p => { c.beginPath(); c.arc(p[0], p[1], n.st * .45, 0, 7); c.fill(); }); });
} else requestAnimationFrame(frame);
}
