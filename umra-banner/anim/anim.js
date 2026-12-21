// Deterministic animation for index.html: window.setTime(t) renders the frame at t seconds.
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeBack = (x) => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const p = (t, a, d, e = easeOut) => e(clamp((t - a) / d));
  const lerp = (a, b, k) => a + (b - a) * k;

  const poster = $('.poster');
  const el = {
    pattern: $('.pattern'), arcs: $$('.arc'), logo: $('.head img'), pill: $('.pill'), eyebrow: $('.eyebrow'),
    title: $('.title'), l2: $('.l2'), sub: $('.sub'), glow: $('.glow'), tower: $('.tower'), madina: $('.madina'),
    kaaba: $('.kaaba'), fade: $('.fade'), price: $('.price'), num: $('.num'), dates: $$('.date'), card: $('.card'), route: $('.route'),
    chips: $$('.chip'), hotels: $$('.hotel'), incT: $('.inc-t'), inc: $$('.inc div'), guide: $('.guide'),
    ph: $('.guide .ph'), cta: $('.cta'), phone: $('.cta .p'),
  };

  // Split the title so each line can rise from behind its own mask.
  el.title.innerHTML = '<span style="display:inline-block;overflow:hidden;vertical-align:top"><span class="ln1" style="display:inline-block">УМРА</span></span><br><span class="mask2" style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:6px"><span class="l2" style="display:inline-block">САПАРЫ</span></span>';
  el.title.style.overflow = 'hidden';
  const ln1 = $('.ln1'), l2 = $('.l2');
  l2.style.backgroundImage = 'linear-gradient(105deg, #b8862b 0%, #e9c46a 30%, #fff7dc 42%, #fffdf3 46%, #fff7dc 50%, #e9c46a 62%, #b8862b 100%)';
  l2.style.backgroundSize = '300% 100%';

  // Light sweep over the CTA.
  const shine = document.createElement('div');
  shine.style.cssText = 'position:absolute;inset:0;border-radius:28px;overflow:hidden;pointer-events:none';
  shine.innerHTML = '<div style="position:absolute;top:-20%;bottom:-20%;width:140px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.65),rgba(255,255,255,0));transform:skewX(-20deg)"></div>';
  el.cta.appendChild(shine);
  const shineBar = shine.firstChild;

  const set = (n, o, tr) => { n.style.opacity = o; if (tr !== undefined) n.style.transform = tr; };
  const baseKaabaLeft = getComputedStyle(el.kaaba).left;

  window.setTime = (t) => {
    // Background: slow push-in for the whole poster content feel.
    const bg = p(t, 0, 1.2);
    poster.style.filter = `brightness(${lerp(.35, 1, bg)})`;
    el.pattern.style.opacity = .07 * p(t, .3, 1.5);
    el.arcs.forEach((a, i) => set(a, p(t, .4 + i * .25, 1.4), `scale(${lerp(.9, 1, p(t, .4 + i * .25, 1.8))}) rotate(${lerp(-8, 0, p(t, .4 + i * .25, 2.2))}deg)`));

    // Header
    set(el.logo, p(t, .3, .8), `translateY(${lerp(-24, 0, p(t, .3, .9))}px)`);
    set(el.pill, p(t, .45, .8), `translateY(${lerp(-24, 0, p(t, .45, .9))}px)`);

    // Eyebrow + title
    set(el.eyebrow, p(t, .8, .8), `translateX(${lerp(-60, 0, p(t, .8, 1))}px)`);
    ln1.style.transform = `translateY(${lerp(105, 0, p(t, 1.0, 1.1))}%)`;
    l2.style.transform = `translateY(${lerp(110, 0, p(t, 1.25, 1.1))}%)`;
    l2.style.backgroundPosition = `${lerp(100, 0, p(t, 2.4, 1.4, easeInOut))}% 0`;
    set(el.sub, p(t, 1.9, .8), `translateY(${lerp(20, 0, p(t, 1.9, .9))}px)`);

    // Hero
    const kg = p(t, 2.1, 1.6);
    el.glow.style.opacity = kg * (0.85 + 0.15 * Math.sin(t * 1.6));
    el.glow.style.transform = `scale(${lerp(.6, 1, kg)})`;
    const float = Math.sin(Math.max(0, t - 3.7) * 1.1) * 5 * p(t, 3.7, 1);
    set(el.kaaba, p(t, 2.1, 1.0), `translateY(${lerp(90, 0, kg) + float}px) scale(${lerp(.9, 1, kg)})`);
    el.kaaba.style.transformOrigin = '50% 100%';
    el.fade.style.opacity = p(t, 2.1, 1.0);
    const tw = p(t, 2.5, 1.5);
    set(el.tower, p(t, 2.5, 1.0), `translateX(${lerp(-120, 0, tw)}px)`);
    const md = p(t, 2.7, 1.5);
    set(el.madina, p(t, 2.7, 1.0), `translateX(${lerp(120, 0, md)}px)`);

    // Price: count up, then settle
    const pc = p(t, 3.5, 1.2, easeInOut);
    el.num.innerHTML = `${Math.round(1400 * pc)}<span>$</span>`;
    set(el.price, p(t, 3.4, .6), `scale(${lerp(.85, 1, p(t, 3.4, .9, easeBack))})`);
    el.price.style.transformOrigin = '0% 100%';
    el.dates.forEach((d, i) => set(d, p(t, 3.8 + i * .18, .7), `translateY(${lerp(40, 0, p(t, 3.8 + i * .18, .9))}px)`));

    // Info card and its contents
    set(el.card, p(t, 4.6, .8), `translateY(${lerp(120, 0, p(t, 4.6, 1.1))}px)`);
    set(el.route, p(t, 5.0, .6), `translateX(${lerp(-30, 0, p(t, 5.0, .8))}px)`);
    el.chips.forEach((c, i) => set(c, p(t, 5.2 + i * .12, .5), `scale(${lerp(.7, 1, p(t, 5.2 + i * .12, .7, easeBack))})`));
    el.hotels.forEach((h, i) => set(h, p(t, 5.35 + i * .15, .6), `translateY(${lerp(24, 0, p(t, 5.35 + i * .15, .8))}px)`));
    set(el.incT, p(t, 5.7, .5));
    el.inc.forEach((n, i) => {
      const k = 5.8 + (i % 2) * .5 + Math.floor(i / 2) * .1;
      set(n, p(t, k, .5), `translateX(${lerp(-18, 0, p(t, k, .7))}px)`);
    });
    set(el.guide, p(t, 5.5, .8), `scale(${lerp(.8, 1, p(t, 5.5, 1.0, easeBack))})`);
    el.ph.style.boxShadow = `0 12px 24px rgba(12,42,30,.2), 0 0 0 ${lerp(0, 14, p(t, 6.0, .8)) * (1 - p(t, 6.8, .8))}px rgba(240,211,132,.35)`;

    // CTA
    set(el.cta, p(t, 6.6, .7), `translateY(${lerp(110, 0, p(t, 6.6, 1.0))}px)`);
    const sweep = (t - 7.6) % 3.2;
    shineBar.style.left = `${t < 7.6 ? -200 : lerp(-200, 1100, clamp(sweep / 1.1))}px`;
    const pulse = t > 8 ? 1 + .018 * Math.sin((t - 8) * 3) : 1;
    el.phone.style.transform = `scale(${pulse})`;
  };
  window.setTime(0);
})();
