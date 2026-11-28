// Entry module. Each feature init is guarded so one failure does not stop the rest.

const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const media = {
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
  finePointer: matchMedia('(hover: hover) and (pointer: fine)'),
  desktop: matchMedia('(min-width: 1024px)'),
};
const motionOK = () => !media.reducedMotion.matches;

function safe(name, fn) {
  try { return fn(); } catch (err) { console.error(`[${name}]`, err); }
}

root.classList.add('js-ok');
let lenis = null;

/* ---------- Shared scroll loop (native scroll events fire under Lenis too) ---------- */
const scrollHandlers = new Set();
const onScrollFrame = (fn) => scrollHandlers.add(fn);
let scrollQueued = false;
function runScrollHandlers() {
  scrollQueued = false;
  scrollHandlers.forEach((fn) => fn(window.scrollY));
}
const queueScroll = () => {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(runScrollHandlers); }
};
window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);

function scrollToY(y, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, force: true });
  else window.scrollTo({ top: y, behavior: 'instant' });
}

/* ---------- Theme (header icon on mobile, pull cord on desktop) ---------- */
const THEME_COLORS = { light: '#E9E4DE', dark: '#171514' };

function applyMode(mode) {
  root.dataset.mode = mode;
  const meta = $('#theme-color');
  if (meta) meta.content = THEME_COLORS[mode];
  $$('[data-theme-toggle]').forEach((btn) =>
    btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'));
}

function initTheme() {
  applyMode(root.dataset.mode === 'dark' ? 'dark' : 'light');
  const cord = $('[data-cord]');

  $$('[data-theme-toggle]').forEach((btn) => btn.addEventListener('click', () => {
    const next = root.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mode', next); } catch {}
    if (btn.hasAttribute('data-cord-pull') && cord) {
      cord.classList.add('is-pulled');
      setTimeout(() => cord.classList.remove('is-pulled'), 180);
    }
    if (document.startViewTransition && motionOK()) document.startViewTransition(() => applyMode(next));
    else applyMode(next);
  }));

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('mode'); } catch {}
    if (!saved) applyMode(e.matches ? 'dark' : 'light');
  });
}

/* ---------- Mobile menu (native <dialog>) ---------- */
function initMenu() {
  const dialog = $('[data-menu]');
  const openBtn = $('[data-menu-open]');
  if (!dialog || !openBtn || typeof dialog.showModal !== 'function') return;

  const close = () => { lenis?.start(); if (dialog.open) dialog.close(); };
  let navigating = false;
  openBtn.addEventListener('click', () => { dialog.showModal(); lenis?.stop(); });
  $('[data-menu-close]', dialog)?.addEventListener('click', close);
  dialog.addEventListener('close', () => {
    lenis?.start();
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

  const sections = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const setCurrent = (id) => links.forEach((a) => {
    if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id));
  }, { rootMargin: '-50% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ---------- Live local time (Lucknow) ---------- */
function initClock() {
  const timeEls = $$('[data-clock="time"]');
  const dateEls = $$('[data-clock="date"]');
  if (!timeEls.length) return;
  const tz = 'Asia/Kolkata';
  const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true });
  const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' });

  const tick = () => {
    const now = new Date();
    const time = timeFmt.format(now).replace(/\s/g, '').toLowerCase(); // "1:42am"
    const p = Object.fromEntries(dateFmt.formatToParts(now).map((x) => [x.type, x.value]));
    const date = `${p.day} ${p.month}, ${p.year}`;
    timeEls.forEach((el) => { el.textContent = time; el.dateTime = now.toISOString(); });
    dateEls.forEach((el) => { el.textContent = date; });
  };
  tick();
  // Re-sync on each minute boundary
  setTimeout(() => { tick(); setInterval(tick, 60_000); }, 60_000 - (Date.now() % 60_000) + 50);
}

/* ---------- Hero: spiral notepad with flipping roles ---------- */
function initNotepad() {
  const pad = $('[data-notepad]');
  if (!pad) return;
  const roles = $$('[data-notepad-roles] li', pad).map((li) => li.textContent.trim());
  const roleEl = $('[data-notepad-role]', pad);
  const flip = $('[data-notepad-flip]', pad);
  const flipRole = $('.notepad-role', flip);
  const indexEl = $('[data-notepad-index]', pad);
  const totalEl = $('[data-notepad-total]', pad);
  if (roles.length < 2 || !roleEl) return;
  if (totalEl) totalEl.textContent = String(roles.length).padStart(2, '0');

  let i = 0;
  let timer = null;
  let visible = true;

  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const step = () => {
    flipRole.textContent = roles[i];
    restart(flip, 'is-flipping');
    i = (i + 1) % roles.length;
    roleEl.textContent = roles[i];
    restart(roleEl, 'is-enter');
    if (indexEl) indexEl.textContent = String(i + 1).padStart(2, '0');
  };
  const start = () => { if (!timer && motionOK() && visible && !document.hidden) timer = setInterval(step, 2800); };
  const stop = () => { clearInterval(timer); timer = null; };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(pad);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  media.reducedMotion.addEventListener('change', () => { stop(); start(); });
  start();
}

/* ---------- Doors room ---------- */
function initRoom() {
  const section = $('[data-room]');
  if (!section) return;
  const stage = $('[data-room-stage]', section);
  const heading = $('[data-room-heading]', section);
  const viewport = $('[data-doors-viewport]', section);
  const track = $('[data-doors]', section);
  const doors = $$('[data-door]', section);
  const badge = $('[data-door-badge]');
  const passage = $('[data-passage]');

  // Pin the stage on desktop; vertical scroll drifts the heading and, if needed, the doors
  let distance = 0, travel = 0, headTravel = 0;
  const shouldPin = () => media.desktop.matches && motionOK();

  const measure = () => {
    section.style.height = '';
    track.style.transform = '';
    heading.style.transform = '';
    if (!shouldPin()) { section.classList.remove('is-pinned'); return; }
    section.classList.add('is-pinned');
    travel = Math.max(0, track.scrollWidth - viewport.clientWidth);
    headTravel = Math.max(0, heading.scrollWidth - window.innerWidth * 0.55);
    distance = Math.max(travel, window.innerHeight * 0.7);
    section.style.height = `${window.innerHeight + distance}px`;
  };
  const update = (y) => {
    if (!section.classList.contains('is-pinned')) return;
    const start = section.getBoundingClientRect().top + y;
    const p = clamp((y - start) / distance, 0, 1);
    heading.style.transform = `translate3d(${(0.12 - p * 0.12) * window.innerWidth - p * headTravel}px, 0, 0)`;
    if (travel) track.style.transform = `translate3d(${-p * travel}px, 0, 0)`;
  };
  measure(); update(window.scrollY);
  onScrollFrame(update);
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); update(window.scrollY); }, 120); });
  media.desktop.addEventListener('change', () => { measure(); update(window.scrollY); });
  media.reducedMotion.addEventListener('change', () => { measure(); update(window.scrollY); });

  // Cursor badge: follows the pointer exactly (no easing), fine pointers only
  if (badge) {
    const move = (e) => {
      const door = e.target.closest('[data-door]');
      if (!door || !media.finePointer.matches) { badge.classList.remove('is-visible'); return; }
      if (badge.textContent !== door.dataset.badge) badge.textContent = door.dataset.badge;
      badge.style.transform = `translate3d(${e.clientX + 18}px, ${e.clientY + 22}px, 0)`;
      badge.classList.add('is-visible');
    };
    track.addEventListener('pointermove', move);
    track.addEventListener('pointerleave', () => badge.classList.remove('is-visible'));
    window.addEventListener('scroll', () => badge.classList.remove('is-visible'), { passive: true });
  }

  // Keyboard focus on a door that is off to the side: bring it into view while pinned
  section.addEventListener('focusin', (e) => {
    const door = e.target.closest('[data-door]');
    if (!door || !section.classList.contains('is-pinned') || !travel) return;
    const i = doors.indexOf(door);
    const start = section.getBoundingClientRect().top + window.scrollY;
    scrollToY(start + (i / Math.max(1, doors.length - 1)) * distance, true);
  });

  // Click: swing the door open, zoom through the doorway, land on the project
  let busy = false;
  const canZoom = () => motionOK() && passage && CSS.supports('clip-path', 'inset(0 round 0)');
  doors.forEach((door) => {
    const link = $('[data-door-link]', door);
    const hole = $('.door-hole', door);
    link.addEventListener('click', (e) => {
      const target = document.getElementById(link.hash.slice(1));
      if (!target || !canZoom() || e.metaKey || e.ctrlKey) return; // fall back to the normal anchor jump
      e.preventDefault();
      if (busy) return;
      busy = true;
      badge?.classList.remove('is-visible');
      door.classList.add('is-open');

      setTimeout(() => {
        const r = hole.getBoundingClientRect();
        const vw = window.innerWidth, vh = window.innerHeight;
        const rad = r.width / 2;
        passage.style.transition = 'none';
        passage.style.opacity = '1';
        passage.style.clipPath = `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px round ${rad}px ${rad}px 0 0)`;
        passage.classList.add('is-active');
        void passage.offsetWidth;
        passage.style.transition = 'clip-path .75s cubic-bezier(.16, 1, .3, 1)';
        passage.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';

        setTimeout(() => {
          const top = target.getBoundingClientRect().top + window.scrollY;
          scrollToY(top, true);
          door.classList.remove('is-open');
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
          history.replaceState(null, '', link.hash);
          passage.style.transition = 'opacity .55s cubic-bezier(.215, .61, .355, 1)';
          passage.style.opacity = '0';
          setTimeout(() => {
            passage.classList.remove('is-active');
            passage.style.cssText = '';
            busy = false;
          }, 600);
        }, 780);
      }, 420);
    });
  });
}

/* ---------- Story: sticky year odometer, travelling dot, chapter reveals ---------- */
function initStory() {
  const section = $('[data-story]');
  if (!section) return;
  const items = $$('.tl-item', section);
  const yearEl = $('[data-year-counter]', section);
  const rangeEl = $('[data-story-range]', section);
  const indexEl = $('[data-story-index]', section);
  const totalEl = $('[data-story-total]', section);
  const bar = $('[data-story-bar]', section);
  const fill = $('[data-timeline-fill]', section);
  const dot = $('[data-timeline-dot]', section);
  if (!items.length || !yearEl) return;

  const years = items.map((it) => Number(it.dataset.year));
  if (totalEl) totalEl.textContent = String(items.length).padStart(2, '0');

  // Digits roll like an odometer: strip 0-9 plus a trailing 0 for the wrap
  const digits = String(years[0]).length;
  yearEl.textContent = '';
  const strips = Array.from({ length: digits }, () => {
    const d = document.createElement('span'); d.className = 'year-digit';
    const s = document.createElement('span'); s.className = 'year-strip';
    s.innerHTML = '01234567890'.split('').map((n) => `<span>${n}</span>`).join('');
    d.appendChild(s); yearEl.appendChild(d);
    return s;
  }).reverse(); // strips[0] = units
  const renderYear = (v) => {
    strips.forEach((s, i) => {
      const p = 10 ** i;
      let pos;
      if (i === 0) pos = v % 10;
      else {
        const rem = v % p;
        pos = Math.floor(v / p) % 10 + (rem > p - 1 ? rem - (p - 1) : 0);
      }
      s.style.transform = `translate3d(0, ${-pos}em, 0)`;
    });
  };

  let current = -1;
  const update = () => {
    const mid = window.innerHeight * 0.5;
    const tops = items.map((it) => it.getBoundingClientRect().top);
    let f = 0;
    if (mid >= tops[tops.length - 1]) f = items.length - 1;
    else for (let i = 0; i < tops.length - 1; i++) {
      if (mid >= tops[i] && mid < tops[i + 1]) { f = i + (mid - tops[i]) / (tops[i + 1] - tops[i]); break; }
    }
    const i0 = Math.floor(f);
    // Rest on whole years; roll only through the middle of the gap between chapters
    const raw = f - i0;
    const s = clamp((raw - 0.3) / 0.4, 0, 1);
    const t = s * s * (3 - 2 * s);
    const v = i0 + 1 < years.length ? years[i0] + (years[i0 + 1] - years[i0]) * t : years[i0];
    renderYear(motionOK() ? v : years[Math.round(f)]);

    const idx = Math.round(f);
    if (idx !== current) {
      current = idx;
      items.forEach((it, n) => it.classList.toggle('is-current', n === idx));
      if (indexEl) indexEl.textContent = String(idx + 1).padStart(2, '0');
      if (rangeEl) rangeEl.textContent = items[idx].dataset.range || '';
    }
    items.forEach((it, n) => { if (tops[n] < window.innerHeight * 0.85) it.classList.add('is-seen'); });
    if (bar) bar.style.transform = `scaleX(${items.length > 1 ? f / (items.length - 1) : 1})`;

    if (fill && dot) {
      const tr = fill.parentElement.getBoundingClientRect();
      const px = clamp(mid - tr.top, 0, tops[tops.length - 1] - tr.top + 8);
      fill.style.transform = `scaleY(${tr.height ? px / tr.height : 0})`;
      dot.style.transform = `translate3d(0, ${px}px, 0)`;
    }
  };
  update();
  onScrollFrame(update);
}

/* ---------- Reveals: things entering together cascade ~80ms apart ---------- */
function initReveals() {
  const targets = $$('.rv, .rv-lines');
  if (!('IntersectionObserver' in window)) { targets.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    const entering = entries.filter((e) => e.isIntersecting).map((e) => e.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    entering.forEach((el, i) => {
      el.style.setProperty('--rv-delay', `${Math.min(i, 8) * 0.08}s`);
      el.classList.add('is-in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -2% 0px' });
  targets.forEach((el) => io.observe(el));
}

function initLoader() {
  const minTime = motionOK() ? 900 : 0;
  const started = performance.now();
  const fonts = document.fonts?.ready ?? Promise.resolve();
  Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).then(() => {
    setTimeout(() => {
      document.body.classList.add('ready');
      setTimeout(() => $('[data-loader]')?.remove(), 1200);
    }, Math.max(0, minTime - (performance.now() - started)));
  });
}

/* ---------- Smooth scroll (Lenis) + in-page anchors ---------- */
async function initSmoothScroll() {
  const enable = async () => {
    if (lenis || !motionOK()) return;
    const { default: Lenis } = await import('lenis');
    lenis = new Lenis({ autoRaf: true, lerp: 0.1, wheelMultiplier: 1 });
  };
  const disable = () => { lenis?.destroy(); lenis = null; };
  await enable().catch((err) => console.error('[lenis]', err));
  media.reducedMotion.addEventListener('change', (e) => (e.matches ? disable() : enable()));

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    const focusTarget = () => {
      if (!target.hasAttribute('tabindex') && !target.matches('a, button, input, select, textarea')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    if (lenis) lenis.scrollTo(target, { duration: 1.2, onComplete: focusTarget });
    else { target.scrollIntoView({ behavior: 'instant', block: 'start' }); focusTarget(); }
    history.replaceState(null, '', `#${id}`);
  });
}

safe('loader', initLoader);
safe('reveals', initReveals);
safe('smooth', () => initSmoothScroll().catch((err) => console.error('[smooth]', err)));
safe('theme', initTheme);
safe('menu', initMenu);
safe('header', initHeader);
safe('clock', initClock);
safe('notepad', initNotepad);
safe('room', initRoom);
safe('story', initStory);
safe('year', () => { const el = $('[data-year-now]'); if (el) el.textContent = new Date().getFullYear(); });
