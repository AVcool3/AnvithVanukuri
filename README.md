# Anvith Vanukuri: Personal Website

A personal site built with React + Vite. It covers the books, papers and ideas I keep coming back to, more than my résumé.

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL it prints (usually http://localhost:5173).

## Where to edit things

All the words live in `src/data/`, so you rarely need to touch the components.

| File | What's in it |
|---|---|
| `src/data/profile.js` | Name, hero summary, About paragraphs, social links, the questions the hero pill types out |
| `src/data/books.js` | The bookshelf. Fill in `take` to add your own note to a book. |
| `src/data/papers.js` | Papers: central question + "My take" |
| `src/data/markets.js` | Market thesis, the two charts, and the pitch cards |
| `src/data/work.js` | Research papers and the experience list |

Layout lives in `src/components/` (one file per section), and the page order is in `src/App.jsx`.
Styles are in `src/styles.css`. Files in `public/` (favicon, PDFs, CNAME) are served as-is.

## Deploying

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main`.
One-time setup: **Settings → Pages → Source → GitHub Actions**.
