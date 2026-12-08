/* Kiran C — shared motion kit: pointer-reactive WebGL gradient, cursor, text splitting, page transitions.
   Loaded before v3.js / case.js on every page. No dependencies. */
window.KIT = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  /* ---------- WebGL gradient that reacts to the pointer ----------
     m: pointer in uv space (0..1, y up); e: pointer energy (speed, 0..1);
     k: monochrome amount, used for the hero -> photograph handoff. */
  function gradient(c, opt = {}) {
    const none = { setVisible() {}, setMono() {} };
    if (!c) return none;
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return none;
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;
      uniform vec2 r;uniform float t;uniform vec2 m;uniform float e;uniform float k;uniform vec3 hi;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
      void main(){
        vec2 uv=gl_FragCoord.xy/r;float ar=r.x/r.y;
        vec2 q=vec2(uv.x*ar,uv.y);
        vec2 mp=vec2(m.x*ar,m.y);
        vec2 dp=q-mp;float fall=exp(-dot(dp,dp)*(4.5-e*1.5));
        float ang=fall*(.9+e*2.6);
        q=mp+mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*dp;
        q+=normalize(dp+1e-4)*fall*(.05+e*.16);
        float tt=t*.045;
        float w=fbm(vec2(q.x*1.6+tt,q.y*.35-tt*.6));
        float curtain=fbm(vec2(q.x*1.25+w*1.6-tt,tt*.5+q.y*.25));
        float glow=smoothstep(.05,1.,uv.y+.25*curtain-.15+fall*.35);
        vec3 deep=vec3(.04,.035,.035);
        vec3 red=vec3(.9,.13,.09);
        vec3 vio=vec3(.28,.1,.25);
        vec3 col=mix(deep,red,smoothstep(.25,.75,curtain)*glow);
        col=mix(col,hi,smoothstep(.6,.95,curtain*glow+uv.y*.15)*.8);
        col=mix(col,vio,smoothstep(.55,.9,w)*(1.-uv.y)*.5*smoothstep(.6,1.,uv.x));
        col*=mix(.25,1.,smoothstep(0.,.75,uv.y+.1*w+fall*.4));
        col+=mix(red,hi,.55)*fall*(.16+e*.42)*smoothstep(.0,.6,curtain+.2);
        float l=dot(col,vec3(.299,.587,.114));
        col=mix(col,vec3(l*1.08),k);
        col*=1.-k*.35;
        col+=(h(gl_FragCoord.xy+t)-.5)*.035;
        gl_FragColor=vec4(col,1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return none;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = name => gl.getUniformLocation(pr, name);
    const uR = U('r'), uT = U('t'), uM = U('m'), uE = U('e'), uK = U('k'), uH = U('hi');
    const hi = opt.highlight || [1, .42, .22];
    gl.uniform3f(uH, hi[0], hi[1], hi[2]);

    /* pointer: real input when present, a slow drift when idle or on touch screens */
    const ptr = { x: .62, y: .7 }, sm = { x: .62, y: .7 };
    let energy = 0, lastMove = -1e9, mono = 0;
    const onMove = (x, y) => {
      const r = c.getBoundingClientRect();
      ptr.x = (x - r.left) / r.width; ptr.y = 1 - (y - r.top) / r.height;
      lastMove = performance.now();
    };
    addEventListener('pointermove', e => onMove(e.clientX, e.clientY), { passive: true });
    addEventListener('touchmove', e => { const t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); }, { passive: true });

    const size = () => {
      const d = Math.min(devicePixelRatio, 1.5) * .5; // half resolution: the image is soft by design
      c.width = Math.max(2, Math.round(c.clientWidth * d)); c.height = Math.max(2, Math.round(c.clientHeight * d));
      gl.viewport(0, 0, c.width, c.height);
    };
    size(); addEventListener('resize', size);
    let visible = true, raf = 0;
    const t0 = performance.now();
    const frame = now => {
      const s = (now - t0) / 1000;
      const idle = now - lastMove > 2200;
      const tx = idle ? .5 + Math.sin(s * .31) * .3 + Math.sin(s * .13) * .08 : ptr.x;
      const ty = idle ? .62 + Math.cos(s * .23) * .22 : ptr.y;
      const px = sm.x, py = sm.y;
      sm.x += (tx - sm.x) * (idle ? .02 : .07); sm.y += (ty - sm.y) * (idle ? .02 : .07);
      const v = Math.hypot(sm.x - px, sm.y - py);
      energy += (Math.min(1, v * 38) - energy) * .06;
      gl.uniform2f(uR, c.width, c.height);
      gl.uniform1f(uT, reduce ? 20 : s + 20);
      gl.uniform2f(uM, sm.x, sm.y);
      gl.uniform1f(uE, energy);
      gl.uniform1f(uK, mono);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return {
      setVisible(v) { if (v === visible) return; visible = v; cancelAnimationFrame(raf); if (v) raf = requestAnimationFrame(frame); },
      setMono(v) { mono = v; if (reduce) requestAnimationFrame(frame); },
    };
  }

  /* ---------- split text into words (.wd) or words + characters (.ch) ---------- */
  function split(el, mode = 'words') {
    if (!el || el.dataset.splitDone) return el;
    el.dataset.splitDone = '1';
    if (!el.getAttribute('aria-label') && mode === 'chars') el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span');
            w.className = 'wd';
            if (mode === 'chars') {
              w.setAttribute('aria-hidden', 'true');
              [...part].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.append(s); });
            } else w.textContent = part;
            frag.append(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
      });
    };
    walk(el);
    return el;
  }

  /* ---------- cursor with labels + magnetic targets (fine pointers only) ---------- */
  function cursor() {
    if (!fine || reduce) return;
    let cur = document.querySelector('.cursor');
    if (!cur) { cur = document.createElement('div'); cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span></span>'; document.body.append(cur); }
    const dot = cur.firstElementChild;
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; document.body.classList.add('has-cursor'); }, { passive: true });
    document.addEventListener('pointerleave', () => document.body.classList.remove('has-cursor'));
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      cur.classList.toggle('on', !!t);
      dot.textContent = t ? t.dataset.cursor : '';
    });
    const loop = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); };
    loop();
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * .28}px,${dy * .36}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- page transitions: a two-tone curtain between pages ----------
     The head script adds .is-entering when the previous page left through the curtain. */
  function transitions() {
    const html = document.documentElement;
    const enter = () => requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('entered')));
    if (html.classList.contains('is-entering')) enter();
    try { sessionStorage.removeItem('kc-nav'); } catch (e) {}
    addEventListener('pageshow', e => { if (e.persisted) { html.classList.remove('is-leaving'); html.classList.add('is-entering', 'entered'); } });
    if (reduce) return;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || /\.(pdf|jpe?g|png|webp)$/i.test(url.pathname)) return;
      if (url.pathname === location.pathname) return; // in-page anchors scroll instead
      e.preventDefault();
      try { sessionStorage.setItem('kc-nav', '1'); } catch (err) {}
      html.classList.remove('is-entering', 'entered');
      html.classList.add('is-leaving');
      setTimeout(() => { location.href = url.href; }, 720);
    });
  }

  /* ---------- count up a number inside an element, keeping prefix/suffix ---------- */
  function counter(el) {
    const m = el.textContent.match(/^(\D*)([\d.,]+)(.*)$/);
    if (!m) return null;
    const dec = (m[2].split('.')[1] || '').length, to = parseFloat(m[2].replace(/,/g, ''));
    const o = { v: 0 };
    const grouped = m[2].includes(',');
    const fmt = v => (grouped ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec));
    const draw = () => { el.textContent = m[1] + fmt(o.v) + m[3]; };
    return { o, to, draw };
  }

  /* ---------- phone menu: a full-screen sheet that opens from the button ---------- */
  function menu() {
    const btn = document.querySelector('.m-menu-btn'), sheet = document.querySelector('.m-menu');
    if (!btn || !sheet) return;
    [...sheet.querySelectorAll('.m-menu-links a')].forEach((a, i) => a.style.setProperty('--i', i));
    const set = open => {
      btn.setAttribute('aria-expanded', open);
      btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
      document.documentElement.classList.toggle('menu-open', open);
      if (open) { sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('open')); window.__lenis?.stop(); }
      else { sheet.classList.remove('open'); window.__lenis?.start(); setTimeout(() => { if (!sheet.classList.contains('open')) sheet.hidden = true; }, reduce ? 0 : 700); }
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    sheet.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
    const show = () => document.body.classList.toggle('m-btn-on', scrollY > innerHeight * .6);
    addEventListener('scroll', show, { passive: true }); show();
  }

  /* ---------- YouTube demos play in place, in the site's own player (player.js, loaded on first use) ---------- */
  const ytId = href => { try { const u = new URL(href, location.href); if (/(^|\.)youtube\.com$/.test(u.hostname) && u.pathname === '/watch') return u.searchParams.get('v'); if (u.hostname === 'youtu.be') return u.pathname.slice(1); } catch (e) {} return null; };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.classList.contains('yt-out') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = ytId(a.href);
    if (!id) return;
    e.preventDefault();
    import('/player.js').then(m => m.open(id, a)).catch(() => window.open(a.href, '_blank', 'noopener'));
  });
  /* warm the module while the pointer heads for a demo link */
  document.addEventListener('pointerover', e => { const a = e.target.closest?.('a[href]'); if (a && ytId(a.href)) import('/player.js').catch(() => {}); }, { passive: true });

  return { reduce, fine, gradient, split, cursor, transitions, counter, menu };
})();
