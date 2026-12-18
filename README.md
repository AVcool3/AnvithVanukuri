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

- **Experience** scrolls sideways — drag, arrow buttons, or arrow keys
- **Skills, Activities & Hobbies** drift as slow marquee lines
- every section fades up as it enters view; the thin bar at the top tracks progress

All motion respects `prefers-reduced-motion`.

## Editing content

Everything that isn't static copy comes from the `profile` object in
`js/data.js`, which both versions of the site read. In `script.js`, each section
has a `render*()` function that turns the data into DOM — if you've used React, think `profile` = props and each `render*()` =
a component.

| Section        | Edit                                      |
| -------------- | ----------------------------------------- |
| Hero              | `profile.name / location / program / statement`, `profile.socials` (`hero: true`) |
| 01 About          | `profile.about` (array of paragraphs) |
| 02 Reading        | `profile.books` (fill in a book's `take` to show your own note) |
| 03 Philosophy     | `profile.readings` (`question` is the author's, `take` is your view) |
| 04 Markets        | `profile.markets` (`thesis`, `disclaimer`, `pitches`) |
| 05 StudioHone     | copy is in `classic.html` under `<section id="now">` |
| 06 Experience     | `profile.experiences` (sorted newest → oldest automatically) |
| 07 Research       | `profile.publications` (sorted newest first; `glyph: "stars"` or `"frontier"`) |
| 08 Coursework     | `profile.courses` |
| 09 Skills, Activities & Hobbies | `profile.stack`, `profile.skills`, `profile.languages`, `profile.activities`, `profile.hobbies` |
| 10 Projects       | `profile.projects` |
| 11 Contact        | `profile.socials` |

The menu at the top links to seven of these; edit the `<ul id="nav-links">` list in
`classic.html` to change which.

**Writing rule for both versions:** the design is elaborate, so the words stay plain.
State facts in your own voice; no metaphors, slogans, or invented connections between
interests. Space-themed wording belongs in the visuals, not the copy.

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
| Earth   | philosophy, about me (with hobbies)       | `js/planets/earth.js`, `css/planets/earth.css`     |
| Mars    | StudioHone, engineering experience, stack, projects (the greenhouse) | `js/planets/mars.js`, `css/planets/mars.css`    |
| Jupiter | pitches and write-ups, finance roles on three moons | `js/planets/jupiter.js`, `css/planets/jupiter.css` |
| Venus   | research papers and the portfolio project | `js/planets/venus.js`, `css/planets/venus.css`     |

- `js/core.js` is the engine: sky, camera, flights between planets, markers, panels,
  the bottom nav and the URL (`#/mars/stack`). Its `SETTINGS` block at the top holds
  the numbers worth tuning (flight time, zoom, which planet is home).
- `js/kit.js` is the shared toolkit for building blocky things.
- `js/rocket.js` is the contact rocket. Every planet has one: its marker says "Contact",
  opening it launches the rocket and closing the page lands it. Each planet draws its own
  contact page from `profile.socials`. Colors, shape and timing are at the top of that file.
- `css/space.css` styles the shared chrome; each planet's CSS is scoped to
  `body[data-planet="…"]` so one planet's look can't leak into another.
- `docs/PLANET_GUIDE.md` explains how a planet is put together, and how to add one.
- Which role shows on which planet is the `planets: [...]` list on each entry of
  `profile.experiences`. If a role is on two planets, `notesOn` picks which notes
  each planet shows. Role notes are kept short and general; a role's hidden `tools`
  list is what links it to the tools on the Mars "Stack" page.
- Three.js is vendored in `vendor/three/`, so there is still no build step.

Handy URL switches: `?planet=mars`, `?open=stack`, `?fx=0` (no glow, faster),
`?still=1` (no motion). To take a screenshot from the command line:

```
NODE_PATH=$(npm root -g) node tools/shot.cjs --planet jupiter --open thesis --out shot.png
```
