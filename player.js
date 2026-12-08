/* Kiran C — themed YouTube player.
   Opens project demos in place, over the page, instead of sending the visitor to YouTube.
   YouTube's own chrome is hidden (controls=0); the site draws its own controls on the IFrame API.
   Loaded on demand by kit.js the first time a YouTube link is clicked. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap;
let root, els, yt, timer, lastFocus, current, apiReady;

const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60); return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

function loadAPI() {
  if (apiReady) return apiReady;
  apiReady = new Promise((res, rej) => {
    if (window.YT && window.YT.Player) return res(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); res(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { apiReady = null; rej(new Error('YouTube API blocked')); };
    document.head.appendChild(s);
    setTimeout(() => rej(new Error('YouTube API timeout')), 9000);
  });
  return apiReady;
}

function build() {
  root = document.createElement('div');
  root.className = 'yt';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'yt-title');
  root.tabIndex = -1;
  root.innerHTML = `
    <div class="yt-shade"></div>
    <header class="yt-head">
      <p class="yt-kicker"><span class="mono">(Demo)</span> <span class="yt-title" id="yt-title">Project film</span></p>
      <button class="yt-close" type="button" data-cursor="Close">Close <kbd>Esc</kbd></button>
    </header>
    <div class="yt-stage">
      <div class="yt-frame">
        <div class="yt-media"><div class="yt-mount"></div></div>
        <img class="yt-poster" alt="">
        <button class="yt-shield" type="button" aria-label="Play" data-cursor="Play"><span class="yt-big" aria-hidden="true"><i></i></span></button>
        <span class="yt-load" aria-hidden="true"></span>
        <i class="cross tl"></i><i class="cross tr"></i><i class="cross bl"></i><i class="cross br"></i>
      </div>
      <div class="yt-bar">
        <button class="yt-btn yt-play" type="button" aria-label="Play"><span class="yt-ico" aria-hidden="true"></span></button>
        <span class="yt-time mono"><b class="yt-cur">00:00</b> / <span class="yt-dur">00:00</span></span>
        <div class="yt-track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <i class="yt-buf"></i><i class="yt-prog"></i><i class="yt-knob"></i><span class="yt-tip mono">00:00</span>
        </div>
        <button class="yt-btn yt-mute" type="button" aria-label="Mute">Sound</button>
        <button class="yt-btn yt-fs" type="button" aria-label="Fullscreen">Full</button>
        <a class="yt-btn yt-out" target="_blank" rel="noopener">YouTube</a>
      </div>
    </div>`;
  document.body.appendChild(root);
  const q = s => root.querySelector(s);
  els = {
    shade: q('.yt-shade'), head: q('.yt-head'), stage: q('.yt-stage'), frame: q('.yt-frame'), mount: q('.yt-mount'), poster: q('.yt-poster'),
    shield: q('.yt-shield'), title: q('.yt-title'), close: q('.yt-close'), bar: q('.yt-bar'), play: q('.yt-play'), cur: q('.yt-cur'), dur: q('.yt-dur'),
    track: q('.yt-track'), buf: q('.yt-buf'), prog: q('.yt-prog'), knob: q('.yt-knob'), tip: q('.yt-tip'), mute: q('.yt-mute'), fs: q('.yt-fs'), out: q('.yt-out'),
  };
  if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) els.fs.hidden = true;

  els.close.addEventListener('click', close);
  els.shade.addEventListener('click', close);
  els.shield.addEventListener('click', toggle);
  els.play.addEventListener('click', toggle);
  els.mute.addEventListener('click', () => { if (!yt) return; yt.isMuted() ? yt.unMute() : yt.mute(); setTimeout(sync, 60); });
  els.fs.addEventListener('click', fullscreen);
  document.addEventListener('fullscreenchange', () => root.classList.toggle('is-fs', !!document.fullscreenElement));

  /* scrubbing: pointer drag on the track, the video follows on release (and live while dragging) */
  let drag = false;
  const at = e => { const r = els.track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const preview = f => { const d = yt?.getDuration?.() || 0; paint(f, null); els.cur.textContent = fmt(f * d); };
  els.track.addEventListener('pointerdown', e => { if (!yt) return; drag = true; els.track.setPointerCapture(e.pointerId); root.classList.add('is-scrub'); preview(at(e)); });
  els.track.addEventListener('pointermove', e => {
    const f = at(e), d = yt?.getDuration?.() || 0;
    els.tip.textContent = fmt(f * d); els.tip.style.left = `${f * 100}%`;
    if (drag) { preview(f); yt.seekTo(f * d, false); }
  });
  const end = e => { if (!drag) return; drag = false; root.classList.remove('is-scrub'); yt.seekTo(at(e) * yt.getDuration(), true); };
  els.track.addEventListener('pointerup', end);
  els.track.addEventListener('pointercancel', () => { drag = false; root.classList.remove('is-scrub'); });
  els.track.addEventListener('keydown', e => {
    if (!yt) return;
    const step = { ArrowLeft: -5, ArrowRight: 5, PageDown: -30, PageUp: 30 }[e.key];
    if (step) { e.preventDefault(); e.stopPropagation(); yt.seekTo(yt.getCurrentTime() + step, true); setTimeout(sync, 60); }
  });

  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); if (document.fullscreenElement) document.exitFullscreen(); else close(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [...root.querySelectorAll('button:not([hidden]),a[href],[tabindex="0"]')].filter(n => n.offsetParent);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (!yt || e.target.closest('.yt-track')) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'k') { if (e.target.tagName === 'BUTTON' && k === ' ') return; e.preventDefault(); toggle(); }
    else if (k === 'arrowleft' || k === 'j') { e.preventDefault(); yt.seekTo(yt.getCurrentTime() - (k === 'j' ? 10 : 5), true); }
    else if (k === 'arrowright' || k === 'l') { e.preventDefault(); yt.seekTo(yt.getCurrentTime() + (k === 'l' ? 10 : 5), true); }
    else if (k === 'm') els.mute.click();
    else if (k === 'f' && !els.fs.hidden) fullscreen();
  });

  /* controls rest out of the way while the film plays and the pointer is still */
  let idle;
  const wake = () => { root.classList.remove('is-idle'); clearTimeout(idle); idle = setTimeout(() => { if (root.classList.contains('is-playing') && !root.classList.contains('is-scrub')) root.classList.add('is-idle'); }, 2600); };
  root.addEventListener('pointermove', wake, { passive: true });
  root.addEventListener('pointerdown', wake, { passive: true });
  root.addEventListener('keydown', wake);
}

function paint(f, b) {
  els.prog.style.transform = `scaleX(${f})`;
  els.knob.style.left = `${f * 100}%`;
  if (b != null) els.buf.style.transform = `scaleX(${b})`;
  els.track.setAttribute('aria-valuenow', Math.round(f * 100));
}

function sync() {
  if (!yt || !yt.getDuration) return;
  const d = yt.getDuration() || 0, t = yt.getCurrentTime() || 0;
  if (!root.classList.contains('is-scrub')) { paint(d ? t / d : 0, yt.getVideoLoadedFraction() || 0); els.cur.textContent = fmt(t); }
  els.dur.textContent = fmt(d);
  els.track.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
  const muted = yt.isMuted();
  els.mute.textContent = muted ? 'Muted' : 'Sound';
  els.mute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  els.mute.classList.toggle('off', muted);
}

function state(s) {
  const S = window.YT.PlayerState;
  const playing = s === S.PLAYING, buffering = s === S.BUFFERING;
  root.classList.toggle('is-playing', playing || buffering);
  root.classList.toggle('is-buffering', buffering);
  if (playing) root.classList.add('has-played');
  if (s === S.ENDED) { root.classList.remove('is-idle'); root.classList.add('is-ended'); } else root.classList.remove('is-ended');
  const label = playing || buffering ? 'Pause' : (s === S.ENDED ? 'Replay' : 'Play');
  els.play.setAttribute('aria-label', label);
  els.shield.setAttribute('aria-label', label);
  els.shield.dataset.cursor = label;
  const c = document.querySelector('.cursor.on span'); if (c && els.shield.matches(':hover')) c.textContent = label;
  if (playing && !root.classList.contains('is-idle')) root.dispatchEvent(new Event('pointermove'));
  sync();
}

function toggle() {
  if (!yt || !yt.getPlayerState) return;
  const s = yt.getPlayerState(), S = window.YT.PlayerState;
  if (s === S.PLAYING || s === S.BUFFERING) yt.pauseVideo();
  else { if (s === S.ENDED) yt.seekTo(0, true); yt.playVideo(); }
}

function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen();
  (els.stage.requestFullscreen || els.stage.webkitRequestFullscreen)?.call(els.stage);
}

/* if YouTube's API cannot load (blocked network, privacy extension) fall back to the standard embed */
function plainEmbed(id) {
  root.classList.add('is-plain', 'has-played');
  els.mount.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title="${els.title.textContent}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
}

export function open(id, link) {
  if (!root) build();
  if (!root.hidden) return;
  current = id;
  lastFocus = link || document.activeElement;
  const label = link?.dataset.ytTitle || link?.closest('[data-yt-title]')?.dataset.ytTitle || document.querySelector('.cs-title')?.childNodes[0]?.textContent || 'Project film';
  els.title.textContent = label.trim();
  els.out.href = `https://www.youtube.com/watch?v=${id}`;
  els.poster.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  els.poster.onerror = () => { els.poster.onerror = null; els.poster.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; };
  els.mount.innerHTML = '<div></div>';
  root.className = 'yt is-buffering';
  paint(0, 0); els.cur.textContent = els.dur.textContent = '00:00';

  root.hidden = false;
  document.documentElement.classList.add('yt-open');
  window.__lenis?.stop();
  root.focus({ preventScroll: true }); // keyboard users tab straight to the controls; no focus ring on open

  if (gsap && !reduce) {
    gsap.timeline()
      .fromTo(els.shade, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power2.out' })
      .fromTo(els.frame, { clipPath: 'inset(48% 48% 48% 48%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'expo.inOut' }, 0)
      .fromTo(els.poster, { scale: 1.2 }, { scale: 1, duration: 1.1, ease: 'expo.out' }, .25)
      .fromTo([els.head, els.bar], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .06 }, .5);
  }

  loadAPI().then(YT => {
    if (current !== id || root.hidden) return;
    yt = new YT.Player(els.mount.firstChild, {
      host: 'https://www.youtube-nocookie.com',
      videoId: id,
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, disablekb: 1, fs: 0, cc_load_policy: 0, origin: location.origin },
      events: {
        onReady: e => {
          const t = e.target.getVideoData?.().title;
          if (t && els.title.textContent === 'Project film') els.title.textContent = t;
          e.target.playVideo(); sync();
          clearInterval(timer); timer = setInterval(sync, 250);
        },
        onStateChange: e => state(e.data),
        onError: () => plainEmbed(id),
      },
    });
  }).catch(() => { if (current === id && !root.hidden) plainEmbed(id); });
}

export function close() {
  if (!root || root.hidden) return;
  current = null;
  clearInterval(timer);
  try { yt?.pauseVideo?.(); } catch (e) {}
  if (document.fullscreenElement) document.exitFullscreen();
  const done = () => {
    try { yt?.destroy?.(); } catch (e) {}
    yt = null;
    els.mount.innerHTML = '';
    root.hidden = true;
    document.documentElement.classList.remove('yt-open');
    window.__lenis?.start();
    lastFocus?.focus?.({ preventScroll: true });
  };
  if (gsap && !reduce) {
    gsap.timeline({ onComplete: done })
      .to([els.head, els.bar], { opacity: 0, y: 10, duration: .25, ease: 'power2.in' })
      .to(els.frame, { clipPath: 'inset(48% 48% 48% 48%)', duration: .6, ease: 'expo.inOut' }, 0)
      .to(els.shade, { opacity: 0, duration: .4, ease: 'power2.in' }, .3);
  } else done();
}
