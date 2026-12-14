# Flight Plan prototype

**Live prototype:** https://anniapavli.github.io/flight-plan-prototype-v1/

A browser prototype with two parts:

- **Physical exhibition:** the tree, information arch and chimney, two bird inspections, four puzzles (Match the Food, Guide the Beetle, Which Chimney Is a Home?, Pull for Insects), fact cards and a QR transition.
- **Phone missions:** the Red-headed Woodpecker (Food → Habitat → Protect) and the Chimney Swift (Habitat → Food → Protect).

Plain HTML, CSS and ES modules; no framework and no dependencies (Node 18+ only for the scripts).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on http://localhost:4173 |
| `npm test` | Logic and asset tests |
| `npm run build` | Static site in `dist/` with relative paths, so it works at a domain root or in a sub-folder |
| `npm run serve:dist` | Serves `dist/` strictly (case-sensitive, 404 on missing files). `BASE=/flight-plan-prototype-v1/` mimics GitHub Pages |

Every push to `main` runs the tests, builds `dist/` and deploys it to GitHub Pages (`.github/workflows/pages.yml`).

Illustrations are first drafts; swift artwork and facts are awaiting expert review.
