# Anvith Vanukuri — personal site

A static, hand-built portfolio: `index.html`, `styles.css`, `script.js`, and `assets/`.
No build step, no dependencies. Serve the folder and open it:

```
python3 -m http.server 8000
```

## The idea

The site is styled as an "observatory notebook" — warm paper and graphite ink in light
mode, warm charcoal in dark mode (follows your OS). It leans on the through-line in
the resume: measuring double-star orbits, then measuring risk and position sizes.

Calm graphics, all drawn in code:

- a slow double-star orbit in the hero (SVG + CSS animation)
- an efficient-frontier curve that draws itself as you scroll (SVG, `stroke-dashoffset`)
- a sparse field of specks on a `<canvas>` that parallaxes gently behind the page

Scrollable parts:

- **Ledger** (experience) scrolls sideways — drag, arrow buttons, or arrow keys
- **Margins** (skills / involvement / interests) drift as three slow marquee lines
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
| 02 Now         | copy is in `index.html` under `<section id="now">` |
| 03 Ledger      | `profile.experiences` (sorted newest → oldest automatically) |
| 04 Papers      | `profile.publications` (sorted newest first; `glyph: "stars"` or `"frontier"`) |
| 05 Transcript  | `profile.courses` |
| 06 Margins     | `profile.skills / activities / interests` |
| 07 Builds      | `profile.projects` |
| 08 Hello       | `profile.socials` |

Colors, fonts, and spacing all live in the `:root` block at the top of `styles.css`.
The orbit speed is `animation: orbit 48s` in `styles.css` (match the caption in `index.html`).

## The solar-system version (`space.html`)

A second version of the site, in 3D: your name over a blocky Earth, and three more
planets you can fly to. It reads the same `js/data.js`, so editing content there
updates both versions.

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
