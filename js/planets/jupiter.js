/* ==========================================================================
   js/planets/jupiter.js  —  JUPITER  ·  finance
   --------------------------------------------------------------------------
   The giant. Markets as weather: wide bands of cloud that slide past each
   other at different speeds, a storm that has lasted centuries, and four
   moons held in orbit.

   What lives where:
     The Great Red Spot  -> the market thesis + the six pitches   (#/jupiter/thesis)
     Io                  -> Equi (upcoming)                       (#/jupiter/io)
     Europa              -> InPlay Global                         (#/jupiter/europa)
     Ganymede            -> Balyasny Asset Management             (#/jupiter/ganymede)
     Callisto            -> the Modern Portfolio Theory paper     (#/jupiter/callisto)

   All the words about you come from `profile` in js/data.js. Nothing in this
   file states a fact about you; it only arranges what is in the data.
   The look of the panels is in css/planets/jupiter.css.

   Contents (search for the heading to jump):
     1. SETTINGS        -> size, speeds, where the storm sits (the knobs)
     2. COLORS + BANDS  -> the palette and the list of belts and zones
     3. CLOUDS          -> what color a cube is at a given latitude/longitude
     4. GLOBE           -> building the planet as stacked, separately turning slabs
     5. STORM           -> the Great Red Spot's animated swirl
     6. LIGHTNING       -> brief flashes in the dark belts
     7. RING            -> the faint ring and its dust
     8. MOONS           -> Io, Europa, Ganymede, Callisto (sizes, orbits, colors)
     9. THE PLANET      -> the object js/core.js reads. Inside build(), in order:
                           the globe, the Great Red Spot, lightning, night shade,
                           atmosphere + ring, moons (and their shadows on the
                           clouds), hotspots, the per-frame update (which also
                           tidies the marker labels), and a small `debug` handle
    10. PANELS          -> what each marker shows when opened

   Quick recipes:
     Bigger / smaller on screen ......... GIANT (section 1)
     Chunkier or finer cubes ............ VOXELS (section 1)
     Faster or slower weather ........... FLOW (section 1), or a slab's `speed` (section 2)
     Recolor a belt ..................... P and BANDS (section 2)
     Move or resize the storm ........... SPOT (section 1)
     More or less lightning ............. LIGHTNING (section 6)
     A moon's size, orbit, speed ........ MOONS (section 8)
     Where a moon poses when opened ..... `show` in MOONS (section 8)
   ========================================================================== */
import * as THREE from "three";
import { voxelSphere, voxelMaterial, atmosphere, glowSprite, makeNoise, mulberry32, latLon, el, linkAttrs, SUN_DIR } from "../kit.js";

/* ==========================================================================
   1. SETTINGS
   ========================================================================== */

// js/core.js frames every planet to the same size on screen. Jupiter should
// loom, so its cloud tops are built this much bigger than the `radius` the
// engine is told about. 1 = same size on screen as the other planets.
const GIANT = 1.45;
const GIANT_PHONE = 1.3; // a little less on phones, where it already fills the width

const VOXELS = 38; // cubes from the center to the cloud tops. Lower = chunkier (and faster).
const TILT = 7; // axial tilt in degrees (the ring and the moons share it)

// How fast the cloud bands slide. 1 = as designed, 0.5 = half speed, 0 = frozen.
const FLOW = 1;

// The Great Red Spot: where it sits and how big it is (all in degrees).
const SPOT = { lat: -21, lon: 14, rx: 10.5, ry: 7.2 };
const SPOT_SPEED = 0.42; // how fast its arms turn

// The direction the camera always looks from (the same numbers js/core.js uses).
const VIEW = new THREE.Vector3(0, 0.2, 1).normalize();

// "Screen up" for that camera direction (used to float labels above the moons).
const VIEW_UP = new THREE.Vector3(0, 1, 0).addScaledVector(VIEW, -VIEW.y).normalize();

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const DEG = Math.PI / 180;
const wrap180 = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ==========================================================================
   2. COLORS + BANDS
   Change a hex value here and the whole planet follows.
   ========================================================================== */
const C = (hex) => new THREE.Color(hex);
const P = {
  cream: C("#dfcc9f"), // the bright zones
  warm: C("#d0b078"), // zones leaning ochre
  pale: C("#cbbfa6"), // zones leaning grey
  ochre: C("#bd8a48"),
  sienna: C("#a15f36"), // the main belts
  rust: C("#874326"),
  red: C("#9c4529"), // the thin reddish north temperate belt
  umber: C("#5d3220"), // the darkest lanes
  blue: C("#8193a4"), // festoons and polar haze (pale blue-grey)
  slate: C("#56677c"),
  taupe: C("#87766a"), // dusky high latitudes
  dusk: C("#6a6260"),
  white: C("#ece2cb"), // white ovals and the Red Spot's collar
};

// The belts and zones from the north pole to the south pole.
//   to    = latitude of the band's southern edge
//   a, b  = the two colors its streaks are mixed from
//   dark  = true for belts (lightning only strikes in these)
//   kind  = bands with extra features, see cloudColor() below
const BANDS = [
  { to: 63, a: P.slate, b: P.blue, kind: "polar", dark: true },
  { to: 53, a: P.taupe, b: P.dusk, dark: true },
  { to: 46, a: P.pale, b: P.cream },
  { to: 40, a: P.sienna, b: P.umber, dark: true },
  { to: 31, a: P.cream, b: P.pale },
  { to: 25, a: P.red, b: P.rust, dark: true },
  { to: 17.5, a: P.cream, b: P.warm },
  { to: 7, a: P.rust, b: P.sienna, kind: "neb", dark: true },
  { to: -7, a: P.cream, b: P.warm, kind: "equator" },
  { to: -12.5, a: P.sienna, b: P.rust, dark: true },
  { to: -15.5, a: P.ochre, b: P.warm },
  { to: -21, a: P.rust, b: P.umber, kind: "seb", dark: true },
  { to: -29, a: P.cream, b: P.pale },
  { to: -35, a: P.sienna, b: P.umber, dark: true },
  { to: -41, a: P.warm, b: P.cream },
  { to: -47, a: P.umber, b: P.sienna, kind: "pearls", dark: true },
  { to: -56, a: P.taupe, b: P.dusk, dark: true },
  { to: -90, a: P.slate, b: P.blue, kind: "polar", dark: true },
];

// The slabs that actually turn. Each one is a stack of whole cube layers
// between two latitudes, and each has its own speed, so features slide past
// one another (Jupiter's "differential rotation").
//   to     = latitude of the slab's southern edge
//   speed  = radians per second, measured against the Great Red Spot's slab.
//            + is eastward (left to right on the near side), - is westward.
// The slab that holds the Great Red Spot must stay at speed 0 so the storm
// stays where the camera expects it.
const SLABS = [
  { to: 64, speed: 0.006 },
  { to: 53, speed: -0.005 },
  { to: 46, speed: 0.011 },
  { to: 40, speed: 0.004 },
  { to: 31, speed: 0.015 },
  { to: 25, speed: 0.042 }, // the fastest jet on the planet
  { to: 17.5, speed: 0.017 },
  { to: 12, speed: -0.009 },
  { to: 7, speed: 0.022 },
  { to: 0, speed: 0.036 }, // the equator runs ahead of everything else
  { to: -7, speed: 0.031 },
  { to: -12.5, speed: 0.016 },
  { to: -29.5, speed: 0 }, // <- the Great Red Spot's slab
  { to: -35, speed: 0.01 },
  { to: -41, speed: -0.006 },
  { to: -47, speed: 0.013 },
  { to: -56, speed: 0.004 },
  { to: -66, speed: -0.005 },
  { to: -90, speed: 0.006 },
];

/* ==========================================================================
   3. CLOUDS
   cloudColor(lat, lon) answers "what color is the cloud deck here?".
   It starts from the band table, bends the band edges with noise so they
   wave, streaks each band along its length, then paints the special
   features on top: festoons, rifts, ovals, the Red Spot's wake.
   ========================================================================== */
const noise = makeNoise(42);
const featureRand = mulberry32(1979); // 1979: Voyager 1's flyby

// How wavy the edges of the bands are, in degrees of latitude. 0 = ruler-straight.
const WAVES = {
  roll: 4.4, // long slow undulations (a few around the planet)
  ripple: 1.7, // shorter ripples on top
  dither: 1.0, // cube-by-cube raggedness right at an edge
};

// Blue-grey festoons: plumes that hang off the north belt into the equatorial zone.
const FESTOONS = Array.from({ length: 13 }, (_, i) => ({
  lon: i * (360 / 13) + (featureRand() - 0.5) * 12 - 180,
  reach: 5.5 + featureRand() * 3, // how far south the tail goes (degrees)
  sweep: 13 + featureRand() * 9, // how far west it trails (degrees)
}));

// Ovals: small storms. { lat, lon, rx, ry, color, rim }  (sizes in degrees)
const OVALS = [];
for (let i = 0; i < 9; i++) OVALS.push({ lat: -43.5, lon: -170 + i * 23 + featureRand() * 9, rx: 3.6, ry: 2.4, color: P.white }); // the "string of pearls"
OVALS.push({ lat: -33, lon: SPOT.lon + 44, rx: 5.2, ry: 3.2, color: C("#c08052"), rim: P.white }); // Oval BA, the "little red spot"
for (let i = 0; i < 5; i++) OVALS.push({ lat: 15.2, lon: -150 + i * 71 + featureRand() * 30, rx: 5.5, ry: 1.7, color: P.umber }); // dark "barges"
for (let i = 0; i < 4; i++) OVALS.push({ lat: 42.5, lon: -120 + i * 88 + featureRand() * 30, rx: 3.4, ry: 2.2, color: P.white });
for (let i = 0; i < 3; i++) OVALS.push({ lat: -59, lon: -100 + i * 120 + featureRand() * 40, rx: 4.5, ry: 2.6, color: P.blue });

const _c = new THREE.Color();
let _dark = false; // set by cloudColor(): was that a belt? (lightning uses it)

/** How far inside the Great Red Spot a point is: 0 = center, 1 = its edge. */
function spotDistance(lat, lon) {
  const du = (wrap180(lon - SPOT.lon) * Math.cos(lat * DEG)) / SPOT.rx;
  const dv = (lat - SPOT.lat) / SPOT.ry;
  return Math.sqrt(du * du + dv * dv);
}

function cloudColor(lat, lon, rnd) {
  const lonR = lon * DEG;
  const cx = Math.cos(lonR), sx = Math.sin(lonR);

  // 1. Wavy edges: nudge the latitude up and down with slow noise before
  //    looking up the band, so every edge undulates. Calmer toward the poles,
  //    where the bands are only a couple of cubes tall.
  const calm = smooth(30, 60, Math.abs(lat));
  const roll = noise.fbm(cx * 2.1 + 7, lat * 0.06, sx * 2.1, 2);
  const ripple = noise.noise3(cx * 7, lat * 0.16 + 3, sx * 7);
  const bent = lat + (WAVES.roll * roll + WAVES.ripple * ripple) * (1 - 0.8 * calm) + (rnd - 0.5) * WAVES.dither;

  let index = BANDS.length - 1;
  for (let i = 0; i < BANDS.length; i++) {
    if (bent > BANDS[i].to) {
      index = i;
      break;
    }
  }
  const band = BANDS[index];
  _dark = !!band.dark;

  // 2. Streaks: long thin smears along the band, snapped to three tones so
  //    they read as crisp strokes rather than a blur.
  const streak = noise.fbm(cx * 7.5, lat * 0.36, sx * 7.5, 3) * 0.5 + 0.5;
  const tone = Math.round(clamp01((streak - 0.32) * 2.6 + (rnd - 0.5) * 0.3) * 2) / 2;
  _c.copy(band.a).lerp(band.b, tone);

  // 3. A little shading across each band: belts get a darker lane along the
  //    edge nearer the pole, zones warm up toward their edges.
  const north = index === 0 ? 90 : BANDS[index - 1].to;
  const across = (bent - band.to) / (north - band.to); // 0 = southern edge, 1 = northern edge
  const poleward = lat >= 0 ? across : 1 - across;
  if (band.kind !== "polar") {
    if (band.dark && poleward > 0.7) _c.lerp(P.umber, 0.38);
    else if (!band.dark && (across < 0.16 || across > 0.84)) _c.lerp(P.ochre, 0.22);
  }

  if (band.kind === "polar") {
    // Mottled blue-grey with small pale swirls, like Juno's views of the poles.
    const k = Math.cos(lat * DEG);
    const blot = noise.fbm(cx * k * 5, Math.sin(lat * DEG) * 9, sx * k * 5, 3);
    if (blot > 0.16) _c.lerp(P.pale, 0.55);
    else if (blot < -0.2) _c.lerp(P.dusk, 0.6);
  }

  if (band.kind === "equator") {
    // A soft ochre line along the equator itself.
    if (Math.abs(bent + 0.6) < 1.7) _c.lerp(P.ochre, 0.5);
    // Festoons: a dark blue-grey root at the belt's edge with a tail curling south-west.
    if (lat > -3) {
      for (let i = 0; i < FESTOONS.length; i++) {
        const f = FESTOONS[i];
        const west = wrap180(f.lon - lon); // degrees west of the root
        if (west < -4 || west > f.sweep) continue;
        const along = clamp01(west / f.sweep);
        const tailLat = 7.4 - f.reach * Math.pow(along, 0.7);
        const width = 1.7 - along * 0.9;
        if (Math.abs(lat - tailLat) < width) _c.lerp(along < 0.3 ? P.slate : P.blue, 0.95 - along * 0.45);
      }
    }
  }

  if (band.kind === "neb") {
    // Rifts: bright tears through the north belt.
    const rift = noise.fbm(cx * 4 + 20, lat * 0.5, sx * 4, 2);
    if (rift > 0.3) _c.lerp(P.warm, 0.75);
  }

  // The Red Spot's wake: churned-up cloud trailing to the west of the storm.
  if (lat < -11 && lat > -21.5) {
    const west = wrap180(SPOT.lon - lon);
    if (west > 6 && west < 80) {
      const churn = noise.fbm(cx * 16, lat * 0.9, sx * 16, 2);
      const fade = 1 - smooth(38, 80, west);
      if (churn > 0.14) _c.lerp(P.cream, 0.85 * fade);
      else if (churn < -0.16) _c.lerp(P.umber, 0.6 * fade);
    }
  }

  // Ovals.
  for (let i = 0; i < OVALS.length; i++) {
    const o = OVALS[i];
    const dv = (lat - o.lat) / o.ry;
    if (dv > 1.5 || dv < -1.5) continue;
    const du = (wrap180(lon - o.lon) * Math.cos(lat * DEG)) / o.rx;
    const e = du * du + dv * dv;
    if (e < 1) {
      _c.copy(o.color);
      _dark = false;
    } else if (o.rim && e < 2) _c.copy(o.rim);
  }

  // The hollow the Great Red Spot sits in: a pale collar, with the belt pinched dark above it.
  const e = spotDistance(lat, lon);
  if (e < 1.6) {
    _dark = false;
    if (e < 1.24) _c.copy(P.cream).lerp(P.white, 0.35 + rnd * 0.65);
    else if (lat > SPOT.lat - 1.5) _c.copy(P.umber).lerp(P.rust, rnd);
  }
  return _c;
}

/* ==========================================================================
   4. GLOBE
   The planet is carved from a 3D grid of cubes like every other planet here,
   but it is then cut into horizontal slabs (see SLABS), one mesh per slab.
   Turning a slab about the planet's axis keeps every cube level, so slabs
   can slide past each other forever without rebuilding anything.
   ========================================================================== */
function buildGlobe({ N, size, rand }) {
  const pad = 3;
  const half = N + pad;
  const W = half * 2 + 1;
  const solid = new Uint8Array(W * W * W);
  const at = (x, y, z) => ((x + half) * W + (y + half)) * W + (z + half);

  // The Red Spot stands a cube or two above the cloud deck (a stepped dome).
  const domeAt = (lat, lon) => {
    const e = spotDistance(lat, lon);
    return e < 0.55 ? 2 : e < 1 ? 1 : 0;
  };

  // Pass 1: which cubes are solid.
  for (let x = -half; x <= half; x++)
    for (let y = -half; y <= half; y++)
      for (let z = -half; z <= half; z++) {
        const d = Math.sqrt(x * x + y * y + z * z);
        if (d > N + 2.5) continue;
        if (d <= N - 1) solid[at(x, y, z)] = 1;
        else if (d <= N + domeAt(Math.asin(y / d) / DEG, Math.atan2(x, z) / DEG)) solid[at(x, y, z)] = 1;
      }

  // Which slab each cube layer belongs to.
  const slabOf = new Int8Array(W);
  for (let y = -half; y <= half; y++) {
    const lat = Math.asin(Math.max(-1, Math.min(1, y / N))) / DEG;
    let s = SLABS.length - 1;
    for (let i = 0; i < SLABS.length; i++) {
      if (lat > SLABS[i].to) {
        s = i;
        break;
      }
    }
    slabOf[y + half] = s;
  }

  // Pass 2: keep the cubes you can see, color them, and sort them into slabs.
  const slabs = SLABS.map((def) => ({ def, positions: [], colors: [], sparks: [] }));
  const storm = []; // cubes inside the Great Red Spot (animated separately)
  const air = (x, y, z) => solid[at(x, y, z)] === 0;
  let tally = 0;

  for (let x = -half + 1; x < half; x++)
    for (let y = -half + 1; y < half; y++)
      for (let z = -half + 1; z < half; z++) {
        if (!solid[at(x, y, z)]) continue;
        let exposed = air(x + 1, y, z) || air(x - 1, y, z) || air(x, y + 1, z) || air(x, y - 1, z) || air(x, y, z + 1) || air(x, y, z - 1);
        if (!exposed) {
          // Where two slabs meet, the layer above will turn independently and
          // uncover cubes near its rim, so keep a slightly wider ring there.
          const s = slabOf[y + half];
          for (const dy of [1, -1]) {
            if (slabOf[y + dy + half] === s) continue;
            for (let dx = -1; dx <= 1 && !exposed; dx++) for (let dz = -1; dz <= 1; dz++) if (air(x + dx, y + dy, z + dz)) exposed = true;
          }
        }
        if (!exposed) continue;

        const d = Math.sqrt(x * x + y * y + z * z) || 1;
        const lat = Math.asin(y / d) / DEG;
        const lon = Math.atan2(x, z) / DEG;
        const rnd = rand();
        const slab = slabs[slabOf[y + half]];

        const e = spotDistance(lat, lon);
        if (e < 1) {
          const du = (wrap180(lon - SPOT.lon) * Math.cos(lat * DEG)) / SPOT.rx;
          const dv = (lat - SPOT.lat) / SPOT.ry;
          storm.push({ x: x * size, y: y * size, z: z * size, rho: e, theta: Math.atan2(dv, du), rnd });
          continue;
        }

        const color = cloudColor(lat, lon, rnd);
        const shade = 1 + (rnd - 0.5) * 0.07; // tiny per-cube variation
        slab.positions.push(x * size, y * size, z * size);
        slab.colors.push(color.r * shade, color.g * shade, color.b * shade);
        // Remember some belt cubes as places lightning may strike.
        if (_dark && d > N - 0.8 && tally++ % 3 === 0) slab.sparks.push(x * size, y * size, z * size);
      }

  return { slabs, storm };
}

/**
 * Light each cube mostly as a piece of the round planet, and only a little as a box.
 * Without this, a slab that has turned shows one bright and one black side on
 * every cube, and the bands dissolve into barcode stripes.
 *   amount: 0 = plain boxes (hard-edged), 1 = perfectly smooth ball. ~0.7 keeps a hint of the blocks.
 */
function roundLit(material, amount = 0.8) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRound = { value: amount };
    shader.vertexShader =
      "uniform float uRound;\n" +
      shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
          objectNormal = normalize(mix(objectNormal, normalize(instanceMatrix[3].xyz), uRound));
        #endif`,
      );
  };
  return material;
}

/** Turn a list of positions + colors into one InstancedMesh. */
function cubesMesh(geometry, material, positions, colors) {
  const count = positions.length / 3;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    m.makeTranslation(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.setRGB(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/* ==========================================================================
   5. STORM
   The Great Red Spot's cubes never move. Its swirl is a color animation:
   each cube asks "which arm of the spiral is over me right now?" a dozen
   times a second, like a looping piece of pixel art. The inside turns
   faster than the outside, counter-clockwise, as the real storm does.
   ========================================================================== */
const STORM_COLORS = [C("#3f110d"), C("#6b1d15"), C("#93301e"), C("#bd5535"), C("#dc9a70")]; // dark -> light

function stormColor(cube, time, out) {
  const { rho, theta, rnd } = cube;
  // Two spiral arms. `5.6 * rho` winds them tighter; the term with `time` turns
  // them, faster near the middle than at the edge.
  const arms = Math.sin(2 * theta - 5.6 * rho + (1.8 - rho) * time * SPOT_SPEED);
  let level = 2.45 + arms * 1.7 + (rnd - 0.5) * 0.45; // 1 = dark trough ... 4 = pale crest
  if (rho < 0.24) level = 0.4 + rnd * 0.8; // the eye
  else if (rho > 0.8) level = Math.min(level, 1.5); // a dark rim, so it reads against the pale collar
  const i = Math.max(0, Math.min(STORM_COLORS.length - 1, Math.round(level)));
  return out.copy(STORM_COLORS[i]);
}

/* ==========================================================================
   6. LIGHTNING
   A small pool of flashes. Each strike picks a cube in a dark belt, lights
   it for a fraction of a second with a couple of flickers, and is far
   brighter on the night side (as on the real planet, where lightning is
   only ever seen in the dark).
   ========================================================================== */
const LIGHTNING = {
  count: 5, // how many flashes can be alive at once
  everySeconds: [0.5, 2.6], // a new strike somewhere after a random wait in this range
  daySide: 0.1, // brightness on the sunlit side (night side = 1)
};

/* ==========================================================================
   7. RING
   Jupiter's ring is real but very faint: a thin band of dust. Here it is a
   see-through sheet plus a sprinkle of tiny cubes, and it goes dark where
   it passes through the planet's shadow.
   ========================================================================== */
function buildRing({ R, sunLocal, rand, detail }) {
  const group = new THREE.Group();
  const inner = R * 1.26, outer = R * 1.5;

  const geometry = new THREE.RingGeometry(inner, outer, 128, 1);
  geometry.rotateX(-Math.PI / 2); // lay it flat
  const sheet = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uInner: { value: inner }, uOuter: { value: outer }, uSun: { value: sunLocal }, uR: { value: R }, uColor: { value: C("#e2b98a") } },
      vertexShader: `
        varying vec3 vPos;
        void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uInner; uniform float uOuter; uniform float uR; uniform vec3 uSun; uniform vec3 uColor;
        varying vec3 vPos;
        void main() {
          float r = length(vPos.xz);
          float t = (r - uInner) / (uOuter - uInner);
          // A bright main band toward the outside, a dim halo inside it.
          float band = smoothstep(0.52, 0.66, t) * (1.0 - smoothstep(0.9, 1.0, t));
          float halo = smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.5, 0.7, t)) * 0.3;
          float grooves = 1.0;
          // Dark where the planet blocks the sun.
          float along = dot(vPos, uSun);
          float off = length(vPos - uSun * along);
          float shadow = along < 0.0 ? smoothstep(uR * 0.94, uR * 1.03, off) : 1.0;
          float a = (band * grooves + halo) * 0.34 * (0.12 + 0.88 * shadow);
          gl_FragColor = vec4(uColor * a, a);
        }`,
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(sheet);

  // Dust: tiny cubes scattered through the ring, lit by the sun.
  const count = Math.round(1500 * detail);
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), voxelMaterial({ color: 0xcfae86 }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = inner + (outer - inner) * (0.5 + 0.5 * Math.pow(rand(), 0.7) * (rand() < 0.8 ? 1 : -0.9));
    p.set(Math.sin(a) * r, (rand() - 0.5) * R * 0.012, Math.cos(a) * r);
    s.setScalar(R * (0.0035 + rand() * rand() * 0.0085));
    dust.setMatrixAt(i, m.compose(p, q, s));
  }
  dust.instanceMatrix.needsUpdate = true;
  group.add(dust);
  group.userData.dust = dust;
  return group;
}

/* ==========================================================================
   8. MOONS
   The four Galilean moons. Each is a small voxel sphere with its own
   surface. `orbit` is its distance in Jupiter radii (squeezed: the real
   ones are 6 to 26 radii out), `period` is seconds per lap. The real periods
   are 1.77, 3.55, 7.15 and 16.69 days: Io, Europa and Ganymede keep a
   1 : 2 : 4 rhythm, and so do these.
   ========================================================================== */
const MOONS = [
  // radius, orbit  in Jupiter radii
  // period         seconds for one lap (the real ones are 1.77, 3.55, 7.15 and 16.69 days:
  //                Io, Europa and Ganymede keep a 1 : 2 : 4 rhythm, and so do these)
  // start          where on its orbit it begins, in degrees
  //                (0 = in front of the planet, 90 = far right, 180 = behind, 270 = far left)
  // show           where it glides to while its panel is open, so Jupiter fills the view behind it
  { id: "io", name: "Io", radius: 0.105, voxels: 6, orbit: 1.62, period: 132, start: 302, startPhone: 340, show: 333 },
  { id: "europa", name: "Europa", radius: 0.09, voxels: 5, orbit: 1.84, period: 264, start: 38, startPhone: 42, show: 352 },
  { id: "ganymede", name: "Ganymede", radius: 0.148, voxels: 8, orbit: 2.06, period: 528, start: 244, startPhone: 292, show: 24 },
  { id: "callisto", name: "Callisto", radius: 0.132, voxels: 7, orbit: 2.3, period: 1245, start: 104, startPhone: 76, show: 346 },
];
// How big a moon is on screen while its panel is open (bigger number = closer).
const MOON_CLOSEUP = 1;
const SHADOW_DARKNESS = 0.82; // how dark a moon's shadow on the cloud tops is (0 = no shadows)

function buildMoon(def, radius, seed) {
  const n = makeNoise(seed);
  const rand = mulberry32(seed * 7 + 1);
  const spots = (count) => Array.from({ length: count }, () => latLon(rand() * 130 - 65, rand() * 360));
  // Each moon gets its own material so it can dim when it slips into Jupiter's shadow.
  const material = roundLit(voxelMaterial({ flatShading: false }), 0.62);
  const common = { radius, voxels: def.voxels, seed, jitter: 0.045, material };
  let mesh;

  if (def.id === "io") {
    // Sulfur yellow with orange stains, pale frost, and a few dark vents ringed in red.
    const vents = spots(5);
    mesh = voxelSphere({
      ...common,
      colorAt: ({ dir }) => {
        for (const v of vents) if (dir.dot(v) > 0.985) return "#3a1f14";
        for (const v of vents) if (dir.dot(v) > 0.93) return "#c05a26";
        if (Math.abs(dir.y) > 0.82) return "#a9803a";
        const f = n.fbm(dir.x * 1.9, dir.y * 1.9, dir.z * 1.9, 2);
        if (f > 0.2) return "#efe3a4";
        if (f < -0.2) return "#d9952c";
        return "#e0c63c";
      },
    });
    // Lava: one glowing cube in each vent (bright enough to bloom).
    const lavaMaterial = voxelMaterial({ color: 0xff6a1a, emissive: 0xff5a14, emissiveIntensity: 2.4 });
    const size = radius / def.voxels;
    vents.forEach((v) => {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(size * 1.02, size * 1.02, size * 1.02), lavaMaterial);
      // Snap to the voxel grid so it sits exactly on a surface cube.
      const p = v.clone().multiplyScalar(def.voxels - 0.2);
      cube.position.set(Math.round(p.x) * size, Math.round(p.y) * size, Math.round(p.z) * size);
      mesh.add(cube);
    });
    const glow = glowSprite(0xff7a2a, radius * 0.9, 0.5);
    glow.position.copy(vents[0]).multiplyScalar(radius * 1.08);
    mesh.add(glow);
    mesh.userData.lava = lavaMaterial;
  } else if (def.id === "europa") {
    // White ice crossed by long rust-colored cracks (each crack is a great circle).
    const cracks = Array.from({ length: 6 }, () => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize());
    mesh = voxelSphere({
      ...common,
      colorAt: ({ dir }) => {
        for (let i = 0; i < cracks.length; i++) {
          const off = Math.abs(dir.dot(cracks[i]) + n.noise3(dir.x * 3, dir.y * 3, dir.z * 3 + i) * 0.05);
          if (off < 0.08) return i % 3 === 0 ? "#8a5038" : "#b0704e";
        }
        const f = n.fbm(dir.x * 2.2, dir.y * 2.2, dir.z * 2.2, 2);
        return f > 0.18 ? "#f4f3ec" : f < -0.22 ? "#c6d4da" : "#e4e7e2";
      },
    });
  } else if (def.id === "ganymede") {
    // A patchwork: old dark ground, paler grooved ground, and a few bright young craters.
    const craters = spots(5);
    mesh = voxelSphere({
      ...common,
      colorAt: ({ dir }) => {
        for (const c of craters) if (dir.dot(c) > 0.982) return "#ece6d6";
        const patch = n.fbm(dir.x * 1.5 + 5, dir.y * 1.5, dir.z * 1.5, 2);
        if (patch > 0.0) {
          const groove = Math.sin((dir.x * 2 + dir.y * 5 + dir.z * 3) * 4.2);
          return groove > 0.55 ? "#b9ad9a" : "#a39784";
        }
        return patch < -0.24 ? "#5a4e43" : "#6f6253";
      },
    });
  } else {
    // Callisto: the darkest and most cratered. One huge ringed basin (Valhalla) and many small bright pits.
    const craters = spots(34);
    const valhalla = latLon(14, 20);
    mesh = voxelSphere({
      ...common,
      colorAt: ({ dir }) => {
        const a = Math.acos(Math.min(1, dir.dot(valhalla))) / DEG;
        if (a < 10) return "#d6cab2";
        if (a < 50 && Math.sin(a * 0.52 - 1) > 0.5) return "#8a7a68";
        for (const c of craters) if (dir.dot(c) > 0.988) return "#cfc3ab";
        const f = n.fbm(dir.x * 2.4, dir.y * 2.4, dir.z * 2.4, 2);
        return f > 0.18 ? "#65574a" : f < -0.2 ? "#40362e" : "#51463b";
      },
    });
  }
  return mesh;
}

/* ==========================================================================
   9. THE PLANET
   ========================================================================== */
export default {
  id: "jupiter",
  name: "Jupiter",
  role: "finance",
  title: "Jupiter",
  kicker: "the giant · markets",
  tagline: "Where my markets work lives. The thesis is in the storm; the rest is in orbit.",
  fonts: "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,700;1,6..96,400;1,6..96,500&display=swap",
  radius: 20,
  tilt: TILT,
  autoRotate: 0, // the globe doesn't idle-spin as one piece: its bands flow instead (see SLABS)
  // How far below center the planet sits (share of screen height): a touch lower
  // on wide screens than on tall phone screens. Lower it too far and the Great
  // Red Spot slides under the navigation.
  get homeShift() {
    return window.innerWidth / window.innerHeight < 0.9 ? 0.075 : 0.115;
  },
  theme: {
    accent: "#e2a45c", // nav dot, marker dots, focus rings
    sky: "#ffdcb8", // warm tint over the starry backdrop
  },

  build(ctx) {
    const startedAt = performance.now();
    const phone = ctx.isMobile;
    const R = this.radius * (phone ? GIANT_PHONE : GIANT); // radius of the cloud tops
    const giant = R / this.radius;
    const N = Math.round(VOXELS * ctx.detail);
    const size = R / N; // world size of one cloud cube
    const rand = mulberry32(5);
    const motion = ctx.reducedMotion ? 0 : 1;

    const group = new THREE.Group(); // turns when you drag
    const orbit = new THREE.Group(); // does not

    /* ---- the globe: one mesh per slab ---- */
    const built = buildGlobe({ N, size, rand });
    const cubeGeometry = new THREE.BoxGeometry(size, size, size);
    const cloudMaterial = roundLit(voxelMaterial({ roughness: 0.94, flatShading: false }));
    const slabs = built.slabs.map((slab, i) => {
      const holder = new THREE.Group();
      holder.add(cubesMesh(cubeGeometry, cloudMaterial, slab.positions, slab.colors));
      group.add(holder);
      // Every slab but the Red Spot's starts at a random turn, so the planet
      // already looks "mid-flow" the moment you arrive.
      return { holder, speed: slab.def.speed, phase: slab.def.speed === 0 ? 0 : rand() * Math.PI * 2, sparks: slab.sparks };
    });
    const spotSlab = slabs.find((s) => s.speed === 0);

    // A plain ball just under the cubes, so the seams between slabs never show stars through them.
    group.add(new THREE.Mesh(new THREE.SphereGeometry(R - size * 1.7, 40, 24), new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 1 })));

    /* ---- the Great Red Spot ---- */
    const stormMaterial = roundLit(voxelMaterial({ emissive: 0x8a1f0c, emissiveIntensity: 0.1, flatShading: false }), 0.55);
    const stormMesh = cubesMesh(cubeGeometry, stormMaterial, built.storm.flatMap((c) => [c.x, c.y, c.z]), built.storm.flatMap(() => [1, 1, 1]));
    const stormTint = new THREE.Color();
    const paintStorm = (time) => {
      for (let i = 0; i < built.storm.length; i++) stormMesh.setColorAt(i, stormColor(built.storm[i], time, stormTint));
      stormMesh.instanceColor.needsUpdate = true;
    };
    paintStorm(0);
    spotSlab.holder.add(stormMesh);

    const spotDir = latLon(SPOT.lat, SPOT.lon);
    const stormGlow = glowSprite(0xff5a2a, R * 0.5, 0.0);
    stormGlow.material.depthTest = false;
    stormGlow.position.copy(spotDir).multiplyScalar(R + size * 2.5);
    spotSlab.holder.add(stormGlow);

    const spotAnchor = new THREE.Object3D();
    spotAnchor.position.copy(spotDir).multiplyScalar(R + size * 3); // dead center of the storm, just above its dome
    spotSlab.holder.add(spotAnchor);
    // An unseen, slightly oversized target so the storm is easy to click or tap.
    const spotTarget = new THREE.Mesh(new THREE.SphereGeometry(R * 0.2, 12, 8), new THREE.MeshBasicMaterial());
    spotTarget.visible = false;
    spotTarget.position.copy(spotDir).multiplyScalar(R * 0.98);
    spotSlab.holder.add(spotTarget);

    /* ---- lightning ---- */
    const flashes = Array.from({ length: LIGHTNING.count }, () => {
      const holder = new THREE.Group();
      const cube = new THREE.Mesh(new THREE.BoxGeometry(size * 1.04, size * 1.04, size * 1.04), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      const glow = glowSprite(0xbfd4ff, size * 7, 0);
      glow.material.depthTest = false;
      holder.add(cube, glow);
      holder.visible = false;
      return { holder, cube, glow, age: 99, pulses: [], strength: 0 };
    });
    let nextStrike = 1.2;
    let lastStrike = null; // lightning likes to repeat in the same storm cell

    /* ---- night shade ----
       The engine's fill light keeps night sides fairly bright. A see-through
       shell that darkens the hemisphere facing away from the sun gives the
       giant more volume, and lets lightning and the storm's glow show.
       The first number in `alpha` is how dark the night gets (0 = off). */
    const shade = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.075, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { uSun: { value: SUN_DIR.clone() } },
        vertexShader: `
          varying vec3 vNormalWorld; varying vec3 vNormalView; varying vec3 vView;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormalWorld = normalize(mat3(modelMatrix) * normal);
            vNormalView = normalize(normalMatrix * normal);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 uSun; varying vec3 vNormalWorld; varying vec3 vNormalView; varying vec3 vView;
          void main() {
            float night = smoothstep(0.22, -0.5, dot(normalize(vNormalWorld), uSun));
            // Fade out toward the shell's own edge, so it never shows as a dark rim against the sky.
            float edge = smoothstep(0.0, 0.42, dot(normalize(vNormalView), normalize(vView)));
            float alpha = 0.78 * night * edge;
            gl_FragColor = vec4(0.035, 0.016, 0.02, alpha);
          }`,
        transparent: true,
        depthWrite: false,
      }),
    );
    orbit.add(shade);

    /* ---- atmosphere, ring ---- */
    orbit.add(atmosphere({ radius: R * 1.012, color: "#ffb774", intensity: 0.95, power: 2.8, thickness: 0.17 }));

    const system = new THREE.Group(); // the tilted plane the ring and the moons share
    system.rotation.z = TILT * DEG;
    orbit.add(system);
    const sunLocal = SUN_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -TILT * DEG);
    const ring = buildRing({ R, sunLocal, rand, detail: ctx.detail });
    system.add(ring);

    /* ---- moons ---- */
    // Each moon can cast a small blocky shadow onto the cloud tops (a real sight
    // through a telescope). It's a dark disc with stair-stepped edges.
    const shadowTexture = (() => {
      const px = 7; // pixels across: fewer = blockier
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = px;
      const g = canvas.getContext("2d");
      for (let x = 0; x < px; x++)
        for (let y = 0; y < px; y++) {
          const d = Math.hypot(x - (px - 1) / 2, y - (px - 1) / 2) / (px / 2);
          if (d < 1) {
            g.fillStyle = "#000";
            g.fillRect(x, y, 1, 1);
          }
        }
      const texture = new THREE.CanvasTexture(canvas);
      texture.magFilter = THREE.NearestFilter; // keep the pixels hard-edged
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      return texture;
    })();

    const moons = MOONS.map((def, i) => {
      const radius = this.radius * giant * def.radius;
      const pivot = new THREE.Group();
      const mesh = buildMoon(def, radius, 30 + i);
      pivot.add(mesh);
      system.add(pivot);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 2.1, radius * 2.1), // a square sheet; the texture cuts the blocky disc out of it
        new THREE.MeshBasicMaterial({ map: shadowTexture, color: 0x0c0503, transparent: true, opacity: SHADOW_DARKNESS, depthWrite: false }),
      );
      shadow.visible = false;
      orbit.add(shadow);
      const target = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.6, 10, 8), new THREE.MeshBasicMaterial());
      target.visible = false; // unseen, but still catches clicks
      pivot.add(target);
      const anchor = new THREE.Object3D(); // where the label floats (and what the camera aims at)
      orbit.add(anchor);
      return {
        def, radius, pivot, mesh, target, anchor, shadow,
        distance: R * def.orbit,
        angle: (phone ? def.startPhone : def.start) * DEG,
        rate: (Math.PI * 2) / def.period,
        pace: 1, // 1 = normal speed, 0 = paused, >1 = hurrying (while hidden)
        open: false,
        spin: 0,
        hidden: false,
      };
    });

    /* ---- hotspots ---- */
    const moonHints = { io: "Equi · upcoming", europa: "InPlay Global", ganymede: "Balyasny", callisto: "the paper" };
    const hotspots = [
      {
        id: "thesis",
        label: "Great Red Spot",
        hint: "thesis + pitches",
        anchor: spotAnchor,
        object: spotTarget,
        kind: "surface",
        focusAngle: -7, // the storm ends up just below dead-center
        focusHeight: giant * 0.94,
        zoom: 0.56,
        occludeRadius: giant * 0.97,
      },
      ...moons.map((moon) => ({
        id: moon.def.id,
        label: moon.def.name,
        hint: moonHints[moon.def.id],
        anchor: moon.anchor,
        object: moon.target,
        kind: "orbit",
        zoom: (moon.def.radius * giant * 2.1) / MOON_CLOSEUP,
        occludeRadius: giant * 0.98,
        onOpen: () => (moon.open = true),
        onClose: () => (moon.open = false),
      })),
    ];

    /* ---- per-frame update ---- */
    let clock = 0; // seconds of "weather" so far (stops under reduced motion)
    let stormTick = 0;
    const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3();
    const center = new THREE.Vector3();

    function update(dt, time, state) {
      clock += dt * motion * FLOW;

      // 1. Bands: each slab turns at its own speed.
      for (const slab of slabs) slab.holder.rotation.y = slab.phase + slab.speed * clock;

      // 2. Moons: orbit, keep one face toward Jupiter, dim in its shadow.
      orbit.getWorldPosition(center);
      for (const moon of moons) {
        // Position in the tilted orbit plane, then in world space (relative to Jupiter).
        _p.set(Math.sin(moon.angle) * moon.distance, 0, Math.cos(moon.angle) * moon.distance);
        moon.pivot.position.copy(_p);
        _w.copy(_p).applyAxisAngle(_n.set(0, 0, 1), TILT * DEG);

        // Behind the planet as the camera sees it?
        const depth = _w.dot(VIEW);
        const side = _n.copy(_w).addScaledVector(VIEW, -depth).length();
        moon.hidden = depth < 0 && side < R + moon.radius;

        if (moon.open) {
          // Panel open: glide (the short way round) to its showcase spot in front
          // of the planet and hold there, turning slowly so you can see all of it.
          const gap = wrap180((moon.def.show - moon.angle / DEG) % 360) * DEG;
          moon.angle += gap * (motion ? Math.min(1, dt * 2.4) : 1);
          moon.spin += dt * 0.1 * motion;
          moon.pace = 0;
        } else {
          // Otherwise keep orbiting, and hurry through the stretch hidden behind the planet.
          const want = moon.hidden ? 4 : 1;
          moon.pace += (want - moon.pace) * Math.min(1, dt * 2);
          moon.angle += moon.rate * moon.pace * dt * motion;
        }
        moon.mesh.rotation.y = moon.angle + moon.spin;

        // In Jupiter's shadow? (a cylinder pointing away from the sun)
        const along = _w.dot(SUN_DIR);
        const off = _n.copy(_w).addScaledVector(SUN_DIR, -along).length();
        const lit = along < 0 ? smooth(R * 0.9, R * 1.04 + moon.radius, off) : 1;
        moon.mesh.material.color.setScalar(0.07 + 0.93 * lit);

        // Its shadow on the cloud tops: follow the sunlight from the moon until it
        // meets the planet (if it does), and lay the dark disc flat on that spot.
        // (`along` > 0 means the moon is on the sunward side; `off` is how far its
        // shadow line passes from the planet's center.)
        const inside = R * R - off * off;
        if (along > 0 && inside > 0) {
          const t = along - Math.sqrt(inside); // distance from the moon to the cloud tops
          _n.copy(_w).addScaledVector(SUN_DIR, -t).normalize(); // direction of the shadow from the center
          moon.shadow.position.copy(_n).multiplyScalar(R + size * 1.05);
          moon.shadow.quaternion.setFromUnitVectors(Z_AXIS, _n);
          // Fade it out toward the planet's edge (where the flat disc would be
          // seen side-on and poke past the limb) and toward the day/night line.
          const fade = smooth(0.2, 0.5, _n.dot(VIEW)) * smooth(0.05, 0.3, _n.dot(SUN_DIR));
          moon.shadow.material.opacity = SHADOW_DARKNESS * fade;
          moon.shadow.visible = fade > 0.01;
        } else moon.shadow.visible = false;

        // Label + camera aim. Idle: just above the moon. Open: js/core.js aims
        // 35% of the way from the anchor back to the planet, so the anchor is
        // pushed out beyond the moon by exactly enough to land the aim on it.
        if (moon.open) moon.anchor.position.copy(_w).multiplyScalar(1 / 0.65);
        else moon.anchor.position.copy(_w).addScaledVector(VIEW_UP, moon.radius * 1.75);

        // Io's lava flickers.
        if (moon.mesh.userData.lava) moon.mesh.userData.lava.emissiveIntensity = 2.2 + 0.9 * Math.sin(clock * 2.3) * Math.sin(clock * 0.7);

        // Can't click what you can't see.
        moon.target.layers.set(moon.hidden ? 1 : 0);
      }

      if (!state.active) return; // the rest only matters when you're here

      // 3. The Great Red Spot: repaint its swirl about 12 times a second.
      stormTick -= dt;
      if (stormTick <= 0 && motion) {
        stormTick = 0.085;
        paintStorm(clock);
      }
      // Its glow breathes slowly, and shows most when the storm is in shadow.
      stormGlow.getWorldPosition(_p).sub(center).normalize();
      const facing = smooth(0.05, 0.4, _p.dot(VIEW));
      const night = smooth(0.35, -0.15, _p.dot(SUN_DIR));
      const breath = 0.5 + 0.5 * Math.sin(clock * 0.7);
      stormGlow.material.opacity = facing * (0.05 + 0.06 * breath + 0.3 * night);
      stormMaterial.emissiveIntensity = 0.05 + 0.07 * breath + 0.9 * night;
      spotTarget.layers.set(_p.dot(VIEW) > 0.12 ? 0 : 1);

      // 4. Lightning.
      if (motion) {
        nextStrike -= dt;
        if (nextStrike <= 0) {
          nextStrike = LIGHTNING.everySeconds[0] + rand() * (LIGHTNING.everySeconds[1] - LIGHTNING.everySeconds[0]);
          strike();
        }
        for (const flash of flashes) {
          if (!flash.holder.visible) continue;
          flash.age += dt;
          let power = 0;
          for (const at of flash.pulses) if (flash.age >= at) power += Math.exp(-(flash.age - at) * 16);
          power = Math.min(1.4, power) * flash.strength;
          flash.glow.material.opacity = power * 0.9;
          flash.cube.material.color.setRGB(2.2 * power, 2.8 * power, 4.2 * power);
          flash.cube.visible = power > 0.05;
          if (flash.age > 0.9) flash.holder.visible = false;
        }
      }

      // 5. Ring dust drifts round.
      ring.userData.dust.rotation.y = clock * 0.02;

      // 6. Labels: flip the ones that would run off the right edge, and pin a
      //    tab to the edge for any moon that has drifted off-screen.
      tidyMarkers(state);
    }

    const LABEL_HEIGHT = 54; // pixels: one label plus a little air
    const UNDER_DROP = 50; // pixels the storm's label hangs below its dot on phones (matches the CSS)
    const boxes = [];
    const labelWidths = new Map();
    let measureIn = 0;
    function tidyMarkers(state) {
      const w = window.innerWidth, h = window.innerHeight;
      measureIn -= 1;
      for (const spot of hotspots) {
        const node = spot.element; // the <button> js/core.js made for this hotspot
        if (!node) continue;
        if (measureIn <= 0) labelWidths.set(spot.id, node.querySelector(".marker-text")?.offsetWidth || 160);
        spot.anchor.getWorldPosition(_p).project(ctx.camera);
        const x = (_p.x * 0.5 + 0.5) * w;
        const y = (-_p.y * 0.5 + 0.5) * h;
        const lead = spot.id === "thesis" ? 58 : 22; // gap between the dot and its label
        const offLeft = x < 12, offRight = x > w - 12;
        const pin = spot.kind === "orbit" && (offLeft || offRight) && !state.panelOpen && _p.z < 1;
        const width = labelWidths.get(spot.id);
        // On narrow screens the storm's label hangs below the storm (there is no
        // room beside it); --jv-under-x keeps that label inside the screen.
        const under = spot.id === "thesis" && w < 700;
        const underLeft = Math.min(w - width - 8, Math.max(8, x - width / 2));
        if (under) node.style.setProperty("--jv-under-x", `${(underLeft - x).toFixed(0)}px`);
        const flip = !under && (offRight || (!offLeft && x + lead + width > w - 10 && x - lead - width > 10));
        node.classList.toggle("jv-pin", pin);
        node.classList.toggle("jv-flip", flip);
        node.classList.toggle("jv-under", under);
        const py = pin ? Math.min(h - 170, Math.max(120, y)) : y;
        if (pin) {
          node.style.setProperty("--jv-pin-x", `${offLeft ? 0 : w}px`);
          node.style.setProperty("--jv-pin-y", `${py.toFixed(0)}px`);
        }
        // Remember where this label's box is, to keep labels from stacking on each other.
        const left = pin ? (offLeft ? 0 : w - width) : under ? underLeft : flip ? x - lead - width : x + lead;
        boxes.push({ node, left, right: left + width, y: py + (under ? UNDER_DROP : 0), nudge: 0 });
      }
      // Two labels on top of each other: slide the lower one down just enough to clear.
      boxes.sort((a, b) => a.y - b.y);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        for (let j = 0; j < i; j++) {
          const a = boxes[j];
          const overlap = a.left < b.right + 8 && b.left < a.right + 8;
          const gap = b.y + b.nudge - (a.y + a.nudge);
          if (overlap && gap < LABEL_HEIGHT) b.nudge += LABEL_HEIGHT - gap;
        }
        b.node.style.setProperty("--jv-nudge", `${b.nudge.toFixed(0)}px`);
      }
      boxes.length = 0;
      if (measureIn <= 0) measureIn = 90; // re-measure the labels every ~1.5 seconds (fonts may load late)
    }

    /** Start one lightning strike on a belt cube that faces the camera. */
    function strike(fresh = false) {
      const flash = flashes.find((f) => !f.holder.visible);
      if (!flash) return;
      let best = null;
      if (lastStrike && !fresh && rand() < 0.55) best = lastStrike; // strike the same cell again
      else {
        // Try a few random belt cubes; prefer ones in the dark.
        for (let i = 0; i < 7; i++) {
          const slab = slabs[Math.floor(rand() * slabs.length)];
          if (!slab.sparks.length) continue;
          const k = Math.floor(rand() * (slab.sparks.length / 3)) * 3;
          _p.set(slab.sparks[k], slab.sparks[k + 1], slab.sparks[k + 2]);
          _w.copy(_p);
          slab.holder.localToWorld(_w).sub(center).normalize();
          if (_w.dot(VIEW) < 0.15) continue; // far side: nobody would see it
          const dark = -_w.dot(SUN_DIR);
          if (!best || dark > best.dark) best = { slab, x: _p.x, y: _p.y, z: _p.z, dark };
        }
      }
      if (!best) return;
      lastStrike = best;
      best.slab.holder.add(flash.holder);
      flash.holder.position.set(best.x, best.y, best.z);
      flash.holder.visible = true;
      flash.age = 0;
      flash.pulses = [0, 0.07 + rand() * 0.1, 0.25 + rand() * 0.25].slice(0, 2 + Math.floor(rand() * 2));
      flash.holder.getWorldPosition(_w).sub(center).normalize();
      const night = smooth(0.3, -0.2, _w.dot(SUN_DIR));
      flash.strength = (LIGHTNING.daySide + (1 - LIGHTNING.daySide) * night) * smooth(0, 0.3, _w.dot(VIEW));
    }

    return {
      group,
      orbit,
      hotspots,
      update,
      // Arriving: a little lightning to greet you.
      onEnter() {
        nextStrike = 0.5;
      },
      // For trying things from the browser console (also used by the screenshot tool):
      //   __space.planets.jupiter.api.debug.skip(120)   jump the weather 2 minutes ahead
      //   __space.planets.jupiter.api.debug.strike()    lightning, now
      debug: {
        buildMs: Math.round(performance.now() - startedAt), // how long build() took on this device
        skip: (seconds) => {
          clock += seconds;
          moons.forEach((moon) => (moon.angle += moon.rate * seconds));
        },
        strike: () => strike(true),
        moons, // the live moon records (angle, shadow, mesh…), for poking at
      },
    };
  },

  // Called by js/core.js when a marker is opened. See section 10.
  renderPanel(id, body, ctx) {
    if (id === "thesis") return renderThesis(body, ctx);
    if (id === "callisto") return renderPaper(body, ctx);
    return renderDesk(id, body, ctx);
  },
};

/* ==========================================================================
   10. PANELS
   Each function fills the panel with DOM built from `profile` (js/data.js).
   Class names all start with "jv-" and are styled in css/planets/jupiter.css.

   The only words written here are interface labels ("The blotter", "Filed")
   and general facts about the moons. Everything about you is read from the
   data, so editing js/data.js is all it takes to change a panel.
   ========================================================================== */

// Which experience each moon shows (matched against `organization` in the data),
// plus a true line or two about the moon itself.
const MOON_NOTES = {
  io: {
    organization: "Equi",
    numeral: "I",
    orbit: "1.77 days",
    about: "The most volcanically active world in the solar system: hundreds of volcanoes, some throwing sulfur hundreds of kilometres into space. It is the innermost of Jupiter's four large moons.",
  },
  europa: {
    organization: "InPlay Global",
    numeral: "II",
    orbit: "3.55 days",
    about: "A shell of ice, cracked into long rust-colored lines, floating on a salt-water ocean that holds more water than all of Earth's seas. One lap of Jupiter takes it twice as long as Io.",
  },
  ganymede: {
    organization: "Balyasny Asset Management",
    numeral: "III",
    orbit: "7.15 days",
    about: "The largest moon in the solar system, bigger than the planet Mercury, and the only moon known to have a magnetic field of its own.",
  },
  callisto: {
    numeral: "IV",
    orbit: "16.69 days",
    about: "The outermost of the four and the most heavily cratered surface known: dark, old, and almost unchanged for four billion years. A long record, kept at a distance.",
  },
};

// How each kind of pitch is marked. Long and short differ by glyph and label, not only by color.
const SIDES = {
  long: { glyph: "▲", label: "Long", plural: "long" },
  short: { glyph: "▼", label: "Short", plural: "short" },
  writeup: { glyph: "◆", label: "Write-up", plural: "write-up" },
};

/** node.append() that skips null / false, so `condition && el(...)` can be used inline. */
const add = (node, ...children) => node.append(...children.flat(Infinity).filter((child) => child != null && child !== false));

/** The strip across the top of every panel, set like a newspaper's folio line. */
function masthead(left, title, right) {
  return el(
    "header",
    { className: "jv-mast" },
    el("p", { className: "jv-mast-line" }, el("span", {}, left), el("span", {}, right)),
    el("h2", { className: "jv-mast-title" }, title),
    el("span", { className: "jv-rule", attrs: { "aria-hidden": "true" } }),
  );
}

/** "Elsewhere on Jupiter": a row of buttons to the other markers, so nobody has to chase a moon. */
function contents(currentId, ctx) {
  const items = [
    { id: "thesis", name: "Great Red Spot", what: "thesis + pitches" },
    ...["io", "europa", "ganymede"].map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), what: MOON_NOTES[id].organization })),
    { id: "callisto", name: "Callisto", what: "the paper" },
  ];
  return el(
    "nav",
    { className: "jv-contents", attrs: { "aria-label": "Elsewhere on Jupiter" } },
    el("p", { className: "jv-label" }, "Elsewhere on Jupiter"),
    el(
      "ul",
      {},
      items.map((item) =>
        el(
          "li",
          {},
          el(
            "button",
            { type: "button", className: "jv-contents-item", attrs: item.id === currentId ? { "aria-current": "true", disabled: "" } : {}, onclick: () => ctx.openHotspot(item.id) },
            el("strong", {}, item.name),
            el("span", {}, item.what),
          ),
        ),
      ),
    ),
  );
}

/** Wrap the first occurrence of each phrase in a <span class="..."> (for typographic emphasis only). */
function emphasize(text, phrases) {
  let parts = [text];
  phrases.forEach(([phrase, className]) => {
    parts = parts.flatMap((part) => {
      if (typeof part !== "string") return [part];
      const i = part.indexOf(phrase);
      if (i < 0) return [part];
      return [part.slice(0, i), el("span", { className }, phrase), part.slice(i + phrase.length)];
    });
  });
  return parts;
}

/* ---- The Great Red Spot: thesis + the six pitches ------------------------- */
function renderThesis(body, ctx) {
  const { profile } = ctx;
  const { thesis, pitches } = profile.markets;

  // The thesis is one string in the data. Split it into sentences so the first
  // can be set large and the "Shorts:" / "Longs:" lines can sit side by side.
  const sentences = thesis.split(/(?<=\.)\s+/).filter(Boolean);
  const lead = sentences.find((s) => !/^(shorts|longs)\s*:/i.test(s)) || thesis;
  const sides = sentences
    .map((s) => s.match(/^(shorts|longs)\s*:\s*(.+)$/i))
    .filter(Boolean)
    .map(([, name, text]) => ({ key: name.toLowerCase().startsWith("short") ? "short" : "long", name, text }));
  const rest = sentences.filter((s) => s !== lead && !/^(shorts|longs)\s*:/i.test(s));

  const sideOf = (pitch) => (SIDES[pitch.tags?.[0]] ? pitch.tags[0] : "writeup");
  const counts = pitches.reduce((sum, p) => ((sum[sideOf(p)] = (sum[sideOf(p)] || 0) + 1), sum), {});

  // "CoreWeave (CRWV)" -> name "CoreWeave", ticker "CRWV". Titles without a ticker are left whole.
  const split = (title) => {
    const m = title.match(/^(.*?)\s*\(([A-Z.]{1,6})\)\s*$/);
    return m ? { name: m[1], ticker: m[2] } : { name: title, ticker: null };
  };

  // A slow ticker tape of the pitch names (decoration: hidden from screen readers).
  const tapeItems = () =>
    pitches.map((p) => {
      const side = SIDES[sideOf(p)];
      const { name, ticker } = split(p.title);
      return el("span", { className: "jv-tape-item", dataset: { side: sideOf(p) } }, el("i", {}, side.glyph), ticker || name, ticker ? el("em", {}, name) : null);
    });
  const tape = el("div", { className: "jv-tape", attrs: { "aria-hidden": "true" } }, el("div", { className: "jv-tape-run" }, tapeItems(), tapeItems()));

  // The thesis drawn as two bars: what the headline says, and the part that is locked in.
  // It is a picture of the idea, not of any figures (no numbers on purpose).
  const gap = el(
    "div",
    { className: "jv-gap", attrs: { "aria-hidden": "true" } },
    el("span", { className: "jv-gap-name" }, "the headline"),
    el("span", { className: "jv-gap-bar jv-gap-bar--headline" }),
    el("span", { className: "jv-gap-name" }, "locked in"),
    el("span", { className: "jv-gap-bar jv-gap-bar--firm" }, el("span", { className: "jv-gap-fill" }), el("span", { className: "jv-gap-void" }, el("i", {}, "the gap"))),
  );

  const rows = pitches.map((pitch, i) => {
    const key = sideOf(pitch);
    const side = SIDES[key];
    const { name, ticker } = split(pitch.title);
    const filed = pitch.tags?.[1] || "";

    // One pitch states its own headline-versus-firm numbers in its description.
    // When that exact phrasing is there, draw the two amounts to scale. If the
    // sentence is ever reworded, the drawing simply disappears.
    const m = pitch.description.match(/\$(\d+(?:\.\d+)?)B\b[^.]*?\$(\d+(?:\.\d+)?)B is firm/);
    const scale =
      m && Number(m[1]) > Number(m[2])
        ? el(
            "div",
            { className: "jv-scale", attrs: { role: "img", "aria-label": `About $${m[1]}B committed, about $${m[2]}B firm, drawn to scale.` } },
            el("span", { className: "jv-scale-bar" }, el("span", { className: "jv-scale-firm", style: { width: `${(Number(m[2]) / Number(m[1])) * 100}%` } })),
            el("span", { className: "jv-scale-key" }, el("b", {}, `$${m[2]}B firm`), el("span", {}, `$${m[1]}B committed`)),
          )
        : null;

    return el(
      "li",
      { className: "jv-row", dataset: { side: key } },
      el("div", { className: "jv-row-side" }, el("span", { className: "jv-glyph", attrs: { "aria-hidden": "true" } }, side.glyph), el("span", { className: "jv-side-tag" }, side.label)),
      el(
        "div",
        { className: "jv-row-body" },
        el("h4", { className: "jv-row-title" }, el("a", { href: pitch.url, ...linkAttrs(pitch.url) }, name), ticker && el("span", { className: "jv-ticker" }, ticker)),
        el("p", { className: "jv-row-text" }, pitch.description),
        scale,
        el("a", { className: "jv-row-link", href: pitch.url, ...linkAttrs(pitch.url), attrs: { "aria-label": `Read: ${pitch.title}` } }, key === "writeup" ? "Read the write-up" : "Read the pitch", el("span", { attrs: { "aria-hidden": "true" } }, " ↗")),
      ),
      el("div", { className: "jv-row-filed" }, el("span", { className: "jv-row-no" }, String(i + 1).padStart(2, "0")), el("span", {}, filed)),
    );
  });

  // The folder all of these live in (the part of a pitch link before /tree/...).
  const folder = pitches.map((p) => p.url.split("/tree/")[0]).find((url) => /^https?:/.test(url));

  body.append(
    el(
      "article",
      { className: "jv jv-thesis" },
      masthead("Jupiter · 22° south", "The Great Red Spot", "Markets"),
      tape,
      el("p", { className: "jv-label" }, "Thesis"),
      el("p", { className: "jv-lead" }, emphasize(lead, [["the headline", "jv-mark-headline"], ["what's actually locked in", "jv-mark-firm"]])),
      gap,
      sides.length
        ? el(
            "dl",
            { className: "jv-sides" },
            sides.map((side) =>
              el(
                "div",
                { className: "jv-side", dataset: { side: side.key } },
                el("dt", {}, el("span", { className: "jv-glyph", attrs: { "aria-hidden": "true" } }, SIDES[side.key].glyph), side.name),
                el("dd", {}, side.text[0].toUpperCase() + side.text.slice(1)),
              ),
            ),
          )
        : null,
      rest.map((s) => el("p", { className: "jv-text" }, s)),
      el(
        "section",
        { className: "jv-blotter", attrs: { "aria-label": "Pitches and write-ups" } },
        el(
          "header",
          { className: "jv-blotter-head" },
          el("h3", {}, "The blotter"),
          el(
            "p",
            { className: "jv-tally" },
            `${pitches.length} filed`,
            ["long", "short", "writeup"].filter((k) => counts[k]).map((k) => el("span", { dataset: { side: k } }, el("i", { attrs: { "aria-hidden": "true" } }, SIDES[k].glyph), ` ${counts[k]} ${SIDES[k].plural}`)),
          ),
        ),
        el("ol", { className: "jv-rows" }, rows),
      ),
      el(
        "p",
        { className: "jv-fine" },
        "Summaries of my own pitches and write-ups. Opinions, not investment advice.",
        folder ? [" ", el("a", { href: folder, ...linkAttrs(folder) }, "The full folder is on GitHub", el("span", { attrs: { "aria-hidden": "true" } }, " ↗"))] : null,
      ),
      contents("thesis", ctx),
    ),
  );
}

/* ---- Io, Europa, Ganymede: one experience each ------------------------------ */
function renderDesk(id, body, ctx) {
  const { profile } = ctx;
  const moon = MOON_NOTES[id];
  const name = id[0].toUpperCase() + id.slice(1);
  const job = profile.experiences.find((x) => x.organization === moon.organization && x.planets?.includes("jupiter"));

  const article = el("article", { className: "jv jv-desk", dataset: { moon: id } }, masthead(`Jupiter ${moon.numeral}`, name, `One orbit · ${moon.orbit}`));

  if (!job) {
    article.append(el("p", { className: "jv-text" }, "Nothing is filed here yet."));
  } else {
    const alsoOnMars = job.planets.includes("mars");
    const mentionsPitches = profile.markets.pitches.some((p) => {
      const ticker = p.title.match(/\(([A-Z.]{1,6})\)/)?.[1];
      return ticker && job.notes.some((note) => note.includes(`(${ticker})`));
    });
    add(
      article,
      // Dateline, the way a wire story opens: PLACE — DATE.
      el("p", { className: "jv-dateline" }, el("span", {}, job.location), el("span", { className: "jv-dash", attrs: { "aria-hidden": "true" } }, "—"), el("span", {}, job.period), job.upcoming && el("span", { className: "jv-stamp" }, "Upcoming")),
      el("h3", { className: "jv-role" }, job.role),
      el("p", { className: "jv-org" }, job.organization),
      el("ol", { className: "jv-notes" }, job.notes.map((note) => el("li", {}, note))),
      mentionsPitches &&
        el("button", { type: "button", className: "jv-jump", onclick: () => ctx.openHotspot("thesis") }, el("span", {}, "The pitches themselves are in the Great Red Spot"), el("span", { attrs: { "aria-hidden": "true" } }, "→")),
      alsoOnMars &&
        el("button", { type: "button", className: "jv-jump", onclick: () => ctx.travelTo("mars") }, el("span", {}, "The engineering side of this role is on Mars"), el("span", { attrs: { "aria-hidden": "true" } }, "→")),
    );
  }

  article.append(el("aside", { className: "jv-moon" }, el("p", { className: "jv-label" }, `About ${name}`), el("p", {}, moon.about)), contents(id, ctx));
  body.append(article);
}

/* ---- Callisto: the quantitative paper ---------------------------------------- */
function renderPaper(body, ctx) {
  const { profile } = ctx;
  const moon = MOON_NOTES.callisto;
  const paper = profile.publications.find((p) => /portfolio theory/i.test(p.title));
  const studio = profile.studiohone;

  const article = el("article", { className: "jv jv-paper", dataset: { moon: "callisto" } }, masthead(`Jupiter ${moon.numeral}`, "Callisto", `One orbit · ${moon.orbit}`));

  if (paper) {
    article.append(
      el("p", { className: "jv-dateline" }, el("span", {}, paper.venue), el("span", { className: "jv-dash", attrs: { "aria-hidden": "true" } }, "—"), el("span", {}, paper.period)),
      el("h3", { className: "jv-role jv-role--paper" }, paper.title),
      frontierSketch(),
      el("p", { className: "jv-text jv-text--lead" }, paper.description),
      el("ul", { className: "jv-tags" }, paper.tags.map((tag) => el("li", {}, tag))),
      // The PDF opens in a new tab so the solar system stays where it is.
      el("a", { className: "jv-cta", href: paper.url, target: "_blank", rel: "noopener noreferrer" }, el("span", {}, paper.linkLabel || "read the paper (pdf)"), el("span", { attrs: { "aria-hidden": "true" } }, "↗")),
    );
  }
  if (studio) {
    article.append(
      el(
        "section",
        { className: "jv-related" },
        el("p", { className: "jv-label" }, "A related build, one planet in"),
        el("p", { className: "jv-related-line" }, el("strong", {}, studio.name), " — ", studio.line, "."),
        el("button", { type: "button", className: "jv-jump", onclick: () => ctx.travelTo("mars") }, el("span", {}, `${studio.name} is on Mars`), el("span", { attrs: { "aria-hidden": "true" } }, "→")),
      ),
    );
  }
  article.append(el("aside", { className: "jv-moon" }, el("p", { className: "jv-label" }, "About Callisto"), el("p", {}, moon.about)), contents("callisto", ctx));
  body.append(article);
}

/**
 * A small abstract drawing for the paper: the textbook shape of an efficient
 * frontier with a tangent line. It has no scale and no numbers: it is the
 * idea of mean-variance optimization, not a chart of anything.
 */
function frontierSketch() {
  const svg = (tag, attrs, ...children) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    children.forEach((c) => node.append(c));
    return node;
  };
  // The curve is a sideways parabola (risk on x, return on y; SVG y grows downward).
  const vx = 78, vy = 80; // its leftmost point: the least risky mix
  const k = 172 / (66 * 66); // how quickly it opens to the right
  const curveX = (y) => vx + k * (y - vy) * (y - vy);
  const pts = [];
  for (let y = 14; y <= 110; y += 2.4) pts.push(`${curveX(y).toFixed(1)},${y.toFixed(1)}`);
  // The dashed line starts on the return axis and just touches the curve.
  const fx = 34, fy = 100;
  const u = (-(2 * (vy - fy)) - Math.sqrt(4 * (vy - fy) * (vy - fy) + (4 * (vx - fx)) / k)) / 2;
  const ty = vy + u, tx = curveX(ty); // the touching point
  const endY = 14, endX = fx + ((fy - endY) * (tx - fx)) / (fy - ty);
  // A scatter of single holdings, all inside the curve.
  const dots = [[168, 82], [196, 58], [214, 96], [238, 70], [182, 104], [258, 88], [226, 44], [150, 66]];
  const figure = el("figure", { className: "jv-frontier", attrs: { "aria-hidden": "true" } });
  figure.append(
    svg(
      "svg",
      { viewBox: "0 0 300 124", preserveAspectRatio: "xMidYMid meet" },
      svg("path", { class: "jv-frontier-axis", d: "M34 8 V112 H292" }),
      svg("polyline", { class: "jv-frontier-curve", points: pts.join(" ") }),
      svg("line", { class: "jv-frontier-tangent", x1: fx, y1: fy, x2: endX.toFixed(1), y2: endY }),
      ...dots.map(([x, y]) => svg("rect", { class: "jv-frontier-dot", x: x - 2.5, y: y - 2.5, width: 5, height: 5 })),
      svg("rect", { class: "jv-frontier-pick", x: (tx - 4).toFixed(1), y: (ty - 4).toFixed(1), width: 8, height: 8 }),
    ),
    el("figcaption", {}, el("span", {}, "return ↑"), el("span", {}, "risk →")),
  );
  return figure;
}
