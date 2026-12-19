// العود والفارس: مرسومين بالكود، كيشوفو لليمن (main.js كيقلبهم لليسر)
const COATS = {
  'أشقر': { base: '#9a4522', shade: '#6d2b14', light: '#c46a38', mane: '#2b120b', far: '#54200f' },
  'أشهب': { base: '#d9d4cd', shade: '#a59d98', light: '#f5f2ec', mane: '#77706e', far: '#857d7a' },
  'أدهم': { base: '#332c33', shade: '#1b171c', light: '#5d525c', mane: '#0f0c10', far: '#151217' },
  'كميت': { base: '#6b3220', shade: '#451c11', light: '#94502f', mane: '#140a08', far: '#351409' },
};
const GROUND = 128;
// زوايا الرجلين فالجرية (0 = لتحت، + = للقدام)
const FORE = [[32, 28], [8, 4], [-20, -26], [-36, -62], [-18, -115], [25, -95], [55, -10], [48, 38]];
const HIND = [[50, -8, 26], [32, -24, 8], [12, -38, -12], [-4, -46, -34], [6, -58, -68], [32, -60, -54], [54, -42, -10], [58, -16, 24]];
const OFFS = { hl: 0, hr: .1, fl: .38, fr: .5 };
const mod = (a, n) => ((a % n) + n) % n;

function key(K, t) {
  t = mod(t, 1) * 8;
  const i = Math.floor(t), f = t - i, a = K[(i + 7) % 8], b = K[i % 8], c = K[(i + 1) % 8], d = K[(i + 2) % 8];
  return b.map((_, j) => b[j] + .5 * f * (c[j] - a[j] + f * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + f * (3 * (b[j] - c[j]) + d[j] - a[j]))));
}
function chain(x, y, angs, lens) {
  const pts = [[x, y]];
  angs.forEach((a, i) => { a *= Math.PI / 180; x += Math.sin(a) * lens[i]; y += Math.cos(a) * lens[i]; pts.push([x, y]); });
  return pts;
}
function foreLeg(t, dx = 0) {
  const [a, c] = key(FORE, t);
  return chain(52 + dx, 10, [a, c, c + 22], [50, 38, 15]);
}
function hindLeg(t, dx = 0) {
  const [a, b, c] = key(HIND, t);
  return chain(-47 + dx, -8, [a, b, c, c + 24], [37, 43, 39, 14]);
}
// العلو ديال الجسم باش الحافر يقيس الأرض
const LIFT = (() => {
  const n = 48, raw = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const m = Math.max(...[hindLeg(t), hindLeg(t - OFFS.hr), foreLeg(t - OFFS.fl), foreLeg(t - OFFS.fr)].map(p => p[p.length - 1][1]));
    raw.push(Math.max(-14, Math.min(26, GROUND - m)));
  }
  return raw.map((_, i) => { let s = 0; for (let k = -5; k <= 5; k++) s += raw[mod(i + k, n)]; return s / 11; });
})();
function lift(t) { const x = mod(t, 1) * 48, i = Math.floor(x), f = x - i; return LIFT[i % 48] * (1 - f) + LIFT[(i + 1) % 48] * f; }

function limb(c, p, q, w1, w2) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  c.beginPath();
  c.arc(p[0], p[1], w1 / 2, a + Math.PI / 2, a - Math.PI / 2);
  c.arc(q[0], q[1], w2 / 2, a - Math.PI / 2, a + Math.PI / 2);
  c.closePath(); c.fill();
}
function drawLeg(c, p, hind, col, sock) {
  c.fillStyle = col;
  const w = hind ? [33, 19, 11, 8.5, 10] : [27, 13, 9, 10];
  for (let i = 0; i < p.length - 2; i++) limb(c, p[i], p[i + 1], w[i], w[i + 1]);
  const a = p[p.length - 2], b = p[p.length - 1];
  if (sock) { c.fillStyle = sock; const u = p[p.length - 3], m = [a[0] + (u[0] - a[0]) * .4, a[1] + (u[1] - a[1]) * .4]; limb(c, m, a, 9.5, 10); }
  limb(c, a, b, 9, 10);
  // الحافر
  const g = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.save(); c.translate(b[0], b[1]); c.rotate(g - Math.PI / 2);
  c.fillStyle = '#1c1311'; c.beginPath(); c.moveTo(-5, -4); c.lineTo(5, -4); c.lineTo(8, 5); c.lineTo(-6, 5); c.closePath(); c.fill();
  c.restore();
}

// o: {t, time, coat, face, faceBox, aim 0..1, robe, saddle, jump}
function drawRider(c, o) {
  const k = COATS[o.coat] || COATS['أشقر'], t = o.t, T = o.time;
  const pitch = Math.sin((t + .12) * Math.PI * 2) * .055 - (o.pitch || 0);
  const nod = Math.sin((t + .3) * Math.PI * 2) * .09;
  const N = (x, y) => { // العنق والراس كيتحركو
    const w = Math.max(0, Math.min(1, (x - 48) / 40)) * Math.max(0, Math.min(1, (-y - 8) / 45)), a = nod * w, dx = x - 55, dy = y + 18;
    return [55 + dx * Math.cos(a) - dy * Math.sin(a), -18 + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const C = (...v) => { const r = []; for (let i = 0; i < v.length; i += 2) r.push(...N(v[i], v[i + 1])); c.bezierCurveTo(...r); };
  const M = (x, y) => c.moveTo(...N(x, y)), L = (x, y) => c.lineTo(...N(x, y));
  const wave = (i, s = 1) => Math.sin(T * 9 * s - i * 1.1);

  c.save();
  c.translate(0, lift(t)); c.rotate(pitch);
  c.lineCap = c.lineJoin = 'round';

  drawLeg(c, hindLeg(t - OFFS.hr, 8), true, k.far);
  drawLeg(c, foreLeg(t - OFFS.fr, 8), false, k.far);

  // الزنطيط
  c.fillStyle = k.mane; c.beginPath(); c.moveTo(-60, -32);
  c.bezierCurveTo(-80, -42, -106, -30 + wave(1) * 5, -150, -20 + wave(2) * 9);
  c.bezierCurveTo(-140, -16 + wave(2) * 9, -132, -14 + wave(2) * 8, -124, -12 + wave(2) * 7); c.bezierCurveTo(-134, -6 + wave(3) * 8, -144, 0 + wave(3) * 8, -158, 2 + wave(3) * 9); c.bezierCurveTo(-142, 6 + wave(3) * 8, -130, 6 + wave(3) * 7, -118, 4 + wave(2) * 6); c.bezierCurveTo(-124, 10 + wave(3) * 7, -130, 15 + wave(3) * 7, -140, 20 + wave(3) * 8);
  c.bezierCurveTo(-120, 8, -92, -4 + wave(1) * 4, -67, -18); c.closePath(); c.fill();

  // الجسم
  const body = () => {
    c.beginPath(); M(-68, -8);
    C(-74, -22, -64, -35, -44, -37); C(-20, -35, 4, -29, 24, -34); C(38, -38, 48, -46, 58, -60);
    C(68, -78, 80, -97, 97, -101); C(108, -99, 119, -82, 130, -66); C(138, -56, 138, -47, 130, -44);
    C(123, -41, 118, -45, 113, -51); C(106, -58, 100, -58, 96, -56); C(92, -44, 90, -22, 80, 0);
    C(73, 22, 58, 31, 42, 31); C(14, 35, -12, 28, -34, 15); C(-52, 16, -65, 6, -68, -8); c.closePath();
  };
  const g = c.createLinearGradient(0, -60, 0, 36);
  g.addColorStop(0, k.light); g.addColorStop(.45, k.base); g.addColorStop(1, k.shade);
  c.fillStyle = g; body(); c.fill();
  c.save(); body(); c.clip();
  c.fillStyle = k.shade; c.globalAlpha = .45;
  c.beginPath(); c.ellipse(-4, 40, 70, 18, 0, 0, 7); c.fill();
  c.beginPath(); M(96, -56); C(86, -62, 84, -74, 90, -84); C(84, -60, 72, -30, 60, 4); L(100, 0); c.closePath(); c.fill();
  c.globalAlpha = 1; c.restore();

  // الرجلين القراب
  drawLeg(c, hindLeg(t), true, g, '#efe7dc');
  drawLeg(c, foreLeg(t - OFFS.fl), false, g, '#efe7dc');
  c.fillStyle = g; c.beginPath(); c.ellipse(-48, -12, 18, 21, .25, 0, 7); c.fill();
  c.strokeStyle = k.shade; c.globalAlpha = .35; c.lineWidth = 2;
  c.beginPath(); c.arc(50, 2, 25, -.1, 1.2); c.stroke(); // الكتف
  c.beginPath(); c.moveTo(-31, -14); c.quadraticCurveTo(-25, 2, -29, 15); c.stroke(); c.globalAlpha = 1; // الفخد

  // الوذنين، العين، المنخر
  c.fillStyle = k.base;
  c.beginPath(); M(92, -98); C(90, -110, 94, -116, 99, -119); C(104, -112, 103, -104, 100, -98); c.closePath(); c.fill();
  let e = N(109, -78); c.fillStyle = '#120a08'; c.beginPath(); c.ellipse(e[0], e[1], 3, 3.6, .6, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(e[0] + .9, e[1] - 1.3, 1, 0, 7); c.fill();
  e = N(131, -54); c.fillStyle = '#1c0e0a'; c.beginPath(); c.ellipse(e[0], e[1], 2.2, 3.2, .7, 0, 7); c.fill();

  // العرف
  c.fillStyle = k.mane; c.beginPath(); M(101, -101);
  for (let i = 0; i < 6; i++) {
    const x = 92 - i * 9, y = -100 + i * 12, w = wave(i) * 4;
    C(x - 2, y - 8 + w, x - 12, y - 8 + w, x - 22, y - 4 + w); C(x - 14, y, x - 8, y + 3, x - 5, y + 9);
  }
  C(56, -44, 64, -54, 70, -68); C(78, -84, 88, -94, 101, -101); c.closePath(); c.fill();

  // اللجام والصدرية
  const red = o.saddle || '#c2132f', gold = '#f2b632';
  c.strokeStyle = red; c.lineWidth = 4;
  c.beginPath(); M(98, -99); L(104, -60); c.stroke();
  c.beginPath(); M(123, -76); L(115, -51); c.stroke();
  c.beginPath(); M(101, -80); L(119, -64); c.stroke();
  c.fillStyle = gold; [[101, -80], [119, -64], [98, -97]].forEach(p => { const q = N(...p); c.beginPath(); c.arc(q[0], q[1], 3, 0, 7); c.fill(); });
  c.strokeStyle = red; c.lineWidth = 6; c.beginPath(); c.moveTo(26, -20); c.quadraticCurveTo(62, 6, 80, -6); c.stroke();
  for (let i = 0; i < 5; i++) { // شراشب
    const x = 36 + i * 10, y = -11 + Math.sin(i / 4 * 2.6) * 10; c.strokeStyle = gold; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3 + wave(i) * 2, y + 12); c.stroke();
  }

  // السلهام من اللور
  const bob = Math.sin((t + .25) * Math.PI * 2) * 3;
  c.translate(0, bob);
  c.fillStyle = o.robe2 || '#d8cfc4'; c.beginPath(); c.moveTo(14, -98);
  c.bezierCurveTo(-14, -100, -38, -92 + wave(1) * 5, -92, -88 + wave(2) * 11);
  c.bezierCurveTo(-82, -72 + wave(3) * 7, -90, -58 + wave(3) * 8, -98, -46 + wave(4) * 11);
  c.bezierCurveTo(-60, -40 + wave(2) * 6, -34, -42, -14, -34); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(80,50,40,.22)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(4, -86); c.bezierCurveTo(-26, -82, -50, -74 + wave(2) * 6, -88, -68 + wave(3) * 9); c.stroke();
  c.translate(0, -bob);

  // السرج
  c.fillStyle = red; c.beginPath(); c.moveTo(-36, -40); c.lineTo(30, -38); c.quadraticCurveTo(34, -8, 24, 8); c.lineTo(-30, 8); c.quadraticCurveTo(-42, -14, -36, -40); c.fill();
  c.strokeStyle = gold; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-32, -32); c.quadraticCurveTo(-36, -12, -27, 3); c.lineTo(21, 3); c.quadraticCurveTo(29, -10, 27, -32); c.stroke();
  for (let i = 0; i < 4; i++) { const x = -22 + i * 14; c.fillStyle = gold; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + 5, -4); c.lineTo(x, 2); c.lineTo(x - 5, -4); c.fill(); }
  c.fillStyle = red; c.beginPath(); c.moveTo(-38, -38); c.quadraticCurveTo(-40, -62, -30, -66); c.quadraticCurveTo(-24, -50, -12, -44); c.lineTo(16, -44); c.quadraticCurveTo(24, -50, 26, -62); c.quadraticCurveTo(35, -56, 32, -36); c.closePath(); c.fill(); c.stroke();

  // الفارس
  c.translate(0, bob);
  const robe = o.robe || '#fbf7ef', fold = 'rgba(90,60,50,.28)', skin = '#b9794f';
  c.fillStyle = robe; // السروال والجلابة
  c.beginPath(); c.moveTo(-16, -52); c.bezierCurveTo(4, -60, 22, -50, 26, -36); c.bezierCurveTo(28, -22, 20, -10, 16, -2); c.lineTo(0, -4); c.bezierCurveTo(2, -20, -8, -32, -20, -36); c.closePath(); c.fill();
  c.strokeStyle = fold; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -44); c.quadraticCurveTo(14, -42, 12, -14); c.stroke();
  c.fillStyle = '#e9a72b'; c.beginPath(); c.moveTo(0, -5); c.lineTo(16, -3); c.lineTo(15, 14); c.lineTo(27, 18); c.quadraticCurveTo(30, 23, 24, 24); c.lineTo(3, 23); c.closePath(); c.fill();
  c.strokeStyle = '#d7d3cc'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(8, -12); c.lineTo(10, 25); c.lineTo(30, 26); c.stroke();
  c.fillStyle = robe; c.beginPath(); c.moveTo(-18, -44); c.bezierCurveTo(-18, -70, -8, -94, 6, -102); c.bezierCurveTo(20, -104, 28, -94, 28, -82); c.bezierCurveTo(26, -66, 20, -54, 20, -42); c.closePath(); c.fill();
  c.strokeStyle = fold; c.beginPath(); c.moveTo(-2, -88); c.quadraticCurveTo(-10, -66, -9, -50); c.stroke();
  c.strokeStyle = red; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -98); c.lineTo(20, -56); c.stroke(); // الحمالة
  c.strokeStyle = gold; c.lineWidth = 5; c.beginPath(); c.moveTo(-17, -52); c.lineTo(20, -50); c.stroke();

  // السير ديال اللجام
  const bit = N(117, -55); c.strokeStyle = '#4a1710'; c.lineWidth = 2; c.beginPath(); c.moveTo(44, -64); c.quadraticCurveTo(78, -48, bit[0], bit[1]); c.stroke();
  c.strokeStyle = o.robe2 || '#d8cfc4'; c.lineWidth = 11; c.beginPath(); c.moveTo(18, -88); c.lineTo(26, -68); c.lineTo(40, -65); c.stroke();
  c.fillStyle = skin; c.beginPath(); c.arc(45, -64, 5, 0, 7); c.fill();

  // الراس
  const hx = 18, hy = -122, big = !!o.face;
  c.fillStyle = skin; c.fillRect(9, -110, 12, 14);
  if (big) { // راس مصعب مقصوص من التصويرة بالقب ديالو
    const fw = 50, fh = fw * o.face.height / o.face.width;
    c.save(); c.translate(hx - 3, -90); c.rotate(-pitch * .6); c.scale(-1, 1);
    c.drawImage(o.face, -fw / 2, -fh, fw, fh); c.restore();
  } else {
    c.beginPath(); c.ellipse(hx, hy, 13, 15, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(29, -125); c.lineTo(35, -118); c.lineTo(29, -116); c.fill();
    c.fillStyle = '#2a1510'; c.beginPath(); c.moveTo(10, -120); c.quadraticCurveTo(16, -112, 30, -114); c.quadraticCurveTo(30, -104, 20, -105); c.quadraticCurveTo(9, -108, 10, -120); c.fill();
    c.beginPath(); c.arc(25, -125, 1.8, 0, 7); c.fill();
    c.lineWidth = 2; c.strokeStyle = '#2a1510'; c.beginPath(); c.moveTo(21, -130); c.lineTo(28, -129); c.stroke();
  }
  // الرزة
  if (!big) {
  c.save(); c.translate(hx - 1, hy - 13);
  c.fillStyle = robe; c.beginPath(); c.ellipse(0, 0, 18, 10, -.12, 0, 7); c.fill(); c.beginPath(); c.ellipse(-1, -6, 13, 8, 0, 0, 7); c.fill();
  c.strokeStyle = fold; c.lineWidth = 1.8; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-16, 2 - i * 5); c.quadraticCurveTo(2, 6 - i * 6, 15 - i * 2, -4 - i * 3); c.stroke(); }
  c.fillStyle = robe; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-28, 4 + wave(1) * 4, -42, 2 + wave(2) * 7); c.quadraticCurveTo(-30, 14 + wave(2) * 4, -12, 8); c.fill();
  c.restore();
  }

  // المكحلة: كتهز ملي كيوجد البارود
  const aim = o.aim || 0, hand = [32 + aim * (big ? 14 : 4), -84 - aim * 34], ang = -1.25 - aim * .32;
  c.save(); c.translate(...hand); c.rotate(ang);
  c.fillStyle = '#5b2613'; c.beginPath(); c.moveTo(-34, -3); c.lineTo(-42, 6); c.lineTo(-30, 8); c.lineTo(-8, 3); c.lineTo(54, 2); c.lineTo(54, -2); c.closePath(); c.fill();
  c.fillStyle = '#e8e4dc'; c.fillRect(-8, -4, 104, 3.4);
  c.fillStyle = gold; for (const x of [2, 22, 42, 62, 82]) c.fillRect(x, -5, 4, 7);
  c.restore();
  c.strokeStyle = robe; c.lineWidth = 13; c.beginPath(); c.moveTo(6, -90); c.lineTo(14 - aim * 2, -74 - aim * 22); c.lineTo(hand[0] - 5, hand[1] + 2); c.stroke();
  c.strokeStyle = fold; c.lineWidth = 2; c.beginPath(); c.moveTo(4, -82); c.lineTo(12, -67 - aim * 22); c.stroke();
  c.fillStyle = skin; c.beginPath(); c.arc(hand[0], hand[1], 5.5, 0, 7); c.fill();
  c.restore();
  const l = lift(t) + bob;
  return { muzzle: [hand[0] + Math.cos(ang) * 96, hand[1] + Math.sin(ang) * 96 + l] };
}
