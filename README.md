# Srikanth Mangipudi — Portfolio

A buildless portfolio in HTML, CSS, and JavaScript. The deployable website lives in `dist/`.

## Preview

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8765. No dependency installation or build step is required.

## Structure

- `dist/index.html`: hero, background first, two production case studies, four selected projects and a nested Currently building subsection, and contact.
- `dist/style.css`: foundation, typography, reusable components, and illustration primitives.
- `dist/refined.css`: current neutral/teal palette and system illustrations.
- `dist/polish.css`: editorial composition, responsive layouts, disclosures, and print rules.
- `dist/app.js`: persistent light/dark theme, mobile navigation, position-based section tracking, email copy, and motion preferences.
- `dist/page-motion.js`: GSAP/ScrollTrigger hero choreography, scroll reveals across every section, employer connector progress, project image interaction, and disclosure transitions.
- `dist/profile.js`: GSAP 3D landing on a dedicated stage, the reference resting tilt, pointer-driven parallax, and moving light. Respects reduced motion and pause/resume.
- `dist/motion.js`: original interactive PTZ camera explainer, with movement initiated through controls.
- `dist/vendor/gsap.min.js`, `ScrollTrigger.min.js`: locally hosted GSAP runtime and scroll animation plugin.
- `dist/assets/`: actual ChessLab, Pantrix, TomiRen, and Project Bridge interface captures, sharing image, and existing résumé PDF.
- `dist/robots.txt`, `dist/sitemap.xml`: search engine discovery.

The custom cursor is not loaded. The page has coordinated GSAP entrance and scroll animations throughout. The profile card retains its GSAP entrance and layered pointer interaction. Earlier authored files are preserved.

## Content and assets

Edit the HTML to change copy. Engineering claims and metrics come from the supplied portfolio and résumé; do not add unverified impact numbers. Private work is represented by labelled system diagrams. ChessLab and TomiRen use actual live homepage screenshots, with live-demo and public source links. ChessLab is a selected live project; its expandable evaluation section retains the supplied benchmark context. Pantrix and Project Bridge use actual interface captures. Glasshouse remains in development: its description presents the research-workbench goal and explicitly labels planned capabilities rather than claiming they are shipped. Cadence has been removed from the portfolio.

Replace `dist/assets/Srikanth_Mangipudi_Resume.pdf` to update the résumé. If the production domain changes, update the canonical URL, Open Graph/Twitter image URLs, sitemap, and robots sitemap location together.

Additional case-study detail, the camera demonstration, and the toolkit use native disclosure elements and remain usable without JavaScript. The page has no loader, custom cursor, automatic PDF embedding, or contact form requiring an email client after data entry.

## Deployment

The existing GitHub Actions workflow deploys `dist/` to GitHub Pages when `main` is pushed. `vercel.json` remains available for the existing optional Vercel workflow. Local edits do not deploy automatically until committed and pushed.

Navigation follows Background → Experience → Projects → Contact. Education, research and toolkit sit within Background; employer case studies sit within Experience; Selected projects and Currently building are subsections of Projects. Their active navigation states follow the same hierarchy.
