# Build plan: Mehtab Alam portfolio

Source spec: `CLAUDE-Mehtab-portfolio-7477bbc4.md.txt`. Each phase ends with a commit and a push to `origin/main`.

Status: all 7 phases done and pushed. Checked at 375, 768 and 1440 px in light, dark and reduced-motion modes.

| # | Phase | Output | Commit message |
|---|-------|--------|----------------|
| 1 | Scaffold | `index.html`, `styles.css` (tokens, fluid sizing, base), `main.js`, `vendor/lenis.min.mjs`, `fonts/` (Onest variable woff2), `assets/`, `.gitignore`, `README.md` | `chore: scaffold static site with design tokens, Onest font and Lenis` |
| 2 | Header + hero | Header with logo, nav, theme toggle, mobile overlay menu. Hero with greeting, flip role rotator, status chip, scroll hint, portrait slot, info card | `feat(hero): add header, mobile nav and hero with rotating roles` |
| 3 | Works doors | "One door per skill" row (5 doors), project lists linking to GitHub repos, pinned horizontal scroll, position dots, custom cursor | `feat(works): add skill doors section with project links` |
| 4 | Timeline | "Let's go back in time" vertical timeline, numbered entries, rolling year counter | `feat(about): add scroll-driven timeline with year counter` |
| 5 | Footer | "Available for new work", services, email, socials | `feat(footer): add contact footer with services and socials` |
| 6 | Motion | Door loader, `.rv` reveals, masked headline lines, Lenis, View Transitions theme crossfade | `feat(motion): add loader, reveals, smooth scroll and theme transition` |
| 7 | A11y, SEO, QA | Reduced-motion handling, focus ring, skip link, touch targets, meta/OG/JSON-LD, lazy images, check at 375/768/1440 | `fix(a11y): reduced motion, focus and SEO pass` |

## Placeholders (to be replaced by Mehtab)
`[ONE-LINE INTRO]`, `[EMAIL]`, `[LINKEDIN]`, `[X]`, `[INSTAGRAM]`, `[LOCATION]`, `[COLLEGE]`, `[DEGREE]`, `[YEARS]`, portrait image, project screenshots.

## Notes
- No dependencies beyond the two the spec names: Lenis and the Onest font.
- Project copy comes only from repo descriptions in the spec.
