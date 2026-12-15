# Omkar Phopale: portfolio

A game-lobby portfolio: a 3D voxel room built with three.js, with case studies that open on the laptop.
Live at https://omkar-pho.github.io/portfolio/.

It is an [Astro](https://astro.build) site that builds to one static page. The room, the case studies, About,
the résumé and Get in Touch are all on that page and are reached by the part after `#`
(`#augmont`, `#about`, `#resume`, `#contact`…).

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:4321/portfolio/. `npm run build` writes the site to `dist/`; `npm run preview` serves that build.

## Where things are

| What | Where |
| --- | --- |
| Words, links, numbers, case studies | `src/content/*.json` (checked against the schemas in `src/content.config.ts` on every build) |
| Colours, spacing, type sizes | CSS variables in `src/styles/tokens.css` |
| All other styles | `src/styles/global.css` |
| Page shell (head, title, description, link previews, tab icons) | `src/layouts/Layout.astro` |
| The page | `src/pages/index.astro` |
| The page for addresses that don't exist | `src/pages/404.astro` (its words are under `notFound` in `src/content/ui.json`) |
| Link-preview picture, tab icons | `public/share.png` (the first screen at 1200 × 630), `public/favicon.svg`, `public/favicon-32.png`, `public/apple-touch-icon.png` (all from the top-bar face) |
| Sections | `src/components/` (`room/`, `overlays/`, `case/`, `resume/`, `about/`, `Contact.astro`) |
| The 3D room | `src/scripts/lobby.js` |
| Routing, panels, About, case-study effects, dialogs, contact form | `src/scripts/portfolio.js` |
| Pixel face and icons | `src/scripts/pixels.js` |
| Screens, résumé PDF, fonts | `public/img/`, `public/files/`, `public/assets/fonts/` |

## Deploy

`.github/workflows/deploy.yml` builds the site as a check on every pull request into `main`, and builds and publishes it on every push to `main`.
In the repository's Settings → Pages, the source must be **GitHub Actions**.
