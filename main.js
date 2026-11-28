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
    applyMode(next);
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

  const close = () => dialog.open && dialog.close();
  openBtn.addEventListener('click', () => {
    dialog.showModal();
    root.classList.add('menu-open');
  });
  $('[data-menu-close]', dialog)?.addEventListener('click', close);
  dialog.addEventListener('close', () => {
    root.classList.remove('menu-open');
    openBtn.focus();
  });
  $$('a[href^="#"]', dialog).forEach((a) => a.addEventListener('click', close));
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

safe('theme', initTheme);
safe('menu', initMenu);
safe('header', initHeader);
safe('roles', initRoles);
