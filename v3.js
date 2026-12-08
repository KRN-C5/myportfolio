/* Kiran C — portfolio v3 motion. GSAP + ScrollTrigger + Lenis; WebGL gradient, cursor and splitting from kit.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KIT = window.KIT;
  const reduce = KIT.reduce;
  const clamp = (a, b, v) => Math.min(b, Math.max(a, v));

  /* ---------- gallery data: photographs only ---------- */
  const PHOTOS = [
    ['botcha-team', 'Smart India Hackathon 2024', 'The national final, presenting BOTCHA.'],
    ['maitri-team', 'SIH 2025 · MAITRI', 'Leading the six-person team to an institute-level win.'],
    ['chargeone-founders', 'ChargeOne co-founders', 'At StartupTN’s Global Startup Summit 2025.'],
    ['drestein', 'Drestein Tech Society', 'With the media team I led.'],
    ['botcha-final', 'National finalists', 'The BOTCHA team with its project poster.'],
    ['isro', 'Industrial visit to ISRO', 'At the Indian Space Research Organisation.'],
    ['ibmz', 'IBMZ Datathon 2023', 'The team after the datathon.'],
    ['web-competition', 'INTERRUPT’23', 'Runner-up in web development at SVCE.'],
  ];
  const ring = $('.ring');
  $('.gallery').style.setProperty('--n', PHOTOS.length);
  PHOTOS.forEach(([id, title], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.i = i;
    b.dataset.cursor = 'Open';
    b.setAttribute('aria-label', `Open photograph: ${title}`);
    b.innerHTML = `<img src="/assets/archive/${id}-small.jpg" srcset="/assets/archive/${id}-small.jpg 520w, /assets/archive/${id}.jpg 1440w" sizes="380px" alt="" loading="lazy" decoding="async">`;
    const label = document.createElement('span');
    label.textContent = `${String(i + 1).padStart(2, '0')} — ${title}`;
    b.append(label);
    b.addEventListener('click', () => (window.__orbitClick ? window.__orbitClick(i) : openViewer(i)));
    ring.append(b);
  });

  /* ---------- viewer ---------- */
  const viewer = $('.viewer');
  const vImg = document.createElement('img');
  viewer.insertBefore(vImg, $('.viewer-cap'));
  let selected = 0;
  function openViewer(i) {
    selected = (i + PHOTOS.length) % PHOTOS.length;
    const [id, title, cap] = PHOTOS[selected];
    vImg.src = `/assets/archive/${id}.jpg`;
    vImg.alt = title;
    $('.viewer-cap').textContent = `${title} — ${cap}`;
    $('.viewer-count').textContent = (selected + 1) + ' / ' + PHOTOS.length;
    if (!viewer.open) viewer.showModal();
    if (!reduce) vImg.animate([{ opacity: .35, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  $('.viewer-prev').onclick = () => openViewer(selected - 1);
  $('.viewer-next').onclick = () => openViewer(selected + 1);
  viewer.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    openViewer(selected + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  $('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });

  /* ---------- hero gradient + text splitting ---------- */
  const glCtl = KIT.gradient($('.hero-gl'));
  KIT.split($('.about-lead'));
  KIT.split($('.reveal-quote'));
  $$('[data-words], [data-fill]').forEach(el => KIT.split(el));
  $$('[data-chars]').forEach(el => KIT.split(el, 'chars'));

  /* ---------- work preview data ---------- */
  const WORK = [
    { date: '2024', role: 'ML + full stack', kind: 'Passive bot detection · 94% accuracy', href: '/projects/botcha/', demo: 'https://www.youtube.com/watch?v=o6A6sKRb26g', name: 'BOTCHA' },
    { date: '2025', role: 'Team lead · backend', kind: 'AI astronaut assistant · 500+ concurrent sessions', href: '/projects/maitri/', demo: 'https://www.youtube.com/watch?v=6490AHIMSM0', name: 'MAITRI' },
    { date: '2025', role: 'Co-founder', kind: 'EV charging payment venture · StartupTN Best Startup', href: '/projects/chargeone/', demo: null },
    { date: '2026', role: 'Concept · design · build', kind: 'Self-winding treat roller · Happy While Away hackathon', href: '/projects/cadence/', demo: 'https://cadence-roller.vercel.app/', demoLabel: 'Live site' },
  ];
  const workItems = $$('.work-list li');
  const frames = $$('.preview-frame figure');
  $('.work').style.setProperty('--n', workItems.length);
  let activeWork = -1;
  function setWork(i) {
    if (i === activeWork) return;
    frames.forEach(f => f.classList.remove('was'));
    if (activeWork >= 0) frames[activeWork].classList.add('was');
    frames.forEach((f, k) => f.classList.toggle('on', k === i));
    workItems.forEach((li, k) => li.classList.toggle('on', k === i));
    const d = WORK[i];
    $('[data-p="date"]').textContent = d.date;
    $('[data-p="role"]').textContent = d.role;
    $('[data-p="kind"]').textContent = d.kind;
    $('[data-p="frame"]').href = d.href;
    $('[data-p="case"]').href = d.href;
    const demo = $('[data-p="demo"]');
    demo.hidden = !d.demo;
    if (d.demo) demo.href = d.demo;
    demo.dataset.ytTitle = d.name || '';
    $('[data-p="demo-label"]').textContent = d.demoLabel || 'Watch demo';
    activeWork = i;
  }
  workItems.forEach((li, i) => {
    const d = WORK[i], m = document.createElement('div');
    const src = frames[i].querySelector('img').getAttribute('src');
    m.className = 'li-meta';
    m.innerHTML = `<a class="li-thumb" href="${d.href}" tabindex="-1" aria-hidden="true"><img src="${src}" alt="" loading="lazy"></a><p>${d.kind}</p><a href="${d.href}">Case study</a>` + (d.demo ? `<a href="${d.demo}" target="_blank" rel="noopener" data-yt-title="${d.name || ''}">${d.demoLabel || 'Watch demo'}</a>` : '');
    li.append(m);
  });
  setWork(0);
  workItems.forEach((li, i) => li.addEventListener('pointerenter', () => setWork(i)));
  workItems.forEach((li, i) => li.addEventListener('focusin', () => setWork(i)));

  KIT.cursor();
  KIT.transitions();
  KIT.menu();

  /* ---------- wait for libs ---------- */
  if (!window.gsap || !window.ScrollTrigger) { document.documentElement.classList.add('no-motion', 'no-intro'); return; }
  gsap.registerPlugin(ScrollTrigger);
  /* phones: the toolbar showing or hiding must not re-measure every trigger mid-scroll */
  ScrollTrigger.config({ ignoreMobileResize: true });
  const isPhone = () => innerWidth <= 900;

  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 }); // 0.1: follows the wheel closely; lower values feel floaty, like lag
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id === '#top' ? document.body : $(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : el, { duration: 1.6 });
    else el.scrollIntoView();
    history.replaceState(null, '', id);
  }));

  /* ---------- opening: counter, curtain lift, name rises ---------- */
  (function intro() {
    const html = document.documentElement;
    const heroIn = delay => {
      if (reduce) return;
      gsap.from('.hero-name .w1, .hero-name .w2', { yPercent: 110, rotate: 6, opacity: 0, duration: 1.7, ease: 'expo.out', stagger: .12, delay, transformOrigin: '0% 100%' });
      gsap.from('.hero-tag, .hero-cue', { y: 26, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: .08, delay: delay + .3 });
      gsap.from('.hero-bar', { y: 22, opacity: 0, duration: 1.2, ease: 'power3.out', delay: delay + .4 });
      gsap.from('.hero-gl', { opacity: 0, duration: 2, ease: 'power2.out', delay: Math.max(0, delay - .4) });
    };
    const el = $('.intro');
    if (!el || html.classList.contains('no-intro') || scrollY > 10) { el?.remove(); heroIn(html.classList.contains('is-entering') ? .5 : .15); return; }
    try { sessionStorage.setItem('kc-intro', '1'); } catch (e) {}
    lenis?.stop();
    const n = $('.intro-n span'), o = { v: 0 };
    gsap.timeline({ onComplete: () => { el.remove(); lenis?.start(); } })
      .to(o, { v: 100, duration: 1.5, ease: 'power3.inOut', onUpdate: () => { n.textContent = Math.round(o.v); } }, 0)
      .to('.intro-bar b', { scaleX: 1, duration: 1.5, ease: 'power3.inOut' }, 0)
      .to('.intro-top, .intro-n', { yPercent: -30, opacity: 0, duration: .6, ease: 'power2.in' }, 1.55)
      .fromTo(el, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, 1.7)
      .add(() => heroIn(0), 2.05);
  })();

  /* hero visibility for GL loop */
  ScrollTrigger.create({ trigger: '.hero-wrap', start: 'top top', end: 'bottom top', onToggle: s => glCtl.setVisible(s.isActive) });

  /* ---------- side UI ---------- */
  const pct = $('.scroll-pct span');
  const tl = $('.timeline');
  const sections = $$('main [data-label]');
  sections.forEach(s => {
    const seg = document.createElement('div'); seg.className = 'seg'; seg.innerHTML = '<i></i>'; tl.append(seg); s._seg = seg;
  });
  const label = document.createElement('span'); label.className = 'tl-label'; tl.append(label);
  function layoutTimeline() {
    const first = sections[0].offsetTop, last = $('.footer').offsetTop, total = last - first, H = tl.clientHeight, gap = 6;
    sections.forEach(s => {
      const top = (s.offsetTop - first) / total * H, h = s.offsetHeight / total * H;
      Object.assign(s._seg.style, { top: top + 'px', height: Math.max(4, h - gap) + 'px' });
    });
  }
  function updateUI() {
    if (isPhone()) return;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    pct.textContent = Math.round(y / max * 100);
    document.body.classList.toggle('show-ui', y > innerHeight * 3.4 && y < $('.footer').offsetTop - innerHeight * .5);
    const mid = y + innerHeight / 2;
    let cur = sections[0];
    sections.forEach(s => {
      const p = clamp(0, 1, (mid - s.offsetTop) / s.offsetHeight);
      s._seg.firstChild.style.height = p * 100 + '%';
      if (mid >= s.offsetTop) cur = s;
    });
    label.textContent = cur.dataset.label;
    const seg = cur._seg, p = clamp(0, 1, (mid - cur.offsetTop) / cur.offsetHeight);
    label.style.top = seg.offsetTop + p * seg.offsetHeight + 'px';
    const c = $('.contact');
    document.body.classList.toggle('on-light', mid > c.offsetTop + innerHeight * .4 && mid < c.offsetTop + c.offsetHeight);
  }
  ScrollTrigger.addEventListener('refresh', () => { layoutTimeline(); updateUI(); });
  (lenis ? lenis.on.bind(lenis, 'scroll') : f => addEventListener('scroll', f, { passive: true }))(updateUI);

  /* ---------- field notes: a depth corridor ----------
     The photographs wait in the distance, alternating left and right. Scrolling flies the camera through them:
     each one swings to the centre as it arrives, sharpens into colour, then slides past the viewer. Same engine on
     phones, with a narrower lane and shorter spacing. */
  function corridor(phone) {
    document.body.classList.toggle('m-flow', phone);
    document.body.classList.add('g-depth');
    const cards = $$('.ring button');
    const N = cards.length, INTRO = 2.6;
    const stage = $('.ring-stage'), tilt = $('.ring-tilt'), hud = $('.orbit-hud');
    const hudN = $('.orbit-count b'), hudT = $('.orbit-title span'), hudC = $('.orbit-cap'), meter = $('.orbit-meter b');
    let target = -INTRO, current = -INTRO, front = -1, mx = 0, my = 0, smx = 0, smy = 0, FORM = .2, inView = false, idle = 0;
    const imgs = cards.map(c => c.querySelector('img'));
    /* phones follow the finger closely; desktop keeps the long glide */
    const EASE = phone ? .16 : .075;
    const setFront = i => {
      if (i === front) return;
      front = i;
      cards.forEach((c, k) => c.classList.toggle('front', k === i));
      hudN.textContent = String(i + 1).padStart(2, '0');
      gsap.timeline()
        .to(hudT, { yPercent: -110, duration: .25, ease: 'power2.in' })
        .add(() => { hudT.textContent = PHOTOS[i][1]; hudC.textContent = PHOTOS[i][2]; })
        .fromTo(hudT, { yPercent: 110 }, { yPercent: 0, duration: .55, ease: 'power3.out' })
        .fromTo(hudC, { autoAlpha: 0, y: 8 }, { autoAlpha: .65, y: 0, duration: .5, ease: 'power2.out' }, '<');
    };
    const render = () => {
      if (!inView) return;
      /* settled: nothing moves, so skip the frame entirely */
      if (Math.abs(target - current) < .0005 && Math.abs(mx - smx) < .0005 && Math.abs(my - smy) < .0005) { if (++idle > 2) return; } else idle = 0;
      current += (target - current) * EASE;
      smx += (mx - smx) * .05; smy += (my - smy) * .05;
      const vel = clamp(-1.5, 1.5, target - current);
      const W = innerWidth, H = innerHeight;
      const D = phone ? 620 : 900, spread = phone ? W * .46 : W * .26;
      stage.style.perspectiveOrigin = `${(50 + smx * 10).toFixed(2)}% ${(45 + smy * 10).toFixed(2)}%`;
      tilt.style.transform = `rotateZ(${(vel * -2.2).toFixed(2)}deg)`;
      cards.forEach((c, i) => {
        const r = i - current, side = i % 2 ? 1 : -1, ar = Math.abs(r);
        const x = side * spread * Math.min(ar, 1.4) * (r < 0 ? 2.1 : 1);
        const y = (r > 0 ? -1 : .6) * Math.min(ar, 2) * H * (phone ? .07 : .04);
        const z = -r * D * (r < 0 ? .8 : 1);
        const ry = clamp(-1, 1, r) * side * -16;
        const rz = side * vel * 3 * Math.min(ar, 1);
        const op = r < 0 ? clamp(0, 1, 1 + (r + .25) * 2.6) : clamp(0, 1, 1 - (r - 3.4) * 1.1);
        c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        const d = clamp(0, 1, 1 - ar * .42);
        /* phones dim with opacity (composited); a per-frame filter repaints every photograph */
        if (phone) imgs[i].style.opacity = (.34 + d * .66).toFixed(3);
        else c.style.setProperty('--d', d.toFixed(3));
        c.style.opacity = op.toFixed(3);
        c.style.zIndex = 1000 - Math.round(r * 10);
        c.style.pointerEvents = op < .15 ? 'none' : '';
      });
      if (current > -.5) setFront(clamp(0, N - 1, Math.round(current)));
      hud.style.opacity = clamp(0, 1, (current + .6) / .6).toFixed(3);
    };
    const pin = $('.gallery-pin');
    const onMove = e => { const r = pin.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; };
    if (!phone) pin.addEventListener('pointermove', onMove);
    const apply = p => {
      const q = clamp(0, 1, (p - FORM) / (1 - FORM));
      target = p < FORM ? -INTRO + INTRO * (p / FORM) : q * (N - 1);
      meter.style.transform = `scaleX(${q})`;
    };
    const vis = ScrollTrigger.create({ trigger: '.gallery', start: 'top bottom', end: 'bottom top', onToggle: s => { inView = s.isActive; idle = 0; } });
    const st = ScrollTrigger.create({
      trigger: '.gallery', start: 'top top', end: 'bottom bottom',
      onUpdate: s => apply(s.progress),
      onRefresh: s => { FORM = innerHeight * (phone ? 1.2 : 1.4) / Math.max(1, s.end - s.start); apply(s.progress); },
      /* snapping fights touch momentum on phones, so it is desktop only */
      snap: phone ? false : {
        snapTo: v => {
          if (v < FORM * .9) return v; // let the arrival play out
          if (v <= FORM) return FORM;
          const k = Math.round((v - FORM) / (1 - FORM) * (N - 1));
          return FORM + k * (1 - FORM) / (N - 1);
        },
        duration: { min: .35, max: .9 }, delay: .1, ease: 'power3.inOut',
      },
    });
    window.__orbitClick = i => {
      if (i === front && Math.abs(current - i) < .3) return openViewer(i);
      const y = st.start + (st.end - st.start) * (FORM + (1 - FORM) * i / (N - 1));
      lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo(0, y);
    };
    gsap.ticker.add(render);
    return () => {
      gsap.ticker.remove(render);
      vis.kill();
      imgs.forEach(im => im.style.removeProperty('opacity'));
      pin.removeEventListener('pointermove', onMove);
      window.__orbitClick = null;
      document.body.classList.remove('m-flow', 'g-depth');
      cards.forEach(c => { c.removeAttribute('style'); c.classList.remove('front'); });
      tilt.removeAttribute('style'); hud.removeAttribute('style'); stage.removeAttribute('style');
    };
  }

  /* ---------- field notes on phones: a native swipe carousel ----------
     The browser scrolls and snaps it on the compositor; focus and parallax come from CSS scroll-driven
     animations (v3.css). JavaScript only updates the caption when a new photograph settles in the centre. */
  /* ---------- field notes as a WebGL helix (helix.js), loaded when the gallery comes near ----------
     Falls back to the DOM gallery (corridor on desktop, swipe strip on phones) without WebGL or if the
     module fails. Reduced motion never reaches here: it keeps the static grid. */
  const webglOK = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  function helixOr(fallback, mode) {
    if (!webglOK) return fallback();
    const body = document.body, cls = ['g-helix', mode === 'touch' ? 'g-helix-touch' : 'g-helix-scroll'];
    body.classList.add(...cls);
    const gallery = $('.gallery'), pin = $('.gallery-pin');
    const hudN = $('.orbit-count b'), hudT = $('.orbit-title span'), hudC = $('.orbit-cap'), meter = $('.orbit-meter b');
    const hint = $('.orbit-meter span'), hintText = hint.textContent;
    hint.textContent = mode === 'touch' ? 'Drag to turn · Tap to open' : 'Scroll to turn · Click to open';
    let api = null, dead = false, stopFallback = null;
    const front = i => {
      hudN.textContent = String(i + 1).padStart(2, '0');
      gsap.timeline()
        .to([hudT, hudC], { opacity: 0, y: -6, duration: .15, ease: 'power2.in', overwrite: true })
        .add(() => { hudT.textContent = PHOTOS[i][1]; hudC.textContent = PHOTOS[i][2]; })
        .to(hudT, { opacity: 1, y: 0, duration: .4, ease: 'power3.out' })
        .to(hudC, { opacity: .65, y: 0, duration: .4, ease: 'power3.out' }, '<.05');
    };
    const mount = () => import('/helix.js').then(m => {
      if (dead) return;
      api = m.mountHelix({
        pin, section: gallery, mode, lenis,
        photos: PHOTOS.map(([id, title, caption]) => ({ src: `/assets/archive/${id}.jpg`, small: `/assets/archive/${id}-small.jpg`, title, caption })),
        onFront: front,
        onProgress: f => { meter.style.transform = `scaleX(${f.toFixed(4)})`; },
      });
      window.__orbitClick = i => api.open(i);
    }).catch(err => {
      if (dead) return;
      console.warn('Helix unavailable, using the DOM gallery.', err);
      body.classList.remove(...cls);
      hint.textContent = hintText;
      stopFallback = fallback();
      ScrollTrigger.refresh();
    });
    /* load the module and textures a screen or so before the gallery arrives */
    /* start the helix in idle time soon after load (shader, textures, renderer), so none of that work
       lands mid-scroll; the observer is the backstop if the visitor races down before the page is idle */
    let started = false;
    const start = () => { if (started || dead) return; started = true; near.disconnect(); mount(); };
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: '150% 0px' });
    near.observe(gallery);
    const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 1500));
    if (document.readyState === 'complete') setTimeout(whenIdle, 600); else addEventListener('load', () => setTimeout(whenIdle, 600), { once: true });
    return () => {
      dead = true;
      near.disconnect();
      api?.destroy();
      stopFallback?.();
      window.__orbitClick = null;
      body.classList.remove(...cls);
      hint.textContent = hintText;
      gsap.set([hudT, hudC], { clearProps: 'all' });
      meter.style.removeProperty('transform');
    };
  }

  function swipe() {
    document.body.classList.add('m-swipe');
    const strip = $('.ring'), cards = $$('.ring button');
    const hudN = $('.orbit-count b'), hudT = $('.orbit-title span'), hudC = $('.orbit-cap'), meter = $('.orbit-meter b');
    let front = -1, raf = 0;
    const hint = $('.orbit-meter span'), hintText = hint.textContent;
    hint.textContent = 'Swipe · Tap to open';
    const setFront = i => {
      if (i === front) return;
      front = i;
      cards.forEach((c, k) => c.classList.toggle('front', k === i));
      hudN.textContent = String(i + 1).padStart(2, '0');
      gsap.timeline()
        .to([hudT, hudC], { opacity: 0, y: -6, duration: .15, ease: 'power2.in' })
        .add(() => { hudT.textContent = PHOTOS[i][1]; hudC.textContent = PHOTOS[i][2]; })
        .to(hudT, { opacity: 1, y: 0, duration: .35, ease: 'power3.out' })
        .to(hudC, { opacity: .65, y: 0, duration: .35, ease: 'power3.out' }, '<.04');
    };
    /* the card nearest the centre is the one on show; meter follows the strip */
    const sync = () => {
      raf = 0;
      const max = strip.scrollWidth - strip.clientWidth;
      meter.style.transform = `scaleX(${max > 0 ? strip.scrollLeft / max : 0})`;
      const mid = strip.scrollLeft + strip.clientWidth / 2;
      let best = 0, bd = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = k; } });
      setFront(best);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sync); };
    strip.addEventListener('scroll', onScroll, { passive: true });
    sync();
    window.__orbitClick = i => {
      if (i === front) return openViewer(i);
      const c = cards[i];
      strip.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - strip.clientWidth / 2, behavior: 'smooth' });
    };
    return () => {
      strip.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      window.__orbitClick = null;
      document.body.classList.remove('m-swipe');
      hint.textContent = hintText;
      cards.forEach(c => c.classList.remove('front'));
      gsap.set([hudT, hudC], { clearProps: 'all' });
      meter.style.removeProperty('transform');
    };
  }

  const mm = gsap.matchMedia();

  /* ---------- every width, motion allowed: text reveals ---------- */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    /* blur filters on dozens of words are too heavy for phone GPUs: opacity only there */
    const blur = px => (isPhone() ? {} : { filter: `blur(${px}px)` });
    /* about lead: words resolve out of blur */
    gsap.fromTo('.about-lead .wd', { opacity: .12, ...blur(10) }, {
      opacity: 1, ...blur(0), ease: 'none', stagger: { each: .04 },
      scrollTrigger: { trigger: '.about-lead', start: 'top 80%', end: 'bottom 48%', scrub: .5 },
    });
    /* fill: words brighten as the line passes the reading point */
    $$('[data-fill]').forEach(el => gsap.fromTo($$('.wd', el), { opacity: .13 }, {
      opacity: 1, ease: 'none', stagger: .05,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: .6 },
    }));
    /* words: rise out of blur once */
    $$('[data-words]').forEach(el => gsap.from($$('.wd', el), {
      yPercent: 60, opacity: 0, ...blur(6), duration: .9, ease: 'power3.out', stagger: .025,
      scrollTrigger: { trigger: el, start: 'top 86%' },
    }));
    /* chars: rise from a mask */
    $$('[data-chars]').forEach(el => gsap.from($$('.ch', el), {
      yPercent: 115, rotate: 8, duration: 1.2, ease: 'expo.out', stagger: .035,
      scrollTrigger: { trigger: el, start: 'top 88%' },
    }));
    $$('.caps-link').forEach(el => gsap.from(el, {
      y: 30, opacity: 0, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%' },
    }));
    /* skills accordion rows slide in */
    gsap.from('.skills-right details', {
      y: 40, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08,
      scrollTrigger: { trigger: '.skills-right', start: 'top 80%' },
    });
    /* contact: paper circle grows from the top edge; photograph unmasks */
    gsap.fromTo('.contact-bg', { clipPath: 'circle(0% at 50% 0%)' }, {
      clipPath: 'circle(150% at 50% 0%)', ease: 'power2.in',
      scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top top', scrub: true },
    });
    gsap.from('.contact-links a', {
      yPercent: 100, opacity: 0, duration: .9, ease: 'power3.out', stagger: .06,
      scrollTrigger: { trigger: '.contact-links', start: 'top 92%' },
    });
    /* footer name lifts in */
    gsap.from('.foot-name span', {
      yPercent: 70, rotate: 4, stagger: .08, ease: 'none',
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
    });
  });

  /* ---------- desktop ---------- */
  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    /* hero: name splits, the photograph grows to full bleed while the gradient drains to monochrome */
    /* photo starts fully clipped: nothing shows until the visitor scrolls */
    const rv = { x: 50, y: 50 };
    const reveal = $('.reveal');
    const clip = () => { reveal.style.clipPath = `inset(${rv.y}% ${rv.x}% ${rv.y}% ${rv.x}%)`; };
    clip();
    const nameEl = $('.hero-name');
    const hero = gsap.timeline({ scrollTrigger: {
      trigger: '.hero-wrap', start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: s => glCtl.setMono(clamp(0, 1, (s.progress - .12) / .35)),
    } });
    hero
      .fromTo('.hero-tag, .hero-bar, .hero-cue', { autoAlpha: 1 }, { autoAlpha: 0, duration: .12, ease: 'none', immediateRender: false }, 0)
      .to(nameEl, { y: () => -(innerHeight / 2 - nameEl.offsetHeight / 2 - parseFloat(getComputedStyle(nameEl).bottom)), duration: .2, ease: 'power2.out' }, 0)
      .to(rv, { x: 47.5, y: 47.5, duration: .1, ease: 'power2.out', onUpdate: clip }, 0)
      .to(rv, { x: 46.6, duration: .1, ease: 'none', onUpdate: clip }, .1)
      .to(rv, { x: 24, y: 24, duration: .3, ease: 'power2.in', onUpdate: clip }, .2)
      .to('.hero-name .w1', { xPercent: -55, duration: .5, ease: 'none' }, .2)
      .to('.hero-name .w2', { xPercent: 55, duration: .5, ease: 'none' }, .2)
      .to(nameEl, { opacity: .55, duration: .3, ease: 'none' }, .3)
      .to(rv, { x: 0, y: 0, duration: .25, ease: 'power3.inOut', onUpdate: clip }, .5)
      .to(nameEl, { opacity: 0, duration: .1, ease: 'none' }, .6)
      .fromTo('.reveal img', { scale: 1.25 }, { scale: 1, duration: .75, ease: 'none' }, .2)
      .fromTo('.reveal-quote', { autoAlpha: 0 }, { autoAlpha: 1, duration: .01, ease: 'none' }, .74)
      .fromTo('.reveal-quote .wd', { yPercent: 80, opacity: 0, filter: 'blur(10px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: .1, stagger: .014, ease: 'power2.out' }, .74)
      .to('.reveal-quote', { autoAlpha: 0, duration: .06, ease: 'none' }, .94);
    clip();

    /* about: portrait comes into focus */
    gsap.fromTo('.about-photo img', { filter: 'blur(22px) grayscale(1) sepia(.08) contrast(1.08) saturate(.9) brightness(.7)', scale: 1.15 }, {
      filter: 'blur(0px) grayscale(.3) sepia(.08) contrast(1.08) saturate(.9) brightness(.9)', scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'top top', scrub: true },
    });

    /* work: list scrolls through a fixed reading line, items bow away from the active one */
    const list = $('.work-list');
    const n = workItems.length;
    /* previews: a row of angled panels in perspective. Every panel keeps the same tilt; scrolling carries
       the row sideways, so the current project arrives at the front and the next ones wait further back. */
    const workEl = $('.work'), stageFrame = $('.preview-frame');
    workEl.classList.add('w-persp');
    const TILT = 24;
    const layoutPanels = f => {
      const W = stageFrame.offsetWidth;
      frames.forEach((fig, i) => {
        const r = i - f;
        /* waiting panels step back and to the right; a passed panel slides left toward the viewer and fades */
        const x = r < 0 ? r * W * .42 : r * W * .62;
        const z = r < 0 ? -r * 60 : -r * 520;
        const op = r < 0 ? clamp(0, 1, 1 + (r + .45) * 2.4) : clamp(0, 1, 2.9 - r);
        fig.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${TILT}deg)`;
        fig.style.opacity = op.toFixed(3);
        fig.style.visibility = op < .01 ? 'hidden' : '';
      });
    };
    const layoutWork = progress => {
      const f = progress * (n - 1);
      const rowH = workItems[0].offsetHeight;
      gsap.set(list, { y: innerHeight / 2 - rowH / 2 - list.offsetTop - f * rowH });
      workItems.forEach((li, i) => gsap.set(li, { x: Math.round(Math.abs(i - f) * 26 + Math.pow(i - f, 2) * 2) }));
      layoutPanels(f);
      setWork(Math.round(f));
    };
    ScrollTrigger.create({
      trigger: '.work', start: 'top top', end: 'bottom bottom',
      onUpdate: s => layoutWork(s.progress),
      onRefresh: s => layoutWork(s.progress),
    });
    const path = $('.ribbon path');
    const len = path.getTotalLength();
    gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: '.work', start: 'top bottom', end: 'bottom bottom', scrub: true },
    });
    gsap.from('.preview', {
      x: 80, opacity: 0, rotateY: -14, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: '.work', start: 'top 40%' },
    });
    /* preview frame tilts toward the pointer, the photograph slides the other way */
    const frame = $('.preview-frame');
    const tiltTo = gsap.quickTo(frame, 'rotationY', { duration: .7, ease: 'power3.out' });
    const tiltX = gsap.quickTo(frame, 'rotationX', { duration: .7, ease: 'power3.out' });
    const onFrame = e => {
      const r = frame.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
      tiltTo(dx * 14); tiltX(-dy * 10);
      gsap.to('.preview-frame img', { x: -dx * 14, y: -dy * 10, duration: .7, ease: 'power3.out', overwrite: 'auto' });
    };
    const offFrame = () => { tiltTo(0); tiltX(0); gsap.to('.preview-frame img', { x: 0, y: 0, duration: .9, ease: 'power3.out' }); };
    frame.addEventListener('pointermove', onFrame);
    frame.addEventListener('pointerleave', offFrame);

    /* statement words drift up slightly while they fill */
    gsap.from('.statement-text', { y: 80, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'center center', scrub: true } });

    /* skills arrow turns as it passes */
    gsap.fromTo('.arrow', { rotate: -90 }, {
      rotate: 0, ease: 'none',
      scrollTrigger: { trigger: '.arrow', start: 'top bottom', end: 'bottom 40%', scrub: true },
    });

    /* awards rows rise in turn */
    gsap.from('.award-rows li', {
      y: 50, opacity: 0, duration: .9, ease: 'power3.out', stagger: .07,
      scrollTrigger: { trigger: '.award-rows', start: 'top 82%' },
    });

    const stopOrbit = helixOr(() => corridor(false), 'scroll');
    return () => {
      stopOrbit();
      workEl.classList.remove('w-persp');
      frames.forEach(fig => fig.removeAttribute('style'));
      frame.removeEventListener('pointermove', onFrame);
      frame.removeEventListener('pointerleave', offFrame);
    };
  });

  /* ---------- phone: a different set of moves, built for thumbs ---------- */
  mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    /* hero drifts up and drains to monochrome as it leaves */
    gsap.to('.hero-name', {
      yPercent: -45, opacity: .15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => glCtl.setMono(s.progress * .9) },
    });
    gsap.to('.hero-tag, .hero-cue', { y: -60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '40% top', scrub: true } });

    /* about portrait: the frame opens like a shutter, the photograph settles and gains colour */
    gsap.fromTo('.about-photo', { clipPath: 'inset(16% 12% 16% 12% round 0px 0px 0px 24vw)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 38vw)', ease: 'none',
      scrollTrigger: { trigger: '.about-photo', start: 'top 95%', end: 'top 10%', scrub: true },
    });
    gsap.fromTo('.about-photo img', { scale: 1.4, filter: 'grayscale(1) contrast(1.1) brightness(.65)' }, {
      scale: 1, filter: 'grayscale(.3) sepia(.08) contrast(1.08) saturate(.9) brightness(.9)', ease: 'none',
      scrollTrigger: { trigger: '.about-photo', start: 'top 95%', end: 'bottom 60%', scrub: true },
    });

    /* projects: names skew in from the right, thumbnails wipe open */
    workItems.forEach(li => {
      const a = li.querySelector(':scope > a'), th = li.querySelector('.li-thumb');
      gsap.from(a, { xPercent: 22, skewX: -10, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 88%' } });
      gsap.fromTo(th, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: th, start: 'top 95%', end: 'top 55%', scrub: true } });
      gsap.fromTo(th.firstElementChild, { scale: 1.35, xPercent: -8 }, { scale: 1, xPercent: 0, ease: 'none', scrollTrigger: { trigger: th, start: 'top 95%', end: 'bottom 40%', scrub: true } });
      gsap.from(li.querySelectorAll('.li-meta > p, .li-meta > a:not(.li-thumb)'), { y: 20, opacity: 0, duration: .7, ease: 'power3.out', stagger: .06, scrollTrigger: { trigger: th, start: 'center 80%' } });
    });

    /* awards rows arrive from alternate sides */
    $$('.award-rows li').forEach((li, i) => gsap.from(li, {
      x: i % 2 ? 70 : -70, opacity: 0, duration: 1, ease: 'expo.out',
      scrollTrigger: { trigger: li, start: 'top 94%' },
    }));

    return helixOr(swipe, 'touch');
  });

  /* refresh once fonts settle so measured offsets are right */
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
