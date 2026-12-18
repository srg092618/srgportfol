# srgportfol.io

[![Deploy site to GitHub Pages](https://github.com/srg092618/srgportfol/actions/workflows/pages.yml/badge.svg)](https://github.com/srg092618/srgportfol/actions/workflows/pages.yml)

Source for the data science portfolio of Steven Gonçalves: **[srgportfol.io](https://srgportfol.io)**.

The site presents live, interactive versions of my projects rather than screenshots: a
disease forecasting dashboard with calibrated uncertainty, a 3D walk from a random forest to
k-means clusters, and a set of model demos that run in the browser.

**Featured project:** [disease-forecasting](https://github.com/srg092618/disease-forecasting),
a tested pipeline that forecasts malaria, HIV and Ebola disease in Africa and scores every
model against history it had not seen.

## What's on the site

| Section | What it shows |
|---|---|
| Forecast preview | New HIV infections with a gradient-boosting forecast and its 50%, 80% and 95% intervals, drawn live |
| Disease forecasting | The full forecasting dashboard: malaria, HIV and Ebola disease, with a zoomable map of Africa |
| From forest to clusters | A random forest, its proximity space and k-means on 64-dimensional data, shown in 3D |
| Health-system archetypes | k-means on 11 WHO and World Bank health indicators for 192 countries, shown in 3D, with each archetype's profile |
| Model lab | Six interactive demos built for PRONOME, my data science practice; each shows a method on example data and writes out its equations |
| About | Background, experience and tools |

## How it's built

* Built with HTML, CSS and JavaScript. Charts are drawn with canvas and SVG, and the 3D view
  is rendered with three.js.
* The forecasting dashboard is produced by `epicast`, the Python forecasting package in
  [disease-forecasting](https://github.com/srg092618/disease-forecasting) (pandas, NumPy,
  SciPy, statsmodels, scikit-learn).
* Each demo is a self-contained page, so it can be shared or embedded on its own.
* Python scripts (pandas, scikit-learn) generate the chart data from the
  [disease-forecasting](https://github.com/srg092618/disease-forecasting) outputs and from
  public WHO and World Bank indicators, with pytest tests.
* GitHub Actions publishes the site to GitHub Pages on every push to `main`.

## Repository layout

```
site/        the published site: page, styles, scripts and the demo pages
scripts/     Python scripts that generate the chart data
tests/       tests for the data scripts
.github/     the deployment workflow
```

## Author

Steven Gonçalves, data scientist. Portfolio: [srgportfol.io](https://srgportfol.io).
