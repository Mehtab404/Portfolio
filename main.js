// Entry module. Features are added per section; each init is guarded so one failure
// does not stop the rest of the page.

const root = document.documentElement;

export const media = {
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
  finePointer: matchMedia('(hover: hover) and (pointer: fine)'),
  desktop: matchMedia('(min-width: 1024px)'),
};

function safe(name, fn) {
  try { fn(); } catch (err) { console.error(`[${name}]`, err); }
}

safe('boot', () => {
  root.classList.add('js-ready');
});
