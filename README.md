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

Search `index.html` for `[` to find them: `[ONE-LINE INTRO]`, `[LINKEDIN]`, `[X]`, `[INSTAGRAM]`, `[COLLEGE]`, `[DEGREE]`, `[YEARS]`, `[ROLE]`, `[COMPANY]`. Also:

- Portrait: `assets/portrait-cutout-480.webp` and `portrait-cutout-900.webp` (transparent grayscale cutout, served with `srcset`). They were made with rembg (isnet-general-use) in a throwaway venv; nothing from it ships with the site.
- Set the real start year on each timeline entry's `data-year` (it drives the rolling counter).
- After deploying, make `og:image` absolute (`https://your-domain/assets/og-image.png`) and add `og:url`, a `<link rel="canonical">` and `"url"` in the JSON-LD.
- Remove the "Available for work" chips in the hero and footer if you are not taking work.

## Projects

Each door in `#works` links to a full write-up in `#projects` (`<article class="case">`). The door colour is `--door-c`, the nameplate text is `.door-plate`, and the cursor badge text is `data-badge`. To add a project, copy one door `<li>` and one `<article>`.

## Accessibility and motion

- `prefers-reduced-motion: reduce` turns off Lenis, the pinned doors, reveals, the loader and the role rotation.
- Hover effects and the custom cursor only run under `(hover: hover) and (pointer: fine)`.
- Doors open by hover, tap, Enter/Space, or when keyboard focus enters them; Esc closes.
- Text colors meet WCAG AA (4.5:1) against every background in both themes.
