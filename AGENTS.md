# AGENTS.md

## Cursor Cloud specific instructions

This repository is a fully static personal website. There is no package
manager, build step, dependency manifest, lint config, or test suite. It has two
pages: `index.html` (the homepage, a 3D solar system) and `classic.html` (the plain
"notebook" version: `styles.css` + `script.js`). Both read `js/data.js`.

### Running the site (development)

Serve the directory with any static file server and open it in a browser. Both
pages load JavaScript modules, so they must be served over HTTP (`file://` will not work):

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000/` (3D homepage) or `http://localhost:8000/classic.html`.

### Lint / test / build

There are none. There is nothing to install, build, or test. Editing content is done
directly in the `profile` object in `js/data.js` (see `README.md`).

### The 3D version

`index.html` is the Three.js version of the site. Its engine is `js/core.js`; each planet is one file in `js/planets/`
plus one in `css/planets/`. Read `docs/PLANET_GUIDE.md` before changing a planet.
`tools/shot.cjs` takes screenshots of it and reports console errors (it needs
Playwright; see the README).
