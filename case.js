/* Kiran C — case-study motion. GSAP + ScrollTrigger + Lenis; gradient, cursor and splitting from kit.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KIT = window.KIT;
  const reduce = KIT.reduce;
  const clamp = (a, b, v) => Math.min(b, Math.max(a, v));

  /* gradient highlight leans toward the project's accent colour */
  const hex = getComputedStyle(document.body).getPropertyValue('--accent').trim().replace('#', '');
  const acc = hex.length === 6 ? [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) : [1, .42, .22];
  const gl = KIT.gradient($('.cs-gl'), { highlight: acc.map((v, i) => v * .55 + [1, .42, .22][i] * .45) });

  $$('[data-words], [data-fill]').forEach(el => KIT.split(el));
  $$('[data-chars]').forEach(el => KIT.split(el, 'chars'));
  KIT.cursor();
  KIT.transitions();
  KIT.menu();

  /* ---------- BOTCHA lab: draws the visitor's pointer path and reads it the way BOTCHA's inputs did ---------- */
  (function trail() {
    const pad = $('.lab-pad');
    if (!pad) return;
    const cv = $('canvas', pad), ctx = cv.getContext('2d');
    const out = k => $(`[data-r="${k}"]`, pad);
    const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#a7c8ff';
    let pts = [], bursts = [], bot = null, raf = 0, visible = false;
    const size = () => { const d = Math.min(devicePixelRatio, 2); cv.width = pad.clientWidth * d; cv.height = pad.clientHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const add = (x, y, src) => {
      const t = performance.now(), last = pts[pts.length - 1];
      if (last && Math.hypot(x - last.x, y - last.y) < 1.5) return;
      pts.push({ x, y, t, src }); if (pts.length > 160) pts.shift();
      pad.classList.add('used'); read();
    };
    const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointermove', e => { if (bot) return; const [x, y] = local(e); add(x, y, 'you'); });
    cv.addEventListener('pointerdown', e => { if (bot) return; const [x, y] = local(e); bursts.push({ x, y, r: 0, a: 1 }); add(x, y, 'you'); });
    function read() {
      const recent = pts.filter(p => p.src === pts[pts.length - 1].src).slice(-60);
      if (recent.length < 6) return;
      const sp = [], ang = [];
      for (let i = 1; i < recent.length; i++) {
        const a = recent[i - 1], b = recent[i], dt = Math.max(8, b.t - a.t);
        sp.push(Math.hypot(b.x - a.x, b.y - a.y) / dt * 1000); ang.push(Math.atan2(b.y - a.y, b.x - a.x));
      }
      const mean = sp.reduce((a, b) => a + b, 0) / sp.length;
      const cvv = Math.sqrt(sp.reduce((a, b) => a + (b - mean) ** 2, 0) / sp.length) / (mean || 1);
      let turns = 0;
      for (let i = 1; i < ang.length; i++) { let d = Math.abs(ang[i] - ang[i - 1]); if (d > Math.PI) d = 2 * Math.PI - d; if (d > .6) turns++; }
      out('speed').textContent = Math.round(mean).toLocaleString('en-US') + ' px/s';
      out('var').textContent = Math.round(cvv * 100) + '%';
      out('turns').textContent = turns;
      const v = out('verdict');
      if (recent.length < 24) { v.textContent = 'Keep moving'; v.classList.remove('bot'); return; }
      const machine = cvv < .2;
      v.textContent = machine ? 'Machine-like: even' : 'Human-like: uneven';
      v.classList.toggle('bot', machine);
    }
    $('.lab-bot')?.addEventListener('click', () => {
      const w = pad.clientWidth, h = pad.clientHeight - 70, m = 40;
      const route = [[m, m], [w - m, m], [w - m, h - m], [m, h - m], [m, m]];
      bot = { route, seg: 0, k: 0 }; pts = []; start();
    });
    function stepBot() {
      const r = bot.route, a = r[bot.seg], b = r[bot.seg + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      bot.k += 7 / len;
      if (bot.k >= 1) { bot.k = 0; bot.seg++; if (bot.seg >= r.length - 1) { bot = null; return; } }
      const A = bot.route[bot.seg], B = bot.route[bot.seg + 1];
      add(A[0] + (B[0] - A[0]) * bot.k, A[1] + (B[1] - A[1]) * bot.k, 'bot');
    }
    function draw() {
      const w = pad.clientWidth, h = pad.clientHeight;
      if (bot) stepBot();
      ctx.clearRect(0, 0, w, h);
      const now = performance.now();
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (a.src !== b.src) continue;
        const age = Math.min(1, (now - b.t) / 2600), sp = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(8, b.t - a.t);
        ctx.strokeStyle = b.src === 'bot' ? accent : '#ff2a06';
        ctx.globalAlpha = 1 - age;
        ctx.lineWidth = b.src === 'bot' ? 2 : Math.max(1.2, 7 - sp * 2.4);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const last = pts[pts.length - 1];
      if (last) { ctx.fillStyle = '#f0f0f0'; ctx.beginPath(); ctx.arc(last.x, last.y, 4, 0, 7); ctx.fill(); }
      bursts = bursts.filter(b => b.a > 0.02);
      bursts.forEach(b => { b.r += 2.2; b.a *= .93; ctx.strokeStyle = `rgba(240,240,240,${b.a})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke(); });
      raf = visible ? requestAnimationFrame(draw) : 0;
    }
    const start = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) start(); }).observe(pad);
  })();

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  ScrollTrigger.config({ ignoreMobileResize: true });
  const phoneNow = () => innerWidth <= 900;
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(el, { duration: 1.4 }) : el.scrollIntoView();
    el.focus({ preventScroll: true });
  }));

  ScrollTrigger.create({ trigger: '.cs-hero', start: 'top top', end: 'bottom top', onToggle: s => gl.setVisible(s.isActive) });

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    /* opening: title letters rise, details follow, light fades up */
    const d = document.documentElement.classList.contains('is-entering') ? .55 : .15;
    gsap.from('.cs-title .ch', { yPercent: 115, rotate: 10, duration: 1.6, ease: 'expo.out', stagger: .045, delay: d });
    gsap.from('.cs-kicker, .cs-cue', { y: 24, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .08, delay: d + .3 });
    gsap.from('.cs-meta > div', { y: 30, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .07, delay: d + .45 });
    gsap.from('.cs-gl', { opacity: 0, duration: 2, ease: 'power2.out', delay: Math.max(0, d - .3) });

    /* hero leaves: title lifts and blurs, the light drains to monochrome */
    gsap.to('.cs-title', {
      yPercent: -35, ...(phoneNow() ? {} : { filter: 'blur(6px)' }), opacity: .25, ease: 'none',
      scrollTrigger: { trigger: '.cs-hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => gl.setMono(s.progress) },
    });
    gsap.fromTo('.cs-meta, .cs-kicker, .cs-cue', { opacity: 1, y: 0 }, { opacity: 0, y: -30, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.cs-hero', start: '20% top', end: '60% top', scrub: true } });

    /* photograph: a monochrome window opens to full bleed and takes on colour */
    const phone = matchMedia('(max-width: 900px)').matches;
    const inset = phone ? 'inset(24% 14% 24% 14%)' : 'inset(30% 34% 30% 34%)';
    const shot = gsap.timeline({ scrollTrigger: { trigger: '.cs-reveal', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    shot
      .fromTo('.cs-shot', { clipPath: inset }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: .62 }, 0)
      .fromTo('.cs-shot img', { scale: 1.45, filter: 'grayscale(1) contrast(1.15) brightness(.7)' }, { scale: 1, filter: 'grayscale(0) contrast(1.02) brightness(1)', ease: 'none', duration: .75 }, 0)
      .fromTo('.cs-shot .cross', { opacity: 0 }, { opacity: .75, duration: .1 }, .55)
      .fromTo('.cs-shot-cap .wd', { yPercent: 70, opacity: 0, filter: 'blur(8px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', stagger: .015, duration: .12, ease: 'power2.out' }, .66);

    /* statement fills word by word */
    $$('[data-fill]').forEach(el => gsap.fromTo($$('.wd', el), { opacity: .13 }, {
      opacity: 1, ease: 'none', stagger: .05,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: .6 },
    }));
    $$('.cs-chapters [data-words], .cs-result [data-words], .cs-media [data-words]').forEach(el => gsap.from($$('.wd', el), {
      yPercent: 60, opacity: 0, ...(phoneNow() ? {} : { filter: 'blur(6px)' }), duration: .9, ease: 'power3.out', stagger: .02,
      scrollTrigger: { trigger: el, start: 'top 86%' },
    }));
    $$('main [data-chars]:not(.cs-title)').forEach(el => gsap.from($$('.ch', el), {
      yPercent: 115, rotate: 8, duration: 1.2, ease: 'expo.out', stagger: .03,
      scrollTrigger: { trigger: el, start: 'top 88%' },
    }));

    /* Cadence lab: the concept film scrubs frame by frame with the scroll */
    const film = $('.lab-film');
    if (film) {
      const n = +film.dataset.frames, cv = $('.film-cv', film), g = cv.getContext('2d');
      const steps = $$('.film-steps li', film), bar = $('.film-bar b', film);
      const frames = []; let loaded = false, want = 0, shown = -1, smooth = 0;
      const load = () => {
        if (loaded) return; loaded = true;
        /* every frame is decoded once, off the main thread, into an ImageBitmap: drawing one is then a GPU copy,
           where drawing a plain <img> could re-decode the WebP on the main thread mid-scroll */
        const ready = (i, bmp) => { frames[i] = bmp; if (i === 0) { film.classList.add('film-ready'); shown = -1; } };
        const viaImg = (i, src) => { const im = new Image(); im.decoding = 'async'; im.src = src; im.decode().then(() => ready(i, im)).catch(() => {}); };
        for (let i = 0; i < n; i++) {
          const src = `/assets/cadence/film/f${String(i).padStart(2, '0')}.webp`;
          if (!window.createImageBitmap) { viaImg(i, src); continue; }
          fetch(src).then(r => r.blob()).then(b => createImageBitmap(b)).then(bmp => ready(i, bmp)).catch(() => viaImg(i, src));
        }
      };
      new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(film);
      /* normally the frames load in idle time right after the page settles, long before the film is reached */
      const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(load, { timeout: 4000 }) : setTimeout(load, 1500));
      if (document.readyState === 'complete') setTimeout(whenIdle, 800); else addEventListener('load', () => setTimeout(whenIdle, 800), { once: true });
      const size = () => { const d = Math.min(devicePixelRatio, 1.5); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; shown = -1; };
      size(); addEventListener('resize', size);
      const paint = i => {
        let im = frames[i];
        for (let k = i; k >= 0 && !im; k--) im = frames[k];
        if (!im) return;
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        const s = Math.max(cv.width / iw, cv.height / ih);
        const w = iw * s, h = ih * s;
        g.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
      };
      const tick = () => {
        smooth += (want - smooth) * .25;
        const i = Math.round(smooth);
        if (i !== shown && loaded) { paint(i); shown = i; }
      };
      gsap.ticker.add(tick);
      ScrollTrigger.create({
        trigger: film, start: 'top top', end: 'bottom bottom',
        onUpdate: s => {
          want = s.progress * (n - 1);
          bar.style.transform = `scaleX(${s.progress})`;
          const k = Math.min(steps.length - 1, Math.floor(s.progress * steps.length));
          steps.forEach((li, j) => li.classList.toggle('on', j === k));
        },
      });
      steps[0].classList.add('on');
      gsap.fromTo(cv, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: film, start: 'top top', end: 'bottom bottom', scrub: true } });
    }

    /* MAITRI lab: the conversation plays as the section scrolls; the mood bars follow the latest message */
    const chat = $('.lab-chat');
    if (chat) {
      chat.classList.add('chat-js');
      const msgs = $$('.msg', chat), bars = $$('.mood b', chat), list = $('.chat', chat);
      let shown = -1;
      /* how far the thread must slide up so the newest message sits at the bottom of the window */
      const shiftFor = n => {
        if (n < 0) return 0;
        const last = msgs[n], room = list.clientHeight;
        return Math.max(0, Math.round(last.offsetTop - list.offsetTop + last.offsetHeight - room));
      };
      const show = n => {
        if (n === shown) return; shown = n;
        msgs.forEach((m, i) => m.classList.toggle('in', i <= n));
        list.style.setProperty('--shift', shiftFor(n));
        const src = msgs[Math.max(0, n)].dataset.mood.split(',');
        bars.forEach((b, i) => { b.style.transform = `scaleX(${n < 0 ? 0 : src[i] / 100})`; });
      };
      addEventListener('resize', () => list.style.setProperty('--shift', shiftFor(shown)));
      ScrollTrigger.create({
        trigger: chat, start: 'top 20%', end: 'bottom bottom',
        onUpdate: s => show(Math.min(msgs.length - 1, Math.floor(s.progress * (msgs.length + .4)) - (s.progress < .02 ? 1 : 0))),
        onLeaveBack: () => show(-1),
      });
      show(-1);
    }

    /* chapter numbers roll up into their window */
    $$('.cs-ch-n').forEach(n => gsap.from(n, { yPercent: 100, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: n, start: 'top 85%' } }));

    /* full-bleed band: the frame opens and the photograph drifts */
    $$('.cs-band').forEach(b => {
      gsap.fromTo(b, { clipPath: 'inset(12% 8% 12% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: b, start: 'top bottom', end: 'top 20%', scrub: true } });
      gsap.fromTo($('img', b), { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: b, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* result: paper grows from a circle, the number counts up */
    if ($('.cs-result')) {
      gsap.fromTo('.cs-result-bg', { clipPath: 'circle(0% at 50% 0%)' }, {
        clipPath: 'circle(150% at 50% 0%)', ease: 'power2.in',
        scrollTrigger: { trigger: '.cs-result', start: 'top bottom', end: 'top 10%', scrub: true },
      });
      const stat = $('[data-count]'), c = KIT.counter(stat);
      if (c) {
        c.draw();
        gsap.to(c.o, { v: c.to, ease: 'power2.out', onUpdate: c.draw, scrollTrigger: { trigger: stat, start: 'top 85%', end: 'top 35%', scrub: .8 } });
      }
      gsap.from(stat, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: stat, start: 'top bottom', end: 'top 30%', scrub: true } });
      gsap.from('.cs-tech li', { y: 24, scale: .85, opacity: 0, duration: .7, ease: 'back.out(1.8)', stagger: .06, scrollTrigger: { trigger: '.cs-tech', start: 'top 90%' } });
    }

    /* numbers: the strip slides sideways while pinned, each figure counts up as it reaches the centre */
    const nums = $('.cs-nums');
    if (nums) {
      const track = $('.nums-track', nums), bar = $('.nums-bar b', nums), cells = $$('.num', nums);
      const counts = cells.map(c => KIT.counter($('[data-count]', c))).filter(Boolean);
      counts.forEach(c => { c.o.v = 0; c.draw(); });
      const skew = gsap.quickTo(track, 'skewX', { duration: .5, ease: 'power3.out' });
      ScrollTrigger.create({
        trigger: nums, start: 'top top', end: 'bottom bottom',
        onUpdate: s => {
          const dist = Math.max(0, track.scrollWidth - innerWidth);
          gsap.set(track, { x: -dist * s.progress });
          bar.style.transform = `scaleX(${s.progress})`;
          skew(clamp(-6, 6, s.getVelocity() / -400));
          cells.forEach((c, i) => {
            const r = c.getBoundingClientRect(), k = clamp(0, 1, (innerWidth * 1.05 - r.left) / (innerWidth * .65));
            const ct = counts[i]; if (!ct) return;
            ct.o.v = ct.to * (1 - Math.pow(1 - k, 3)); ct.draw();
            c.style.opacity = (.35 + .65 * k).toFixed(3);
          });
        },
        onRefresh: s => s.update?.(),
      });
    }

    /* next project: the name rises and grows as the page ends */
    gsap.fromTo('.cs-next-name', { scale: .82 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cs-next', start: 'top bottom', end: 'center center', scrub: true } });
  });

  /* desktop extras: wordmark tilts with the pointer and swings in on scroll */
  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const mark = $('.cs-mark');
    if (!mark) return;
    gsap.fromTo(mark, { rotateY: -28, rotateX: 10, z: -200, opacity: .3 }, {
      rotateY: 0, rotateX: 0, z: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: '.cs-media', start: 'top bottom', end: 'center center', scrub: true },
    });
    const img = $('img', mark);
    const move = e => {
      const r = mark.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
      gsap.to(img, { x: dx * 22, y: dy * 22, scale: 1.08, duration: .8, ease: 'power3.out', overwrite: 'auto' });
    };
    const leave = () => gsap.to(img, { x: 0, y: 0, scale: 1, duration: 1, ease: 'power3.out' });
    mark.addEventListener('pointermove', move);
    mark.addEventListener('pointerleave', leave);
    return () => { mark.removeEventListener('pointermove', move); mark.removeEventListener('pointerleave', leave); };
  });

  /* phones: wordmark lands with a turn */
  mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    if (!$('.cs-mark')) return;
    gsap.fromTo('.cs-mark', { scale: .8, rotate: -6, clipPath: 'inset(18% 18% 18% 18%)' }, {
      scale: 1, rotate: 0, clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
      scrollTrigger: { trigger: '.cs-mark', start: 'top bottom', end: 'center 55%', scrub: true },
    });
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
