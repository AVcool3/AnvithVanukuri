# How a planet is built

The space version of the site is one shared engine plus one file pair per planet.

```
index.html            the page shell (canvas, title, markers, panel, nav)
css/space.css         shared styles for that shell
js/core.js            the engine: sky, camera, flights, markers, panel, URL
js/kit.js             shared toolkit: voxelSphere, voxelModel, atmosphere, noise, el()
js/rocket.js          the contact rocket every planet has (hotspot id "hello")
js/data.js            ALL personal content (one `profile` object)
js/planets/<id>.js    one planet: how it looks + what its panels say
css/planets/<id>.css  that planet's design (title, markers, panels, mood layer)
tools/shot.cjs        screenshot tool for checking your work
```

A planet never touches the engine. It exports one object and the engine does the rest.

## The planet object

```js
// js/planets/mars.js
import * as THREE from "three";
import { voxelSphere, voxelModel, fillBox, placeOnSurface, latLon, atmosphere, glowSprite, makeNoise, mulberry32, el, linkAttrs, ease, SUN_DIR } from "../kit.js";

export default {
  id: "mars",                 // must match the file name
  name: "Mars",               // shown in the nav and travel readout
  role: "tech",               // one or two words under the name in the nav
  title: "Mars",              // the big title when you arrive
  kicker: "third stop · tech",// small line above the title
  tagline: "…",               // italic line under the title
  fonts: "https://fonts.googleapis.com/css2?family=…&display=swap", // extra fonts, or null
  radius: 8.5,                // world size. Keep the value you were given.
  tilt: 25,                   // axial tilt in degrees
  autoRotate: 0.035,          // idle spin in radians/second
  homeShift: 0.1,             // how far below center the planet sits (share of screen height)
  theme: {
    accent: "#d9653a",        // nav dot, marker dots, focus rings
    sky: "#ffd9c8",           // tint multiplied over the starry backdrop while you're here
  },

  // Called once. Build your 3D objects and return them.
  build(ctx) {
    return {
      group,       // THREE.Group — everything that turns when the planet is dragged
      orbit,       // optional THREE.Group — things that should NOT turn with the surface
                   // (atmosphere glow, moons, rings, clouds that drift on their own)
      hotspots,    // array, see below
      update(dt, time, state) {},  // optional, every frame. dt = seconds since last frame,
                                   // time = seconds since load,
                                   // state = { active, panelOpen, hotspot }
      onEnter() {}, onLeave() {},  // optional, when the camera arrives / departs
    };
  },

  // Called when a marker is opened. Fill `body` with DOM. May return a cleanup function
  // (called when the panel closes) to stop timers or animations you started.
  renderPanel(hotspotId, body, ctx) {},
};
```

`ctx` (passed to both functions): `{ THREE, kit, profile, renderer, camera, scene, sunDir, isMobile, reducedMotion, detail, travelTo(id), openHotspot(id), closePanel() }`.
`ctx.detail` is 1 on desktop and about 0.78 on phones: multiply your voxel counts by it.

## Hotspots

```js
{
  id: "lab",            // used in the URL: #/mars/lab
  label: "StudioHone",  // marker text (short)
  hint: "the lab",      // small italic line under it (optional)
  anchor,               // THREE.Object3D — the marker floats over this point.
                        // Put it a little ABOVE the thing it marks.
  object,               // optional Object3D — clicking this 3D object opens the hotspot too
  kind: "surface",      // "surface" (default): the planet turns to bring it to the top.
                        // "orbit": for moons / floating things; the camera looks at the anchor instead.
  focusAngle: 46,       // surface only: how far up the globe it ends up, in degrees from
                        // dead-center. ~45-60 shows things standing up on the horizon.
  focusHeight: 0.82,    // where the camera looks, as a share of the radius along that direction
  zoom: 0.6,            // camera distance while open, as a share of the normal distance
  layout: "side",       // "side" (panel on the right; bottom sheet on phones) or "full" (whole screen)
  onOpen() {}, onClose() {},  // optional
}
```

Orientation: `latLon(lat, lon)` gives a direction. `lon 0` faces the camera when the planet
first appears, `lat +90` is the north pole. So something at `latLon(35, 0)` is visible, upper-middle, on arrival.

## The contact rocket

Every planet has the same rocket, and its hotspot id is always `hello` (the "contact"
link in the top bar opens `hello` on whichever planet you are at).

```js
import { makeRocket } from "../rocket.js";

const rocket = makeRocket({ cube: 0.09, reducedMotion: ctx.reducedMotion }); // 21 cubes tall
placeOnSurface(rocket.group, latLon(10, 30), groundHeight);
group.add(rocket.group);
hotspots.push({ id: "hello", label: "Contact", anchor: rocket.anchor, object: rocket.hit,
                onOpen: () => rocket.launch(), onClose: () => rocket.land() });
// in update():  rocket.update(dt, time);
// in renderPanel():  if (id === "hello") -> a page of links built from profile.socials
```

## Styling rules

- Everything in your CSS file must start with `body[data-planet="<id>"]` (or
  `.panel[data-planet="<id>"]`, `.marker[data-planet="<id>"]`) so it can't leak onto other planets.
- You may restyle the shared chrome for your planet: `.title`, `.title-kicker`, `.title-name`,
  `.title-tagline`, `.marker` (+ `-dot`, `-text`), `.panel`, `.panel-body`, `.panel-close`, `.ambient`
  (a full-screen layer above the canvas for haze / dust / vignette), `.hint`.
- Side panel width: set `--panel-w` on `body[data-planet="<id>"]` (default `min(46vw, 42rem)`).
- On phones (`max-width: 760px`) the side panel is a bottom sheet 70% of the screen tall.
- Respect `prefers-reduced-motion`.

## Checking your work

```bash
NODE_PATH=$(npm root -g) node tools/shot.cjs --planet mars --out /some/dir/mars.png
NODE_PATH=$(npm root -g) node tools/shot.cjs --planet mars --open lab --out /some/dir/mars-lab.png
NODE_PATH=$(npm root -g) node tools/shot.cjs --planet mars --open lab --scroll 900 --out …
NODE_PATH=$(npm root -g) node tools/shot.cjs --planet mars --open lab --size 390x844 --out …
```

It prints `{"out": …, "problems": […]}`. `problems` lists JavaScript errors: it must be empty.
The page freezes the idle spin for screenshots (`?still=1`), so shots are repeatable.

## Budget

- About 30,000 cubes per planet on desktop, all in a handful of `InstancedMesh`es.
- `update()` runs every frame: move/rotate groups, animate a few hundred instances, tweak
  uniforms. Never rebuild a big mesh there.
- Glow: a material with `emissive` + `emissiveIntensity` above ~1.5 blooms. Use it sparingly
  (lava, lamps, windows, engines) — it's what makes night sides feel alive.
