# Mehtab Alam · Portfolio

Single-page personal portfolio. Plain HTML, CSS and ES modules, no build step.

## Run locally

Any static server works. ES modules and the import map need `http://`, not `file://`.

```sh
python -m http.server 8080
# open http://localhost:8080
```

## Files

| Path | Purpose |
|------|---------|
| `index.html` | Markup, critical inline CSS (all design tokens live here), SEO tags |
| `styles.css` | All non-critical styles |
| `main.js` | Behavior: theme, nav, roles, doors, timeline, motion |
| `vendor/lenis.min.mjs` | Lenis 1.3.29 smooth scroll (MIT), loaded via import map |
| `fonts/` | Onest variable font (OFL), latin and latin-ext subsets |
| `assets/` | Images (WebP) |

## Deploy

Static hosting. On Netlify or Vercel, point the site at the repo root with no build command.

## Placeholders to replace

Search `index.html` for `[` to find them: `[ONE-LINE INTRO]`, `[EMAIL]`, `[LINKEDIN]`, `[X]`, `[INSTAGRAM]`, `[LOCATION]`, `[COLLEGE]`, `[DEGREE]`, `[YEARS]`, `[ROLE]`, `[COMPANY]`. Also replace `assets/portrait-placeholder.svg` with a cut-out portrait in WebP.
