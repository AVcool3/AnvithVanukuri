# Anvith Vanukuri — personal site

A static, hand-built site with two versions that share one content file (`js/data.js`):

- **`index.html`, the homepage:** a small 3D solar system. Your name over a blocky
  Earth, with Mars, Jupiter and Venus to fly to. See "The solar-system version" below.
- **`classic.html`, the "plain version":** the observatory-notebook scroll page
  (`styles.css`, `script.js`). The homepage links to it, and sends people there
  automatically if their device can't run 3D.

No build step, no dependencies. Serve the folder and open it:

```
python3 -m http.server 8000
```

## The notebook page (`classic.html`)

The page is styled as an "observatory notebook" — warm paper and graphite ink in light
mode, warm charcoal in dark mode (follows your OS). It leans on the through-line in
the resume: measuring double-star orbits, then measuring risk and position sizes.

Calm graphics, all drawn in code:

- a slow double-star orbit in the hero (SVG + CSS animation)
- an efficient-frontier curve that draws itself as you scroll (SVG, `stroke-dashoffset`)
- a sparse field of specks on a `<canvas>` that parallaxes gently behind the page

Scrollable parts:

- **Ledger** (experience) scrolls sideways — drag, arrow buttons, or arrow keys
- **Margins** (skills / involvement) drift as slow marquee lines
- every section fades up as it enters view; the thin bar at the top tracks progress

All motion respects `prefers-reduced-motion`.

## Editing content

Everything that isn't static copy comes from the `profile` object in
`js/data.js`, which both versions of the site read. In `script.js`, each section
has a `render*()` function that turns the data into DOM — if you've used React, think `profile` = props and each `render*()` =
a component.

| Section        | Edit                                      |
| -------------- | ----------------------------------------- |
| Hero           | `profile.name / location / program / statement`, `profile.socials` (`hero: true`) |
| 01 Notes       | `profile.about` (array of paragraphs), `profile.marginNote` |
| 02 Shelf       | `profile.books` (fill in a book's `take` to show your own note) |
| 03 Questions   | `profile.readings` |
| 04 Markets     | `profile.markets` |
| 05 Now         | copy is in `classic.html` under `<section id="now">` |
| 06 Ledger      | `profile.experiences` (sorted newest → oldest automatically) |
| 07 Papers      | `profile.publications` (sorted newest first; `glyph: "stars"` or `"frontier"`) |
| 08 Transcript  | `profile.courses` |
| 09 Margins     | `profile.skills / activities` |
| 10 Builds      | `profile.projects` |
| 11 Hello       | `profile.socials` |

Colors, fonts, and spacing all live in the `:root` block at the top of `styles.css`.
The orbit speed is `animation: orbit 48s` in `styles.css` (match the caption in `classic.html`).

## The solar-system version (`index.html`)

The homepage, in 3D: your name over a blocky Earth, and three more planets you can
fly to. It reads the same `js/data.js` as the notebook page, so editing content
there updates both versions.

To swap which version is the homepage, rename the two HTML files back and flip the
two `classic.html` links in `index.html` and the `./` link in the notebook footer.

| Planet  | What lives there                          | Files                                             |
| ------- | ----------------------------------------- | ------------------------------------------------- |
| Earth   | philosophy (the tree), about me, contact  | `js/planets/earth.js`, `css/planets/earth.css`     |
| Mars    | StudioHone, engineering roles, stack, builds | `js/planets/mars.js`, `css/planets/mars.css`    |
| Jupiter | market thesis + pitches, finance roles on the moons | `js/planets/jupiter.js`, `css/planets/jupiter.css` |
| Venus   | research papers                           | `js/planets/venus.js`, `css/planets/venus.css`     |

- `js/core.js` is the engine: sky, camera, flights between planets, markers, panels,
  the bottom nav and the URL (`#/mars/stack`). Its `SETTINGS` block at the top holds
  the numbers worth tuning (flight time, zoom, which planet is home).
- `js/kit.js` is the shared toolkit for building blocky things.
- `css/space.css` styles the shared chrome; each planet's CSS is scoped to
  `body[data-planet="…"]` so one planet's look can't leak into another.
- `docs/PLANET_GUIDE.md` explains how a planet is put together, and how to add one.
- Which role shows on which planet is the `planets: [...]` list on each entry of
  `profile.experiences`.
- Three.js is vendored in `vendor/three/`, so there is still no build step.

Handy URL switches: `?planet=mars`, `?open=stack`, `?fx=0` (no glow, faster),
`?still=1` (no motion). To take a screenshot from the command line:

```
NODE_PATH=$(npm root -g) node tools/shot.cjs --planet jupiter --open thesis --out shot.png
```
