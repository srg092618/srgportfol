# srgportfol.io

[![Deploy site to GitHub Pages](https://github.com/srg092618/srgportfol/actions/workflows/pages.yml/badge.svg)](https://github.com/srg092618/srgportfol/actions/workflows/pages.yml)

Source for the data science portfolio of Steven Goncalves: **[srgportfol.io](https://srgportfol.io)**.

The site presents live, interactive versions of my projects rather than screenshots: a
disease forecasting dashboard with calibrated uncertainty, a 3D walk from a random forest to
k-means clusters, and a set of model demos that run in the browser. It is plain HTML, CSS and
JavaScript with no build step, deployed to GitHub Pages by GitHub Actions.

**Featured project:** [disease-forecasting](https://github.com/srg092618/disease-forecasting),
a tested pipeline that forecasts malaria, HIV and Ebola disease in Africa and scores every
model against history it had not seen.

## Tech stack

HTML, CSS and vanilla JavaScript (canvas and SVG charts), three.js for the 3D demo, Python
(pandas, scikit-learn) for the data-generation scripts, pytest, GitHub Actions and GitHub Pages.

## What's on the site

| Section | What it shows | Where it lives |
|---|---|---|
| SAFE | Live chart of new HIV infections with gradient-boosting forecast and its 50/80/95% intervals | `site/assets/main.js`, data in `site/assets/hero-data.js` |
| Forecasting | The full epicast dashboard (malaria, HIV, Ebola disease) in a frame | `site/demos/disease-forecasting/index.html` |
| Visualizations | "From forest to clusters": random forest and k-means on 64-D digits, in 3D | `site/demos/forest-to-clusters/index.html` |
| Model lab | Six interactive model demos built for PRONOME, shown one at a time | `site/demos/model-lab/index.html` |
| About, Contact | Bio, experience, tools, contact buttons | `site/index.html` |

```
site/
  index.html            the page
  assets/site.css       design tokens (colors, fonts) and layout
  assets/main.js        contact links, hero chart, model lab tabs
  assets/hero-data.js   generated data for the hero chart
  demos/                self-contained demo pages, each embedded with an <iframe>
  404.html, favicon.svg, robots.txt, .nojekyll
scripts/
  build_hero_data.py    rebuilds hero-data.js from a disease-forecasting run
  health_archetypes/    in progress: clusters countries into health-system archetypes
tests/                  tests for the health-archetypes pipeline
docs/
  deployment.md         GitHub Pages and the srgportfol.io DNS records
.github/workflows/
  pages.yml             publishes site/ on every push to main
```

## Run locally

```
python -m http.server 8000 --directory site
```

Then open http://localhost:8000. The demos load inside frames, so they need a local server
like this rather than opening `index.html` directly. Deployment and DNS steps are in
[docs/deployment.md](docs/deployment.md).

## Updating the demos

**Forecasting dashboard.** After a new `python -m epicast run` in the disease-forecasting repo:

```
cp ../disease-forecasting/outputs/dashboard.html site/demos/disease-forecasting/index.html
python scripts/build_hero_data.py ../disease-forecasting/outputs
```

Then update the numbers in the "Featured project" tiles in `site/index.html` if the
metrics changed (`outputs/metrics_overall.csv`).

**Model lab.** `site/demos/model-lab/index.html` is a copy of the PRONOME site with a short
block added after `<body>`. When the page is inside a frame it adds the class `embed`, which
hides the PRONOME header, footer and "Where it is used" sections. To refresh it from a newer
PRONOME page, copy the new page in and paste that block after `<body>` again.

**Forest to clusters.** Replace `site/demos/forest-to-clusters/index.html` with the new
version. It loads three.js from cdnjs.

## Changing the look

All colors are CSS variables at the top of `site/assets/site.css`, with a dark-mode set
below them. The hero chart reads `--band` (forecast) and `--hist` (history), so changing
those recolors it.

## Contact buttons

The email and LinkedIn buttons in the Contact section read `CONTACT` at the top of
`site/assets/main.js`. Each button stays hidden until its value is filled in.

