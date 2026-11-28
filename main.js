// Entry module. Each feature init is guarded so one failure does not stop the rest.

const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const media = {
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
  finePointer: matchMedia('(hover: hover) and (pointer: fine)'),
  desktop: matchMedia('(min-width: 1024px)'),
};

function safe(name, fn) {
  try { return fn(); } catch (err) { console.error(`[${name}]`, err); }
}

root.classList.add('js-ok');
let lenis = null;

/* ---------- Theme ---------- */
const THEME_COLORS = { light: '#E9E4DE', dark: '#171514' };

function applyMode(mode) {
  root.dataset.mode = mode;
  const meta = $('#theme-color');
  if (meta) meta.content = THEME_COLORS[mode];
  const btn = $('[data-theme-toggle]');
  if (btn) btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}

function initTheme() {
  const btn = $('[data-theme-toggle]');
  applyMode(root.dataset.mode === 'dark' ? 'dark' : 'light');

  btn?.addEventListener('click', () => {
    const next = root.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mode', next); } catch {}
    // Crossfade with the View Transitions API where supported; instant swap otherwise
    if (document.startViewTransition && !media.reducedMotion.matches) {
      document.startViewTransition(() => applyMode(next));
    } else {
      applyMode(next);
    }
  });

  // Follow the system setting until the user picks a mode
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('mode'); } catch {}
    if (!saved) applyMode(e.matches ? 'dark' : 'light');
  });
}

/* ---------- Mobile menu (native <dialog>: focus trap + Esc for free) ---------- */
function initMenu() {
  const dialog = $('[data-menu]');
  const openBtn = $('[data-menu-open]');
  if (!dialog || !openBtn || typeof dialog.showModal !== 'function') return;

  // Restart Lenis synchronously so a scroll queued by the clicked link is not ignored
  const close = () => { lenis?.start(); if (dialog.open) dialog.close(); };
  let navigating = false;
  openBtn.addEventListener('click', () => {
    dialog.showModal();
    root.classList.add('menu-open');
    lenis?.stop();
  });
  $('[data-menu-close]', dialog)?.addEventListener('click', close);
  dialog.addEventListener('close', () => {
    root.classList.remove('menu-open');
    lenis?.start();
    // After choosing a link, focus moves to the target section instead of back to the button
    if (!navigating) openBtn.focus({ preventScroll: true });
    navigating = false;
  });
  $$('a[href^="#"]', dialog).forEach((a) => a.addEventListener('click', () => { navigating = true; close(); }));
  media.desktop.addEventListener('change', (e) => e.matches && close());
}

/* ---------- Header state + scroll spy ---------- */
function initHeader() {
  const header = $('[data-header]');
  const links = $$('[data-nav-link]');
  if (!header) return;

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const sections = links
    .map((a) => document.getElementById(a.hash.slice(1)))
    .filter(Boolean);
  if (!sections.length) return;

  const setCurrent = (id) => links.forEach((a) => {
    if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });

  // A section is "current" when it crosses the middle of the viewport
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id));
  }, { rootMargin: '-50% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ---------- Rotating hero roles ---------- */
function initRoles() {
  const wrap = $('[data-roles]');
  if (!wrap) return;
  const roles = $$('.role', wrap);
  if (roles.length < 2) return;

  let i = 0;
  let timer = null;

  const step = () => {
    const prev = roles[i];
    i = (i + 1) % roles.length;
    const next = roles[i];
    prev.classList.remove('is-active');
    prev.classList.add('is-leaving');
    // Reset the leaving role to its start position once it has flipped out
    setTimeout(() => prev.classList.remove('is-leaving'), 900);
    next.classList.add('is-active');
  };

  const start = () => {
    if (timer || media.reducedMotion.matches) return;
    timer = setInterval(step, 2600);
  };
  const stop = () => { clearInterval(timer); timer = null; };

  start();
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  media.reducedMotion.addEventListener('change', (e) => (e.matches ? stop() : start()));
}

/* ---------- Works: doors ---------- */
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Shared scroll hooks so smooth scroll (added later) and native scroll drive the same updates
const scrollHandlers = new Set();
const onScrollFrame = (fn) => scrollHandlers.add(fn);
let scrollQueued = false;
function runScrollHandlers() {
  scrollQueued = false;
  scrollHandlers.forEach((fn) => fn(window.scrollY));
}
window.addEventListener('scroll', () => {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(runScrollHandlers); }
}, { passive: true });
window.addEventListener('resize', () => requestAnimationFrame(runScrollHandlers));

function initDoors() {
  const section = $('[data-works]');
  if (!section) return;
  const viewport = $('[data-doors-viewport]', section);
  const track = $('[data-doors]', section);
  const doors = $$('[data-door]', section);
  const dots = $$('[data-doors-dots] span', section);
  const indexLabel = $('[data-doors-index]', section);

  // Tap / click / Enter toggles a door
  doors.forEach((door) => {
    const btn = $('[data-door-toggle]', door);
    const skill = $('.door-skill', door)?.textContent.trim();
    const count = $('.door-count', door)?.textContent.trim();
    const sync = () => {
      const open = door.classList.contains('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', `${open ? 'Close' : 'Open'} the ${skill} door, ${count}`);
    };
    btn.addEventListener('click', () => {
      door.classList.toggle('is-open');
      sync();
      if (door.classList.contains('is-open') && !media.finePointer.matches) {
        $('.project', door)?.focus({ preventScroll: true });
      }
    });
    door.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && door.classList.contains('is-open')) {
        door.classList.remove('is-open'); sync(); btn.focus();
      }
    });
  });

  let active = -1;
  const setActive = (i) => {
    i = clamp(i, 0, doors.length - 1);
    if (i === active) return;
    active = i;
    dots.forEach((d, n) => d.classList.toggle('is-active', n === i));
    if (indexLabel) indexLabel.textContent = String(i + 1).padStart(2, '0');
  };
  setActive(0);

  // Unpinned (mobile, tablet, reduced motion): native horizontal scroll drives the dots
  const fromNativeScroll = () => {
    const max = viewport.scrollWidth - viewport.clientWidth;
    setActive(Math.round((max > 0 ? viewport.scrollLeft / max : 0) * (doors.length - 1)));
  };
  viewport.addEventListener('scroll', () => {
    if (!section.classList.contains('is-pinned')) requestAnimationFrame(fromNativeScroll);
  }, { passive: true });

  // Pinned (desktop + motion allowed): vertical scroll moves the doors sideways
  let travel = 0;
  const shouldPin = () => media.desktop.matches && !media.reducedMotion.matches;

  const measure = () => {
    if (!shouldPin()) {
      section.classList.remove('is-pinned');
      section.style.height = '';
      track.style.transform = '';
      fromNativeScroll();
      return;
    }
    section.classList.add('is-pinned');
    travel = Math.max(0, track.scrollWidth - viewport.clientWidth);
    section.style.height = `${window.innerHeight + travel}px`;
  };

  const update = (y) => {
    if (!section.classList.contains('is-pinned')) return;
    const start = section.getBoundingClientRect().top + y;
    const p = travel ? clamp((y - start) / travel, 0, 1) : 0;
    track.style.transform = `translate3d(${-p * travel}px, 0, 0)`;
    setActive(Math.round(p * (doors.length - 1)));
  };

  measure();
  update(window.scrollY);
  onScrollFrame(update);
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { measure(); update(window.scrollY); }, 120);
  });
  media.desktop.addEventListener('change', () => { measure(); update(window.scrollY); });
  media.reducedMotion.addEventListener('change', () => { measure(); update(window.scrollY); });

  // Keyboard focus on a door off-screen: bring it into view
  section.addEventListener('focusin', (e) => {
    const door = e.target.closest('[data-door]');
    if (!door) return;
    const i = doors.indexOf(door);
    if (section.classList.contains('is-pinned') && travel) {
      const start = section.getBoundingClientRect().top + window.scrollY;
      const target = start + (i / (doors.length - 1)) * travel;
      if (lenis) lenis.scrollTo(target, { immediate: true });
      else window.scrollTo({ top: target, behavior: 'instant' });
    }
  });
}

/* ---------- Custom cursor over the doors ---------- */
function initCursor() {
  const cursor = $('[data-cursor]');
  const label = $('[data-cursor-label]');
  const area = $('[data-doors]');
  if (!cursor || !area) return;

  let enabled = false;
  let x = 0, y = 0, cx = 0, cy = 0, raf = 0;

  const loop = () => {
    const ease = media.reducedMotion.matches ? 1 : 0.2;
    cx += (x - cx) * ease;
    cy += (y - cy) * ease;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(loop) : 0;
  };
  const onMove = (e) => {
    x = e.clientX; y = e.clientY;
    const link = e.target.closest('.project, .project-demo');
    const door = e.target.closest('[data-door]');
    cursor.classList.toggle('is-visible', Boolean(door));
    cursor.classList.toggle('is-small', Boolean(link));
    label.textContent = link ? 'View' : 'Open';
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const onLeave = () => cursor.classList.remove('is-visible');
  const onEnter = (e) => { cx = x = e.clientX; cy = y = e.clientY; };

  const setEnabled = () => {
    const want = media.finePointer.matches;
    if (want === enabled) return;
    enabled = want;
    root.classList.toggle('has-cursor', want);
    const m = want ? 'addEventListener' : 'removeEventListener';
    area[m]('pointerenter', onEnter);
    area[m]('pointermove', onMove);
    area[m]('pointerleave', onLeave);
    if (!want) onLeave();
  };
  setEnabled();
  media.finePointer.addEventListener('change', setEnabled);
}

/* ---------- About: timeline + rolling year ---------- */
function initTimeline() {
  const section = $('[data-timeline]');
  if (!section) return;
  const items = $$('.tl-item', section);
  const fill = $('[data-timeline-fill]', section);
  const yearEl = $('[data-year-counter]', section);
  const list = $('.timeline', section);
  if (!items.length || !list) return;

  // Build one 0-9 strip per digit
  const startYear = items[0].dataset.year || yearEl.textContent.trim();
  yearEl.textContent = '';
  const strips = [...startYear].map(() => {
    const digit = document.createElement('span');
    digit.className = 'year-digit';
    const strip = document.createElement('span');
    strip.className = 'year-strip';
    strip.innerHTML = '0123456789'.split('').map((d) => `<span>${d}</span>`).join('');
    digit.appendChild(strip);
    yearEl.appendChild(digit);
    return strip;
  });
  let shownYear = '';
  const setYear = (year) => {
    if (year === shownYear) return;
    shownYear = year;
    [...year].forEach((d, i) => {
      if (strips[i]) strips[i].style.transform = `translateY(${-Number(d)}em)`;
    });
  };
  setYear(startYear);

  let activeIndex = -1;
  const update = () => {
    const mid = window.innerHeight * 0.55;
    let idx = 0;
    items.forEach((item, i) => { if (item.getBoundingClientRect().top < mid) idx = i; });
    if (idx !== activeIndex) {
      activeIndex = idx;
      items.forEach((item, i) => item.classList.toggle('is-active', i <= idx));
      setYear(items[idx].dataset.year || startYear);
    }
    if (fill) {
      // Fill down to the viewport line, but never past the last entry's dot
      const track = fill.parentElement.getBoundingClientRect();
      const lastTop = items[items.length - 1].getBoundingClientRect().top;
      const px = clamp(mid - track.top, 0, lastTop - track.top + 8);
      fill.style.transform = `scaleY(${track.height ? px / track.height : 0})`;
    }
  };
  update();
  onScrollFrame(update);
}

/* ---------- Loader + reveal-on-load ---------- */
function initReveals() {
  // Stagger hero items in reading order
  $$('#home .rv, #home .rv-lines').forEach((el, i) => el.style.setProperty('--rv-delay', `${0.08 * i}s`));

  const targets = $$('.rv, .rv-lines');
  if (!('IntersectionObserver' in window)) { targets.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  targets.forEach((el) => io.observe(el));
}

function initLoader() {
  const minTime = media.reducedMotion.matches ? 0 : 900;
  const started = performance.now();
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const timeout = new Promise((r) => setTimeout(r, 2500));
  Promise.race([fonts, timeout]).then(() => {
    const wait = Math.max(0, minTime - (performance.now() - started));
    setTimeout(() => {
      document.body.classList.add('ready');
      // Remove the loader from the accessibility tree and layout once it has slid away
      setTimeout(() => $('[data-loader]')?.remove(), 1200);
    }, wait);
  });
}

/* ---------- Smooth scroll (Lenis) + in-page anchors ---------- */
async function initSmoothScroll() {
  const enable = async () => {
    if (lenis || media.reducedMotion.matches) return;
    const { default: Lenis } = await import('lenis');
    lenis = new Lenis({ autoRaf: true, lerp: 0.1, wheelMultiplier: 1 });
  };
  const disable = () => { lenis?.destroy(); lenis = null; };

  await enable().catch((err) => console.error('[lenis]', err));
  media.reducedMotion.addEventListener('change', (e) => (e.matches ? disable() : enable()));

  // Anchor links: scroll (smoothly if Lenis is on), then move focus for keyboard users
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    const focusTarget = () => {
      if (!target.hasAttribute('tabindex') && !target.matches('a, button, input, select, textarea')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
    };
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.2, onComplete: focusTarget });
    } else {
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      focusTarget();
    }
    history.replaceState(null, '', `#${id}`);
  });
}

safe('loader', initLoader);
safe('reveals', initReveals);
safe('smooth', () => initSmoothScroll().catch((err) => console.error('[smooth]', err)));
safe('theme', initTheme);
safe('doors', initDoors);
safe('cursor', initCursor);
safe('timeline', initTimeline);
safe('year', () => { const el = $('[data-year-now]'); if (el) el.textContent = new Date().getFullYear(); });
safe('menu', initMenu);
safe('header', initHeader);
safe('roles', initRoles);
