/* Kiran C — Field notes as an infinite 3D helix. Three.js (vendored r170), no other dependencies.

   mountHelix({ pin, section, photos, mode, lenis, onFront, onProgress }) -> destroy()
     pin       element the canvas fills (the gallery's sticky stage)
     section   element whose scroll drives the helix in 'scroll' mode
     photos    [{ src, small, title, caption }]
     mode      'scroll' : page scroll turns the helix (desktop, tablet)
               'touch'  : horizontal drag turns it, with momentum (phones)
     onFront   (i) called when a different photograph reaches the front
     onProgress(f) 0..1 position within one loop of the set

   The photographs sit on an invisible cylinder, one step up and one step around per print. The set is
   repeated twice around the spiral and every print's place is computed modulo the loop, so the helix
   never resets: a print leaving the top is already fading in at the bottom, out of sight. */
import * as THREE from '/vendor/three.module.min.js';

const VERT = /* glsl */`
uniform float uVel, uRad;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = position;
  /* each print follows the cylinder's arc, so the helix reads as one curved surface */
  float a = p.x / uRad;
  p.x = uRad * sin(a);
  p.z += uRad * (cos(a) - 1.);
  /* velocity: the print bows like paper in a draught, strongest across its middle */
  float bow = sin(uv.x * 3.14159);
  p.z -= bow * uVel * .32;
  p.y += bow * uVel * .05;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uMap;
uniform vec2 uCover, uOffset;
uniform float uLight, uColor, uVel, uAlpha, uLoaded, uTime;
uniform vec3 uBg;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv * uCover + uOffset;            /* object-fit: cover */
  float s = uVel * .012;                       /* a little chromatic drag when moving fast */
  vec3 col = vec3(texture2D(uMap, uv + vec2(s, 0.)).r, texture2D(uMap, uv).g, texture2D(uMap, uv - vec2(s, 0.)).b);
  /* site grade: colour restrained away from the front, a faint warm cast */
  float l = dot(col, vec3(.2126, .7152, .0722));
  col = mix(vec3(l), col, uColor);
  col *= mix(vec3(1.), vec3(1.05, .97, .92), (1. - uColor) * .8);
  col = (col - .18) * 1.05 + .18;
  /* depth: prints turned away sink into the room; the back of a print is darker still */
  float light = uLight * (gl_FrontFacing ? 1. : .45);
  col = mix(uBg, col, light);
  col = mix(uBg, col, uLoaded);
  /* analog grain */
  col += (h(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .022 * light;
  gl_FragColor = vec4(col, uAlpha);
  #include <colorspace_fragment>
}`;

const clamp = (a, b, v) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function mountHelix({ pin, section, photos, mode = 'scroll', lenis = null, onFront = () => {}, onProgress = () => {} }) {
  const touch = mode === 'touch';
  const fine = matchMedia('(pointer: fine)').matches;
  const N = photos.length, M = N * 2, LOOP = M;
  const off = [];   // cleanup callbacks
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };

  /* ---------- renderer ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'hx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  pin.insertBefore(canvas, pin.querySelector('.orbit-hud'));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 80);
  const helix = new THREE.Group();
  helix.rotation.z = -.07;
  scene.add(helix);

  /* ---------- prints ---------- */
  const PW = 1.6, PH = PW / 1.5;
  const geo = new THREE.PlaneGeometry(PW, PH, touch ? 16 : 32, touch ? 4 : 8);
  const bg = new THREE.Color('#0e0606');   // burgundy-black the prints sink into
  const blank = new THREE.DataTexture(new Uint8Array([14, 6, 6, 255]), 1, 1);
  blank.needsUpdate = true;
  const items = [];
  for (let k = 0; k < M; k++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true,
      uniforms: {
        uMap: { value: blank }, uCover: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2() },
        uLight: { value: 1 }, uColor: { value: 1 }, uVel: { value: 0 }, uAlpha: { value: 1 }, uLoaded: { value: 0 }, uTime: { value: 0 },
        uBg: { value: bg }, uRad: { value: 2.7 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { k, p: k % N, hover: 0, s: 0 };
    helix.add(mesh);
    items.push(mesh);
  }

  /* ---------- textures: decoded off the main thread, uploaded to the GPU in idle time ----------
     createImageBitmap decodes (and flips) on a worker thread, so the upload is a plain copy. Uploads run
     one per idle slot, normally while the visitor is still far above the gallery, never mid-frame. */
  const textures = new Array(N).fill(null), aspect = new Array(N).fill(1.5);
  const pendingUpload = [];
  let disposed = false, pumping = false;
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 60);
  const pump = () => {
    if (pumping || disposed || !pendingUpload.length) return;
    pumping = true;
    idle(() => {
      pumping = false;
      if (disposed) return;
      const p = pendingUpload.shift();
      renderer.initTexture(textures[p]);
      applyTexture(p);
      pump();
    });
  };
  const addTexture = (p, image, flipped) => {
    if (disposed) { image.close?.(); return; }
    const tex = new THREE.Texture(image);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = !flipped;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    textures[p] = tex;
    aspect[p] = image.width / image.height;
    pendingUpload.push(p);
    pump();
  };
  const viaImage = (p, src) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.src = src;
    img.decode().then(() => addTexture(p, img, false)).catch(() => {});
  };
  photos.forEach((ph, p) => {
    const src = touch ? ph.small : ph.src;
    if (!window.createImageBitmap) return viaImage(p, src);
    fetch(src).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY' }))
      .then(bmp => addTexture(p, bmp, true))
      .catch(() => viaImage(p, src));
  });
  const applyTexture = p => {
    const tex = textures[p], ia = aspect[p], pa = PW / PH;
    const cover = ia > pa ? new THREE.Vector2(pa / ia, 1) : new THREE.Vector2(1, ia / pa);
    items.forEach(m => {
      if (m.userData.p !== p) return;
      const u = m.material.uniforms;
      u.uMap.value = tex;
      u.uCover.value.copy(cover);
      u.uOffset.value.set((1 - cover.x) / 2, (1 - cover.y) / 2);
      m.userData.fadeIn = performance.now();
    });
  };

  /* ---------- layout: compact spiral on tablets, a narrow tall one on phones ---------- */
  let P = null, camDist = 8;
  const layout = () => {
    const w = pin.clientWidth, h = pin.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w < 700, mid = w < 1180;
    P = narrow
      ? { K: 6, R: 1.7, step: .52, fov: 40, front: .76, fadeA: 2.2, fadeB: 3.6 }
      : mid
        ? { K: 7, R: 2.2, step: .46, fov: 28, front: .4, fadeA: 3.6, fadeB: 6 }
        : { K: 7, R: 2.7, step: .44, fov: 34, front: .3, fadeA: 4.4, fadeB: 7.2 };
    camera.fov = P.fov;
    const view = 2 * Math.tan(THREE.MathUtils.degToRad(P.fov / 2));
    camDist = P.R + PW / (P.front * view * camera.aspect);
    camera.updateProjectionMatrix();
  };
  layout();
  /* compile the print shader ahead of time (in parallel where the driver allows), not on the first visible frame */
  idle(() => { if (disposed) return; (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(() => { if (!disposed && !inView) renderer.render(scene, camera); }).catch(() => {}); });
  const ro = new ResizeObserver(layout);
  ro.observe(pin);
  off.push(() => ro.disconnect());

  /* ---------- motion state ---------- */
  let target = 0, current = 0, vel = 0, svel = 0, front = -1, paused = false, rest = 0, lastScroll = 0;
  let mx = 0, my = 0, smx = 0, smy = 0;
  let inView = false, raf = 0, lastInput = performance.now();
  const t0 = performance.now();

  /* scroll mode: the section's scroll progress is the helix's turn */
  let st = null;
  if (!touch && window.ScrollTrigger) {
    const STEPS = N * 1.5;
    st = ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom bottom', onUpdate: s => { if (!paused) { target = s.progress * STEPS; lastScroll = performance.now(); } } });
  }

  /* touch mode: drag sideways to turn, release to coast and settle on a print */
  let drag = null;
  if (touch) {
    on(canvas, 'pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), lastX: e.clientX, lastT: performance.now(), v: 0, moved: 0, id: e.pointerId };
      lastInput = performance.now();
    });
    on(canvas, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.id || paused) return;
      const now = performance.now(), dx = e.clientX - drag.lastX;
      drag.moved += Math.abs(dx);
      target -= dx / (pin.clientWidth * .42);
      drag.v = -dx / (pin.clientWidth * .42) / Math.max(1, now - drag.lastT) * 16;
      drag.lastX = e.clientX; drag.lastT = now;
      lastInput = now;
    });
    const release = e => {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      const tap = drag.moved < 8 && Math.abs(e.clientY - drag.y) < 8 && performance.now() - drag.t < 400 && e.type === 'pointerup';
      if (!tap) target = Math.round(target + clamp(-3, 3, drag.v * 14));   // coast, then rest on a print
      drag = null;
      lastInput = performance.now();
      if (tap) pick(e.clientX, e.clientY, true);
    };
    on(canvas, 'pointerup', release);
    on(canvas, 'pointercancel', release);   // the page took the gesture: a vertical scroll
  }

  /* pointer: camera parallax + hover (fine pointers) */
  const ndc = new THREE.Vector2(9, 9);
  let hovered = null;
  const cursor = document.querySelector('.cursor');
  const setCursor = v => {
    canvas.style.cursor = v ? 'pointer' : '';
    if (!cursor) return;
    cursor.classList.toggle('on', v);
    cursor.firstElementChild.textContent = v ? 'Open' : '';
  };
  if (!touch) {
    on(pin, 'pointermove', e => {
      const r = pin.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
      ndc.set(mx * 2, -my * 2);
    });
    on(pin, 'pointerleave', () => { mx = my = 0; ndc.set(9, 9); if (hovered) { hovered = null; setCursor(false); } });
    let down = null;
    on(canvas, 'pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    on(canvas, 'click', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) pick(e.clientX, e.clientY, false); });
  }

  const ray = new THREE.Raycaster();
  const visibleItems = () => items.filter(m => m.visible && m.material.uniforms.uAlpha.value > .4);
  function pick(x, y, isTouch) {
    if (paused) return;
    const r = pin.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(visibleItems(), false)[0];
    if (!hit) return;
    const m = hit.object;
    /* on phones a tap on a print at the side turns it to the front first */
    if (isTouch && Math.abs(m.userData.s) > .5) { target = Math.round(target + m.userData.s); return; }
    open(m);
  }

  /* ---------- frame ---------- */
  const v3 = new THREE.Vector3();
  const frame = now => {
    raf = 0;
    if (!inView || disposed) return;
    raf = requestAnimationFrame(frame);
    if (!P) layout();

    if (!paused) {
      if (touch && !drag && now - lastInput > 4500) target += .0035;     // an idle helix drifts slowly
      const prev = current;
      current += (target - current) * (touch ? .09 : .085);
      vel = current - prev;
      /* scroll mode: once the page rests, the helix leans gently onto the nearest print (the page never moves) */
      if (!touch) {
        const settled = now - lastScroll > 220 && Math.abs(target - current) < .02;
        rest += ((settled ? Math.round(current) - current : 0) - rest) * (settled ? .045 : .14);
      }
    } else vel = 0;
    svel += (clamp(-1, 1, vel * 9) - svel) * .12;
    smx += (mx - smx) * .05; smy += (my - smy) * .05;

    camera.position.set(smx * .55, -smy * .38, camDist);
    camera.lookAt(0, 0, 0);

    const TAU = Math.PI * 2, step = TAU / P.K, time = (now - t0) / 1000;
    let best = null, bestS = Infinity;
    for (const m of items) {
      const d = m.userData, u = m.material.uniforms;
      let s = ((d.k - current - rest) % LOOP + LOOP) % LOOP;
      if (s >= LOOP / 2) s -= LOOP;
      d.s = s;
      const a = s * step, as = Math.abs(s);
      const vfade = 1 - smooth(P.fadeA, P.fadeB, as);
      m.visible = vfade > .002;
      if (!m.visible) continue;
      const facing = (Math.cos(a) + 1) / 2;
      d.hover += ((m === hovered ? 1 : 0) - d.hover) * .12;
      const sc = 1 + .1 * smooth(.85, 1, facing) * (1 - Math.min(1, as)) + d.hover * .06;
      m.position.set(Math.sin(a) * P.R, -s * P.step, Math.cos(a) * P.R);
      m.rotation.set(0, a, 0);
      m.scale.setScalar(sc);
      u.uLight.value = .16 + .84 * Math.pow(facing, 1.6);
      u.uRad.value = P.R;
      u.uColor.value = .5 + .5 * smooth(.75, 1, facing) + d.hover * .2;
      u.uAlpha.value = vfade;
      u.uVel.value = svel;
      u.uTime.value = time;
      if (d.fadeIn) u.uLoaded.value = clamp(0, 1, (now - d.fadeIn) / 700);
      if (as < bestS) { bestS = as; best = m; }
    }
    if (best && best.userData.p !== front) { front = best.userData.p; onFront(front); }
    onProgress(((((current + rest) % N) + N) % N) / N);

    /* hover: raycast only when the pointer is over the stage */
    if (!touch && fine && !paused && ndc.x < 2) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(visibleItems(), false)[0];
      const h = hit ? hit.object : null;
      if (h !== hovered) { hovered = h; setCursor(!!h); }
    }
    renderer.render(scene, camera);
  };

  /* render only while the gallery is on screen */
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !raf) raf = requestAnimationFrame(frame);
  });
  io.observe(section);
  off.push(() => io.disconnect());

  /* ---------- cinematic preview: the print lifts out of the helix to full screen, and goes back ---------- */
  const view = document.createElement('div');
  view.className = 'hx-view';
  view.hidden = true;
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-label', 'Photograph');
  view.innerHTML = '<div class="hx-shade"></div><img class="hx-img" alt=""><div class="hx-cap"><p class="hx-n mono"></p><p class="hx-t"></p><p class="hx-c"></p></div><button type="button" class="hx-close">Close</button>';
  document.body.append(view);
  const vImg = view.querySelector('.hx-img'), shade = view.querySelector('.hx-shade'), cap = view.querySelector('.hx-cap'), closeBtn = view.querySelector('.hx-close');
  let openMesh = null, returnFocus = null, busy = false;

  const rectOf = m => {
    m.updateWorldMatrix(true, false);
    const r = pin.getBoundingClientRect();
    let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v3.set(x * PW / 2, y * PH / 2, 0).applyMatrix4(m.matrixWorld).project(camera);
      const sx = r.left + (v3.x + 1) / 2 * r.width, sy = r.top + (1 - v3.y) / 2 * r.height;
      l = Math.min(l, sx); rr = Math.max(rr, sx); t = Math.min(t, sy); b = Math.max(b, sy);
    }
    return { left: l, top: t, width: rr - l, height: b - t };
  };
  const fullRect = (ia) => {
    const W = innerWidth, H = innerHeight, mw = W * (W < 700 ? .92 : .8), mh = H * (W < 700 ? .62 : .76);
    let w = mw, h = w / ia;
    if (h > mh) { h = mh; w = h * ia; }
    return { left: (W - w) / 2, top: (H - h) / 2 - H * .03, width: w, height: h };
  };
  const lockScroll = v => {
    if (lenis) v ? lenis.stop() : lenis.start();
    document.documentElement.style.overflow = v ? 'hidden' : '';
  };

  function open(m) {
    if (busy || openMesh) return;
    busy = true; paused = true; openMesh = m; returnFocus = document.activeElement;
    if (hovered) { hovered = null; setCursor(false); }
    lockScroll(true);
    const ph = photos[m.userData.p], tex = textures[m.userData.p];
    const ia = tex ? aspect[m.userData.p] : 1.5;
    m.userData.hover = 0; m.scale.setScalar(1 + .1 * smooth(.85, 1, (Math.cos(m.userData.s * Math.PI * 2 / P.K) + 1) / 2) * (1 - Math.min(1, Math.abs(m.userData.s))));
    renderer.render(scene, camera);
    const r0 = rectOf(m);
    vImg.src = touch ? ph.small : ph.src; // already in the HTTP cache from the texture fetch
    vImg.alt = ph.title;
    if (touch) { const hi = new Image(); hi.src = ph.src; hi.decode().then(() => { if (openMesh === m) vImg.src = ph.src; }).catch(() => {}); }
    view.querySelector('.hx-n').textContent = `${String(m.userData.p + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
    view.querySelector('.hx-t').textContent = ph.title;
    view.querySelector('.hx-c').textContent = ph.caption;
    Object.assign(vImg.style, { left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px', height: r0.height + 'px' });
    view.hidden = false;
    m.visible = false;
    renderer.render(scene, camera);
    const r1 = fullRect(ia);
    gsap.timeline({ onComplete: () => { busy = false; closeBtn.focus({ preventScroll: true }); } })
      .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: .7, ease: 'power2.out' }, 0)
      .to(vImg, { left: r1.left, top: r1.top, width: r1.width, height: r1.height, duration: 1.05, ease: 'expo.inOut' }, 0)
      .fromTo(cap.children, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, ease: 'power3.out', stagger: .06 }, .65)
      .fromTo(closeBtn, { opacity: 0 }, { opacity: 1, duration: .5 }, .7);
  }
  function close() {
    if (busy || !openMesh) return;
    busy = true;
    const m = openMesh, r0 = rectOf(m);
    gsap.timeline({
      onComplete: () => {
        m.visible = true;
        view.hidden = true;
        openMesh = null; busy = false; paused = false;
        lockScroll(false);
        returnFocus?.focus?.({ preventScroll: true });
      },
    })
      .to([cap.children, closeBtn], { opacity: 0, duration: .25 }, 0)
      .to(vImg, { left: r0.left, top: r0.top, width: r0.width, height: r0.height, duration: .9, ease: 'expo.inOut' }, .05)
      .to(shade, { opacity: 0, duration: .6, ease: 'power2.in' }, .3);
  }
  on(closeBtn, 'click', close);
  on(shade, 'click', close);
  on(vImg, 'click', close);
  on(window, 'keydown', e => {
    if (!openMesh) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); }   // keep focus in the dialog
  });

  /* keyboard and screen readers: the hidden photograph buttons open the nearest copy of that print */
  const openPhoto = p => {
    const m = items.filter(x => x.userData.p === p).sort((a, b) => Math.abs(a.userData.s) - Math.abs(b.userData.s))[0];
    if (m && m.visible) open(m);
  };

  return {
    open: openPhoto,
    destroy() {
      disposed = true;
      cancelAnimationFrame(raf);
      st?.kill();
      off.forEach(f => f());
      if (openMesh) lockScroll(false);
      if (hovered) setCursor(false);
      items.forEach(m => m.material.dispose());
      geo.dispose();
      textures.forEach(t => t?.dispose());
      blank.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      view.remove();
    },
  };
}
