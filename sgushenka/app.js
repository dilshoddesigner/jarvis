import { S, init } from './gl.js';
const { gsap, ScrollTrigger, SplitText, Lenis } = window; gsap.registerPlugin(ScrollTrigger, SplitText); gsap.config({ nullTargetWarn: false }); ScrollTrigger.config({ ignoreMobileResize: true });
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const W = 1512, H = 945, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
await Promise.all(['Сгущёнка', '0:123,8%'].map(s => document.fonts.load('1000 100px Flex', s)));

/* Телефон: своя вертикальная постановка. v(десктоп, телефон) */
const M = document.documentElement.classList.contains('m'), v = (a, b) => M ? b : a, FW = v(1440, innerWidth - 24), ASP = innerWidth / innerHeight, K = Math.min(innerWidth / 390, innerHeight / 780);
const VH = .4617, dw = w => w / (VH * ASP), dh = h => h / VH, at = (d, f) => (.5 - f) * VH * d; // камера: дистанция под ширину/высоту кадра, y для доли экрана
if (M) addEventListener('resize', () => { if (Math.abs(innerWidth - FW - 24) > 40) location.reload() });

/* Резиновое слово: буквы делят заданную ширину, лишнее забирает ось wdth, остаток добирает scaleX. На телефоне слово стоит в два ряда */
const AX = [25, 50, 75, 100, 125, 151];
class Word {
  constructor(el, size, y, rows) { this.el = el; el.setAttribute('aria-label', el.textContent); el.textContent = ''; Object.assign(this, { size, y, x: 0, w: FW, amp: 1.1, key: '' }); let dy = 0;
    this.rows = (rows ? el.dataset.rows.split('|') : [el.dataset.word]).map((t, n) => { if (n) dy += size * (/[ЁЙ]/.test(t) ? .98 : .765);
      return { dy, s: [...t].map(() => 1), l: [...t].map(c => { const i = document.createElement('i'); i.ariaHidden = 'true'; i.textContent = c; i.style.fontSize = size + 'px'; el.append(i); return { i, m: AX.map(a => { i.style.fontVariationSettings = `"wdth" ${a}`; return i.offsetWidth }) } }) } }) }
  draw(px, on) { // px: курсор 0..1 внутри слова
    let key = this.x.toFixed(1) + '|' + this.w.toFixed(1) + '|' + this.y.toFixed(1);
    for (const R of this.rows) { const n = R.l.length; for (let k = 0; k < n; k++) { const d = ((k + .5) / n - px) * n / 1.5; R.s[k] += (1 + (on ? this.amp : 0) * Math.exp(-d * d) - R.s[k]) * .12; key += R.s[k].toFixed(3) } }
    if (key === this.key) return; this.key = key;
    for (const R of this.rows) { const b = R.l.map((o, k) => o.m[1] * R.s[k]), sum = b.reduce((a, c) => a + c, 0); let x = this.x;
      R.l.forEach((o, k) => { const w = b[k] / sum * this.w, m = o.m, g = v(7, 4); let a = 0; while (a < 4 && m[a + 1] < w) a++; const f = clamp((w - m[a]) / (m[a + 1] - m[a] || 1)), ax = lerp(AX[a], AX[a + 1], f), nat = lerp(m[a], m[a + 1], f);
        o.i.style.fontVariationSettings = `"wdth" ${ax.toFixed(1)}`; o.i.style.transform = `translate(${(x + g / 2).toFixed(2)}px,${this.y + R.dy}px) scaleX(${(Math.max(0, w - g) / nat).toFixed(4)})`; x += w }) } } }
const Z = 206 * K, Y0 = 34 * K + 6, wordEl = $$('.word'), Y1 = v(118, Y0), Y5 = v(120, 58 * K + 8), [w1, w3, wB, wK, wT, wW, wC, w6] = [[545, 118], [545, 118], [660, 10], [660, 10], [660, 10], [500, 120], [500, 120], [560, 40]].map(([s, y], i) => new Word(wordEl[i], v(s, Z), v(y, i === 5 || i === 6 ? Y5 : Y0), M && i < 7));
wK.w = wT.w = wC.w = 0; for (const w of [wK, wT, wC]) w.x = FW;

const gl = await init($('#gl'), p => $('#loader b').style.transform = `scaleX(${p})`, M);
let pr = Math.min(devicePixelRatio || 1, 1.75); const size = () => gl.size(innerWidth, innerHeight, pr); size(); addEventListener('resize', size);

/* края-подтёки и зигзаг */
const COL = v(13, 5), cols = Array.from({ length: COL + 1 }, (_, i) => [.5 + .5 * Math.sin(i * 2.4 + 1), .5 + .5 * Math.sin(i * 4.1)]);
const dripY = p => cols.map(([a, b], i) => { const e = clamp(p * 1.55 - a * .4 - .05 * b); return e * e * (3 - 2 * e) * (H + 180) - 90 });
const curve = ys => { const s = W / COL; let d = ''; for (let i = 0; i < COL; i++) d += `C${(i + .5) * s} ${ys[i]} ${(i + .5) * s} ${ys[i + 1]} ${(i + 1) * s} ${ys[i + 1]}`; return d };
const fillDown = p => { const y = dripY(p); return `M0 -100V${y[0]}${curve(y)}V-100Z` }, drainDown = p => { const y = dripY(p); return `M0 ${H + 100}V${y[0]}${curve(y)}V${H + 100}Z` };
const zig = (top, bot) => { const n = v(6, 3), s = W / n, a = v(95, 60); let u = `M0 ${top}`, d = ''; for (let i = 0; i < n; i++) u += `L${(i + .5) * s} ${top - a}L${(i + 1) * s} ${top}`; for (let i = n; i > 0; i--) d += `L${(i - .5) * s} ${bot - a}L${(i - 1) * s} ${bot}`; return `${u}L${W} ${bot}${d}Z` };
const F = { fill: 0, drain: 0, zig: 0, ink: 0 };
const p5 = $('#bg5 path'), pD = $('#drain path'), pZ = $$('#zig path'); pD.setAttribute('fill', '#f8f5ee');

/* мастер-таймлайн: 1 единица = 1 экран прокрутки */
const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true }), show = (q, a, b) => { tl.set(q, { visibility: 'visible' }, a); if (b) tl.set(q, { visibility: 'hidden' }, b) };
const h2 = new SplitText('.split', { type: 'chars,words' });
const D2 = dh(1.885 / .36), D3 = Math.max(dw(3.05), dh(2.18 / .33)), D4 = dw(3.5), D5 = dw(3.05), D6 = dw(8.7);
// 1. Банка
gsap.set('#banka .back,#banka .front', { visibility: 'visible' }); tl.set('#banka .back', { visibility: 'hidden' }, 1.5).set('#banka .front', { visibility: 'hidden' }, .8);
const D1 = Math.max(dw(2.9), dh(2.18 / .335));
Object.assign(S, { pitch: 15, dist: v(7.6, D1), canY: v(-.30, at(D1, .8 - 110 / innerHeight)), top: v(4.3, 9), canTilt: -.09, canYaw: 0 });
tl.to('#banka .front', { opacity: 0, y: -60, duration: .4 }, .15)
  .to(S, { swirl: 0, duration: .75, ease: 'power2.in' }, .2)
  .to(S, { canYaw: Math.PI * 2, canTilt: 0, canY: v(0, at(D2, .46)), duration: 1, ease: 'power2.inOut' }, .2)
  .to(S, { pitch: 0, dist: v(9.75, D2), duration: 1, ease: 'power1.inOut' }, .3);
// 2. Этикетка: фон раскрывается вместе с листом
show('#bg2', .95, 4.15); show('#etiketka .front', 1.5, 3.3);
tl.fromTo('#bg2', { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: .8, ease: 'power2.inOut' }, .95)
  .to(S, { unroll: 1, duration: 1, ease: 'power2.inOut' }, .95).to(S, { naked: 1, duration: .8, ease: 'power2.in' }, 1.05).to(S, { labelY: v(.10, 0), duration: .8 }, 1.1)
  .from(h2.chars, { yPercent: 70, scaleX: .1, opacity: 0, stagger: .018, duration: .35, ease: 'back.out(1.6)' }, 1.55)
  .from(M ? '.none' : '.facts>div', { y: 90, opacity: 0, stagger: .14, duration: .4, ease: 'power3.out' }, 1.85)
  .fromTo(M ? '.none' : '.leads path', { strokeDasharray: 400, strokeDashoffset: 400 }, { strokeDashoffset: 0, stagger: .14, duration: .35 }, 1.95)
  .to('#etiketka .front', { opacity: 0, duration: .22 }, 3.05)
  .to(S, { unroll: 0, duration: .85, ease: 'power2.inOut' }, 3.1).to(S, { labelY: 0, duration: .8 }, 3.1).to(S, { naked: 0, duration: .75, ease: 'power2.out' }, 3.25);
if (M) { // этикетка проезжает мимо, факты сменяют друг друга
  const f = $$('.facts>div'), X = [.5, 0, -1.6]; tl.fromTo(S, { labelX: 0 }, { labelX: X[0], duration: .35, ease: 'power2.inOut', immediateRender: false }, 1.75);
  f.forEach((e, i) => { const t = 1.85 + i * .42; tl.fromTo(e, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .16, ease: 'power3.out' }, t); if (i < 2) tl.to(e, { y: -40, opacity: 0, duration: .12 }, t + .33).to(S, { labelX: X[i + 1], duration: .3, ease: 'power2.inOut' }, t + .28) });
  tl.to(S, { labelX: 0, duration: .4, ease: 'power2.inOut' }, 3.05) }
// 3. Открыть: щит с этикетки раскрывается в индиго
const shield = k => 'polygon(' + [[-50, 1], [-31, -20], [-10, -20], [0, -27], [10, -20], [31, -20], [50, 1], [31, 21], [10, 21], [0, 28], [-10, 21], [-31, 21]].map(([x, y]) => `${50 + x * k}% ${50 + y * k * 1.6}%`).join() + ')';
show('#bg3', 3.55, 6.2); show('#otkryt .back', 3.75, 6.05); show('#otkryt .front', 4.2, 5.7);
tl.fromTo('#bg3', { clipPath: shield(0) }, { clipPath: shield(3.6), duration: .75, ease: 'power2.in' }, 3.55)
  .fromTo(w3, { x: FW / 2, w: 0 }, { x: 0, w: FW, duration: .6, ease: 'power3.out' }, 3.85)
  .to(S, { canYaw: Math.PI * 4, duration: 1, ease: 'power2.inOut' }, 3.6).to(S, { pitch: 33, dist: v(7.6, D3), canY: v(-.95, at(D3, .83 - 112 / innerHeight)), duration: .95, ease: 'power2.inOut' }, 3.7)
  .from('#otkryt .note', { y: 60, opacity: 0, stagger: .3, duration: .35, ease: 'power3.out' }, 4.25)
  .to(S, { lid: 1, duration: .85, ease: 'power1.inOut' }, 4.5)
  .to('#otkryt .front', { opacity: 0, duration: .25 }, 5.35)
  .to(S, { pitch: 80, duration: .85, ease: 'power2.inOut' }, 5.25).to(S, { ty: .0, canY: -.98, dist: .72, duration: .85, ease: 'power3.in' }, 5.3).to(S, { roll: .9, duration: .85, ease: 'power2.in' }, 5.3)
  .to(w3, { y: v(-700, -innerHeight), duration: .5, ease: 'power2.in' }, 5.4);
// 4. Налить: молоко стекает и открывает стол
show('#drain', 6.05, 7.1); tl.fromTo('#drain', { opacity: 0 }, { opacity: 1, duration: .1 }, 6.05);
show('#bg4', 6.17, 10.9); show('#nalit .back', 6.17, 10.6); show('#nalit .front', 6.6, 10.1);
tl.set(S, { can: 0, pour: 1, pitch: 21, dist: v(10.2, D4), roll: 0, ty: v(.85, .3 - at(D4, .70)), lid: 0 }, 6.18).to(F, { drain: 1, duration: .85, ease: 'power1.in' }, 6.2);
const caps = $$('.caps .note'), A = (arr, i, v, at, d, ease = 'none') => tl.to(S[arr], { [i]: v, duration: d, ease }, at);
[6.75, 7.95, 9.15].forEach((t, i) => { A('head', i, 1, t, .2, 'power2.in'); A('amt', i, 1, t + .18, .68); A('tail', i, 1, t + .72, .18, 'power2.in');
  tl.fromTo(caps[i], { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .25, ease: 'power3.out' }, t); if (i < 2) { tl.to(caps[i], { y: -50, opacity: 0, duration: .2 }, t + .85).to(S, { slide: i + 1, duration: .5, ease: 'power2.inOut' }, t + .82);
    const [a, b] = [[wB, wK], [wK, wT]][i]; tl.to(a, { w: 0, duration: .5, ease: 'power2.inOut' }, t + .82).fromTo(b, { x: FW, w: 0 }, { x: 0, w: FW, duration: .5, ease: 'power2.inOut', immediateRender: false }, t + .82) } });
tl.to('#nalit .front', { opacity: 0, duration: .2 }, 9.9);
// 5. Варить: карамельные подтёки сверху
show('#bg5', 10, 13.05); show('#varit .back', 10.45, 13.05); show('#varit .front', 10.7, 13.05);
tl.to(F, { fill: 1, duration: .8 }, 10).to(wT, { y: v(960, innerHeight), duration: .55, ease: 'power2.in' }, 10.05).to(S, { ty: v(5.6, 10), duration: .5, ease: 'power2.in' }, 10.05)
  .set(S, { pour: 0, spoon: 1, spX: 6, pitch: 20, dist: v(8.2, D5), ty: v(-.05, .55 - at(D5, .53)) }, 10.56).to(S, { spX: 0, duration: .5, ease: 'power3.out' }, 10.57)
  .fromTo(wW, { y: v(-640, -innerHeight * .7) }, { y: Y5, duration: .5, ease: 'power3.out' }, 10.5)
  .from('#varit .front>*', { y: 80, opacity: 0, stagger: .1, duration: .35, ease: 'power3.out' }, 10.7);
const C0 = 11, C1 = 12.4;
tl.to(S, { cook: 1, duration: C1 - C0 }, C0).to(wW, { w: 0, duration: 1, ease: 'power2.inOut' }, C0 + .2).fromTo(wC, { x: FW, w: 0 }, { x: 0, w: FW, duration: 1, ease: 'power2.inOut' }, C0 + .2).to(S, { nuts: 1, duration: .7 }, C0 + .75);
// 6. Запас: зигзаг этикетки
show('#zig', 12.65, 13.6); show('#bg6', 13.04); show('#zapas .back', 13.04); show('#zapas .front', 13.04);
tl.to(F, { zig: 1, duration: .85, ease: 'power1.inOut' }, 12.7).set(S, { spoon: 0, stack: 1, pitch: v(7, 5), dist: v(23, D6), ty: v(4.0, -at(D6, .5 + .5 - 66 / innerHeight)) }, 13.06).to(S, { fall: 1, duration: .75 }, 13.1).fromTo(w6, { x: FW / 2, w: 0 }, { x: 0, w: v(960, FW), duration: .5, ease: 'power3.out' }, 13.1).to(w6, { x: 0, duration: .3 }, 13.5)
  .from('.shop', { x: 120, opacity: 0, duration: .3, ease: 'power3.out' }, 13.4).to({}, { duration: .1 }, 13.8);
const DUR = tl.duration();

const lenis = new Lenis({ lerp: calm ? 1 : .11, wheelMultiplier: 1.05 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.lagSmoothing(0);
const st = ScrollTrigger.create({ trigger: '#track', start: 0, end: 'max', animation: tl, scrub: v(true, calm ? true : .35) });
const stops = { banka: 0, etiketka: 2.45, otkryt: 5.1, nalit: 7.3, varit: 11.05, zapas: DUR }, starts = [0, 1.25, 3.8, 6.2, 10.35, 13.04], navA = $$('nav a'), yOf = t => t / DUR * ScrollTrigger.maxScroll(window);
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); lenis.scrollTo(yOf(stops[a.hash.slice(1)]), { duration: calm ? 0 : 2.2, easing: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }) });
// ползунок варки двигает прокрутку
const cook = $('#cook'), time = $('#time'); cook.addEventListener('input', () => lenis.scrollTo(yOf(C0 + cook.value / 180 * (C1 - C0)), { immediate: true }));
// шкаф
$('#count').textContent = gl.n0; const more = $('#more'), cnt = $('#count'), unit = $('#unit'); more.addEventListener('click', () => { const x = gl.extra; if (x.length >= gl.max - gl.n0) { x.length = 0 } else { const o = { y: 14, t: 2 }; x.push(o); gsap.to(o, { y: 0, duration: calm ? 0 : 1.1, ease: 'bounce.out' }); gsap.to(o, { t: 0, duration: calm ? 0 : 1, ease: 'power2.out' }) }
  const n = gl.n0 + x.length, m = n % 10; cnt.textContent = n; unit.textContent = `${n > 20 && m === 1 ? 'банка' : n > 20 && m > 1 && m < 5 ? 'банки' : 'банок'} в\u00a0шкафу`; more.textContent = x.length >= gl.max - gl.n0 ? v(`Шкаф полный. Съесть ${gl.max - gl.n0} штук`, `Съесть ${gl.max - gl.n0} банки`) : 'Поставить ещё банку' });
// указатель
let px = .5, on = false, lastX = 0; const stage = $('#stage');
stage.addEventListener('pointermove', e => { px = (e.clientX - v(36, 12)) / FW; on = !calm; gl.mx = e.clientX / innerWidth * 2 - 1; gl.my = e.clientY / innerHeight * 2 - 1; if (gl.drag) { const d = (e.clientX - lastX) * .011; gl.spin += d; gl.vel = Math.max(-9, Math.min(9, d * 40)); lastX = e.clientX } });
document.addEventListener('pointerleave', () => on = false); stage.addEventListener('pointerdown', e => { if (e.target.closest('a,button,input')) return; gl.drag = true; lastX = e.clientX }); const up = e => { gl.drag = false; if (e.pointerType !== 'mouse') on = false }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

const leads = $$('.leads path'), LP = [[-.86, -.50], [0, -.90], [1.95, .175]], FX = [300, 756, 1236], q = [0, 0]; let cur = -1, acc = 0, nF = 0;
const words = [[w1, 0, 1.5], [w3, 3.75, 6.05], [wB, 6.17, 8.2], [wK, 7.7, 9.6], [wT, 8.9, 10.6], [wW, 10.45, 12.5], [wC, 10.9, 13.05], [w6, 13.04, 99]];
const inks = ['#f3f3f1', '#2b2580', '#f3f3f1', '#2b2580', '#f3f3f1', '#f3f3f1'];
const mixc = gsap.utils.interpolate('#b8691f', '#6f2d08');
function frame(t, dtMs) {
  lenis.raf(t * 1000); const dt = Math.min(.05, dtMs / 1000), T = tl.time();
  for (const [w, a, b] of words) { const live = T >= a && T <= b; if (M && !on && !calm) w.amp = .45, w.draw(.5 + .55 * Math.sin(t * .8), live); else w.amp = 1.1, w.draw(px, on && live) }
  if (T > .2 && T < 1.5) { const p = clamp((T - .3) / .95), k = p * p; w1.y = Y1 - k * 900; w1.key = '' } else if (T <= .2) w1.y = Y1;
  if (T > 9.95 && T < 13.1) { p5.setAttribute('d', fillDown(F.fill)); p5.setAttribute('fill', mixc(S.cook)) }
  if (T > 6 && T < 7.15) pD.setAttribute('d', drainDown(F.drain));
  if (T > 12.6 && T < 13.65) { const z = F.zig, a = 1200 - z * 2 * 1310; pZ[0].setAttribute('d', zig(a, a + 1500)); pZ[1].setAttribute('d', zig(a + 130, a + 1370)); pZ[2].setAttribute('d', zig(a + 260, a + 1240)) }
  if (T > 10.4 && T < 13.1) { const m = Math.round(S.cook * 180); time.textContent = `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; if (document.activeElement !== cook || +cook.value !== m) cook.value = m }
  let s = 0; starts.forEach((v, i) => { if (T >= v) s = i }); if (s !== cur) { cur = s; navA.forEach((a, i) => i === s ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); gsap.to('nav', { color: inks[s], duration: .3 }) }
  if (dtMs < 200) { acc += dtMs; if (++nF === 50) { if (acc / nF > 24 && pr > .75) { pr = Math.max(.75, pr * .8); size() } acc = nF = 0 } } // слабая видеокарта: снижаем разрешение 3D, не плавность
  gl.render(calm ? 0 : t, dt);
  if (!M && T > 1.5 && T < 3.3) leads.forEach((l, i) => { gl.project(...LP[i], q); l.setAttribute('d', `M${FX[i]} 716V${Math.min(706, q[1] + Math.abs(q[0] - FX[i]))}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`) });
}
let prev = 0; const tick = t => { frame(t, (t - prev) * 1000); prev = t }; gl.warm();
window.__site = { tl, S, F, gl, lenis, DUR, go: t => { lenis.scrollTo(yOf(t), { immediate: true, force: true }); ScrollTrigger.update(); tl.time(t) } };
gsap.ticker.add(tick);
// вход
gsap.timeline().to('#loader', { yPercent: -100, duration: calm ? 0 : .8, ease: 'power4.inOut', onComplete: () => $('#loader').remove() }, .1)
  .from(w1, { w: 0, x: FW / 2, duration: calm ? 0 : 1.3, ease: 'elastic.out(1,.75)' }, .5).from('#banka .front>*', { y: 50, opacity: 0, stagger: .1, duration: .7, ease: 'power3.out' }, .9).from(gl, { spin: -4.5, duration: calm ? 0 : 1.6, ease: 'power3.out' }, .35);
