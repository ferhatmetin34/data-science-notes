# Data Science Notes

**Site: https://ferhatmetin34.github.io/data-science-notes/**

Interactive, bilingual (Turkish / English) study site covering data science and machine learning topic by topic, with simulations.

Plain static files, no build step. Served with GitHub Pages from the repository root.

- `curriculum.js`: topic order and titles
- `content/tr/`, `content/en/`: topic pages in Markdown (`<!-- sim -->` and `<!-- fig:name -->` mark where interactive parts go)
- `sims.js`: simulations and figures
- `app.js`: rendering and routing

Run locally: `python -m http.server`, then open http://localhost:8000
