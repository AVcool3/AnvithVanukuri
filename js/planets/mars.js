/* ==========================================================================
   js/planets/mars.js  —  MARS · "tech"
   --------------------------------------------------------------------------
   A working outpost on a blocky red planet: the place where things get built.

   The planet is real Martian geography squeezed into cubes (Olympus Mons, the
   Tharsis volcanoes, Valles Marineris, the big impact basins, the polar caps).
   On the northern plains sits a small base, and each building is a doorway
   into one part of the tech work:

       the habitat dome  ->  StudioHone        (#/mars/studiohone)
       the rover         ->  Field work        (#/mars/fieldwork)
       the comms dish    ->  Stack             (#/mars/stack)
       the rocket + pad  ->  Builds            (#/mars/builds)

   Every word about the person comes from js/data.js (`profile`). The only
   text written here is interface copy (headings, labels) and a little
   obviously-fictional outpost flavor ("rover-1 parked").

   CONTENTS (search for the heading to jump)
     1. SETTINGS        sizes, where the base sits, colors        <- tweak here
     2. GEOGRAPHY       volcanoes, canyons, basins (real coordinates)
     3. TERRAIN         turns the geography into heights + colors
     4. MODEL HELPERS   tiny tools for drawing buildings out of cubes
     5. BUILDINGS       habitat, greenhouse, rocket, dish, solar, rover ...
     6. THE PLANET      export default { ... build() ... }
          6a. ground        the voxel globe + "where is the ground here?"
          6b. outpost       placing the buildings
          6c. rover         the loop it drives and the tracks it leaves
          6d. sky           atmosphere glow, Phobos + Deimos, dust devils
          6e. hotspots      the four clickable markers
          6f. update()      everything that moves, every frame
     7. PANELS          the mission-control consoles (HTML for each marker)
   ========================================================================== */
import * as THREE from "three";
import { voxelSphere, voxelMaterial, placeOnSurface, latLon, atmosphere, glowSprite, makeNoise, mulberry32, el, linkAttrs, ease } from "../kit.js";

/* ==========================================================================
   1. SETTINGS
   ========================================================================== */
const RADIUS = 8.5; // world size of the planet (given: keep)
const VOXELS = 36; // ground cubes along the radius on desktop. 28 = chunkier, 40 = finer (slower to build).
const CELL = RADIUS / 96; // size of one BUILDING cube (about 0.09): roughly a third of a ground cube

// Real Mars longitudes run west from a prime meridian. This is the west
// longitude that faces the camera on arrival. 84 puts the Tharsis volcanoes on
// the left of the disc, Olympus Mons near the left edge and Valles Marineris
// running across the middle.
const FACING_WEST_LON = 84;

// Where the outpost sits (site latitude / longitude; lon 0 faces the camera).
const BASE = { lat: 40, lon: 6 };
// The ground is levelled around the base: fully flat inside the first number
// (degrees of arc from BASE), back to natural terrain by the second.
const FLAT = { inner: 30, outer: 40, height: -1 };

// Ground colors. Change these to re-tint the whole planet.
const C = {
  ochre: new THREE.Color("#d6965a"), // bright dusty plains
  rust: new THREE.Color("#ac4b2a"), // the classic Mars red
  basalt: new THREE.Color("#4e3029"), // dark volcanic regions (Syrtis Major, Acidalia ...)
  tharsis: new THREE.Color("#d08d58"), // pale dust on the Tharsis bulge
  shield: new THREE.Color("#c98755"), // volcano flanks
  summit: new THREE.Color("#8a5138"), // volcano tops
  caldera: new THREE.Color("#6e3f2e"), // the pit at the top
  canyonFloor: new THREE.Color("#6a3526"),
  sand: new THREE.Color("#c98f58"), // dunes on the canyon floor
  basin: new THREE.Color("#dba46a"), // bright floors of the big impact basins
  regolith: new THREE.Color("#c57a4a"), // packed ground around the base
  ice: new THREE.Color("#e9e3dc"), // polar caps
  iceDust: new THREE.Color("#d9b9a2"), // dirty edge of the caps
};
// Rock layers you see in cliff faces (canyon walls, crater walls), bottom to top, repeating.
const STRATA = ["#7d3a24", "#a4512d", "#6a2f20", "#bf7641", "#8f4427", "#59281d", "#b0603a"].map((c) => new THREE.Color(c));

// Building colors.
const B = {
  hull: "#c6beb0", // white habitat panels (kept a little grey so sunlit sides don't blow out)
  hullShade: "#a9a092",
  frame: "#8d857a",
  steel: "#7f7a74",
  dark: "#2b2422",
  concrete: "#57504b",
  concreteDark: "#3d3835",
  berm: "#8f4a2c", // piled regolith around foundations
  orange: "#d9653a", // the outpost's accent paint
  red: "#c2452a",
  solar: "#17346b",
  solarLine: "#3464b8",
  leaf: ["#4fae4b", "#3d8f45", "#7bd05e", "#2f7a3c"],
  soil: "#5a3a26",
  // Lights (these glow):
  window: "#ffb24a", // warm habitat windows
  lamp: "#ffd9a0",
  cyan: "#a8ecff",
  grow: "#b8ff8a", // greenhouse grow-lights
  beacon: "#ff4a32",
  flameHot: "#fff1c2",
  flame: "#ff8a2a",
};
const GLOW_STRENGTH = 2.3; // how bright glowing cubes are. Above ~1.5 they bloom.

/* ==========================================================================
   2. GEOGRAPHY
   Real coordinates: [latitude, WEST longitude]. Heights and depths are in
   ground cubes (one cube is about 0.27 world units) and are hugely exaggerated;
   the real Olympus Mons would be a fifth of a cube tall.
   ========================================================================== */
const marsDir = (lat, west) => latLon(lat, FACING_WEST_LON - west);

// Shield volcanoes. R = radius in degrees, H = height, pit = caldera size (share of R).
const VOLCANOES = [
  { name: "Olympus Mons", lat: 18.6, west: 134, R: 12, H: 6.8, pit: 0.2, pitDepth: 1.3 },
  { name: "Ascraeus Mons", lat: 11.9, west: 104.5, R: 6.8, H: 4.0, pit: 0.24, pitDepth: 1.1 },
  { name: "Pavonis Mons", lat: 1.5, west: 113, R: 6.4, H: 3.5, pit: 0.24, pitDepth: 1.1 },
  { name: "Arsia Mons", lat: -8.4, west: 121, R: 7.4, H: 3.9, pit: 0.32, pitDepth: 1.2 },
  { name: "Alba Mons", lat: 40.5, west: 110, R: 11, H: 1.5, pit: 0.12, pitDepth: 0.8 },
  { name: "Elysium Mons", lat: 25, west: 213, R: 8, H: 4.4, pit: 0.2, pitDepth: 1.1 },
];
// The Tharsis bulge: a continent-sized swelling the big volcanoes stand on.
const BULGE = { lat: -2, west: 108, R: 30, H: 1.9 };

// Canyons, drawn as lines of points: [lat, west, half-width in degrees, depth].
const CANYONS = [
  // Valles Marineris, west to east, then its outflow channels turning north toward the plains.
  [[-6.5, 104, 3.0, 3.4], [-7.5, 94, 3.8, 4.6], [-9.5, 82, 5.4, 5.2], [-12.5, 71, 6.0, 5.4], [-14, 60, 5.0, 5.2], [-12, 50, 5.2, 4.6], [-6, 41, 5.0, 3.8], [1, 36, 4.4, 2.8], [8, 33, 3.6, 1.8]],
  // The parallel northern troughs (Ophir, Candor).
  [[-3, 80, 2.6, 3.4], [-4.5, 73, 3.6, 4.4], [-6.5, 66, 3.0, 3.6]],
  // Kasei Valles: an old flood channel running out onto the northern plains.
  [[14, 76, 2.2, 1.4], [21, 70, 2.6, 1.8], [25, 61, 2.6, 1.6], [26, 53, 2.2, 1.0]],
];

// The giant impact basins. D = depth, rim = height of the raised edge.
const BASINS = [
  { name: "Hellas", lat: -42, west: 290, R: 19, D: 4.0, rim: 1.1, bright: 1 },
  { name: "Argyre", lat: -50, west: 43, R: 9.5, D: 2.6, rim: 1.0, bright: 1 },
  { name: "Isidis", lat: 13, west: 273, R: 9, D: 1.6, rim: 0.5, bright: 0 },
];
// The polar caps start at these latitudes (degrees). Lower = bigger caps.
const CAP = { north: 71, south: 78 };
const RANDOM_CRATERS = 52; // smaller craters sprinkled over the southern highlands
const GROUND_ROUNDNESS = 0.6; // how smoothly the globe is lit: 0 = flat-faced cubes, 1 = a smooth ball (see groundMaterial in build)
// Painted-on shading that gives the terrain depth (see colorAt):
//   reach = how far around each spot to look (degrees), strength = how dark hollows get,
//   hill = how strongly slopes are lit from the north-west. Set strength and hill to 0 to turn it off.
const RELIEF = { reach: 2.6, strength: 0.14, hill: 0.075 };

// Dark patches you can see from Earth through a telescope: [lat, west, size in degrees].
const DARK_REGIONS = [
  [8, 290, 13], // Syrtis Major
  [50, 24, 15], // Acidalia
  [-25, 38, 13], // Mare Erythraeum
  [-27, 88, 9], // Solis Lacus
  [-30, 155, 14], // Mare Sirenum
  [-22, 220, 16], // Mare Cimmerium
  [-8, 340, 11], // Sinus Sabaeus
];

/* ==========================================================================
   3. TERRAIN
   survey(direction) answers "what is the ground like here?": how high it is
   and which feature (canyon, volcano, crater ...) it belongs to. The globe
   builder asks it for every cube, once for height and once for color.
   ========================================================================== */
const DEG = 180 / Math.PI;
const clamp = THREE.MathUtils.clamp;
/** Smooth ramp from 0 (at e0) to 1 (at e1). Works with e0 > e1 too. */
const ramp = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const MIN_HEIGHT = -5;
const MAX_HEIGHT = 8;

function makeTerrain(V) {
  const K = V / VOXELS; // on phones the cubes are bigger, so heights shrink to keep the same shapes
  const { fbm } = makeNoise(41);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const angle = (cosine) => Math.acos(clamp(cosine, -1, 1)) * DEG;
  const cosDeg = (deg) => Math.cos(deg / DEG);

  const baseDir = latLon(BASE.lat, BASE.lon);
  const bulgeDir = marsDir(BULGE.lat, BULGE.west);
  const volcanoes = VOLCANOES.map((v) => ({ ...v, c: marsDir(v.lat, v.west), cos: cosDeg(v.R) }));
  const dark = DARK_REGIONS.map(([lat, west, size]) => ({ c: marsDir(lat, west), size }));

  // Canyon lines: remember each point's direction and the step to the next one.
  const canyons = CANYONS.map((line) => {
    const pts = line.map(([lat, west, width, depth]) => ({ p: marsDir(lat, west), width, depth }));
    pts.forEach((a, i) => {
      const b = pts[i + 1];
      if (!b) return;
      a.ab = b.p.clone().sub(a.p);
      a.len2 = a.ab.lengthSq();
    });
    return pts;
  });
  const canyonCenter = marsDir(-5, 68);
  const canyonReach = cosDeg(52);

  // Craters: the named basins, then random ones (seeded, so they never move).
  const craters = BASINS.map((b) => ({ ...b, c: marsDir(b.lat, b.west), basin: true }));
  const rand = mulberry32(77);
  for (let tries = 0; craters.length < BASINS.length + RANDOM_CRATERS && tries < 4000; tries++) {
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const c = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a));
    const R = 3.6 + rand() * rand() * 6;
    if (c.y > 0.2 && rand() > 0.3) continue; // most craters are in the old southern highlands
    if (Math.abs(c.y) > 0.93) continue; // not on the caps
    if (angle(dot(c, baseDir)) < FLAT.outer + R) continue; // not on the base
    if (dot(c, canyonCenter) > cosDeg(42) && Math.abs(c.y + 0.1) < 0.32) continue; // not in the canyon
    if (volcanoes.some((v) => angle(dot(c, v.c)) < v.R + R)) continue; // not on a volcano
    if (craters.some((o) => angle(dot(c, o.c)) < (o.R + R) * 0.8)) continue; // not on each other
    craters.push({ c, R, D: 0.9 + R * 0.13, rim: 0.75 });
  }
  craters.forEach((cr) => (cr.cos = cosDeg(cr.R * 1.35)));

  // One result object, reused for every call (this runs a few hundred thousand times).
  const s = { h: 0, n1: 0, n2: 0, south: 0, bulge: 0, volcano: 0, caldera: false, canyon: 0, crater: 0, rim: 0, basin: 0, flat: 0, dark: 0 };

  function survey(d, forColor) {
    // Two layers of noise: n1 = continent-sized, n2 = hill-sized.
    const n1 = fbm(d.x * 1.4 + 11, d.y * 1.4, d.z * 1.4, 4);
    const n2 = fbm(d.x * 4.2, d.y * 4.2 + 5, d.z * 4.2, 3);
    // The great divide: smooth low plains in the north, rough high ground in the south.
    const south = ramp(-0.2, 0.3, -d.y + n1 * 0.5 + 0.04);
    let h = -1.1 + south * 2.1 + n1 * 0.9 + n2 * (0.25 + south * 0.75);
    s.n1 = n1; s.n2 = n2; s.south = south;
    s.volcano = 0; s.caldera = false; s.canyon = 0; s.crater = 0; s.rim = 0; s.basin = 0;

    // Tharsis bulge.
    const bulgeAngle = angle(dot(d, bulgeDir)) / BULGE.R;
    s.bulge = Math.exp(-bulgeAngle * bulgeAngle);
    h += BULGE.H * s.bulge;

    // Craters: a bowl with a raised rim. The big basins get a flat floor instead.
    for (let i = 0; i < craters.length; i++) {
      const cr = craters[i];
      const cosine = dot(d, cr.c);
      if (cosine < cr.cos) continue;
      const t = angle(cosine) / cr.R;
      if (t < 1) {
        h -= cr.basin ? cr.D * ramp(1, 0.55, t) : cr.D * (1 - t * t);
        s.crater = Math.max(s.crater, 1 - t);
        if (cr.bright) s.basin = Math.max(s.basin, ramp(1, 0.6, t));
      }
      if (t > 0.72 && t < 1.35) {
        const edge = Math.sin(((t - 0.72) / 0.63) * Math.PI);
        h += cr.rim * edge;
        s.rim = Math.max(s.rim, edge);
      }
    }

    // Volcanoes: a wide dome that ends in a cliff, with a pit on top.
    for (let i = 0; i < volcanoes.length; i++) {
      const v = volcanoes[i];
      const cosine = dot(d, v.c);
      if (cosine < v.cos) continue;
      const t = angle(cosine) / v.R + n2 * 0.08;
      if (t >= 1) continue;
      h += v.H * (1 - Math.pow(Math.max(t, 0), 1.7)) * ramp(1, 0.9, t) + 0.5;
      s.volcano = Math.max(s.volcano, 1 - t);
      if (t < v.pit) {
        h -= v.pitDepth;
        s.caldera = true;
      }
    }

    // Canyons: find the nearest point on each line, then cut a flat-floored trench.
    if (dot(d, canyonCenter) > canyonReach) {
      let cut = 0, share = 0;
      for (let l = 0; l < canyons.length; l++) {
        const line = canyons[l];
        for (let i = 0; i < line.length - 1; i++) {
          const a = line[i], b = line[i + 1];
          const t = clamp(((d.x - a.p.x) * a.ab.x + (d.y - a.p.y) * a.ab.y + (d.z - a.p.z) * a.ab.z) / a.len2, 0, 1);
          const dx = d.x - (a.p.x + a.ab.x * t), dy = d.y - (a.p.y + a.ab.y * t), dz = d.z - (a.p.z + a.ab.z * t);
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) * DEG + n2 * 1.7; // noise = ragged walls
          const width = a.width + (b.width - a.width) * t;
          const depth = a.depth + (b.depth - a.depth) * t;
          const c = depth * ramp(1, 0.5, dist / width);
          if (c > cut) { cut = c; share = c / depth; }
        }
      }
      h -= cut;
      s.canyon = share;
    }

    // Polar plateaus (the caps are slightly raised).
    const lat = Math.asin(clamp(d.y, -1, 1)) * DEG;
    h += 1.0 * ramp(CAP.north, CAP.north + 5, lat + n2 * 6) + 0.9 * ramp(CAP.south, CAP.south + 4, -lat + n2 * 6);

    // Dark regions (only needed when choosing a color).
    if (forColor) {
      let shade = fbm(d.x * 2.2 + 31, d.y * 2.2, d.z * 2.2, 3) * 1.1 - 0.2;
      for (let i = 0; i < dark.length; i++) {
        const t = angle(dot(d, dark[i].c)) / dark[i].size;
        if (t < 2) shade += Math.exp(-t * t) * 0.6;
      }
      s.dark = ramp(0.04, 0.32, shade);
    }

    // Level the ground around the outpost.
    s.flat = ramp(FLAT.outer, FLAT.inner, angle(dot(d, baseDir)));
    h = h * (1 - s.flat) + FLAT.height * s.flat;

    s.h = clamp(h, MIN_HEIGHT, MAX_HEIGHT) * K;
    return s;
  }

  // Color of one cube. `depth` = how far below the surface it is, `d` = its distance from the center in cubes.
  const out = new THREE.Color();
  const tangentA = new THREE.Vector3(), tangentB = new THREE.Vector3(), nearby = new THREE.Vector3();
  function colorAt({ dir, depth, d }) {
    const t = survey(dir, true);
    const lat = Math.asin(clamp(dir.y, -1, 1)) * DEG;
    const level = Math.floor((d - V) / K + 40); // absolute height of this cube, in whole steps

    // Polar caps: white, with a dusty edge.
    const cap = Math.max(lat + t.n2 * 6 - CAP.north, -lat + t.n2 * 6 - CAP.south);
    if (cap > 0 && depth < 2 && t.flat < 0.5) return out.copy(C.iceDust).lerp(C.ice, clamp(cap * 0.3 + 0.1, 0, 1));

    // Look at the ground in a small ring around this spot. Two things come out of it:
    //   steep  = how much the height changes nearby (cliffs)
    //   relief = how much lower/higher this spot is than its surroundings (hollows and crests)
    // RELIEF.reach = how far around to look, in degrees.
    tangentA.set(dir.z, 0, -dir.x);
    if (tangentA.lengthSq() < 1e-4) tangentA.set(1, 0, 0);
    tangentA.normalize();
    tangentB.crossVectors(dir, tangentA);
    let around = 0, low = Infinity, high = -Infinity, slope = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      nearby.copy(dir).addScaledVector(tangentA, (Math.cos(a) * RELIEF.reach) / DEG).addScaledVector(tangentB, (Math.sin(a) * RELIEF.reach) / DEG).normalize();
      const h = heightAt(nearby) / K;
      around += h;
      low = Math.min(low, h);
      high = Math.max(high, h);
      slope += h * (Math.cos(a) - Math.sin(a)); // + when the ground rises toward the south-east, i.e. this spot faces north-west
    }
    const steep = high - low;
    const relief = heightAt(dir) / K - around / 6;

    // Cliff faces: striped rock layers, keyed to absolute height so the stripes line up along a canyon.
    // (Only where the ground really is steep: on gentle slopes a cube can be "one deep" just
    // because the globe's staircase runs diagonally there.)
    if (depth >= 1.8 || (depth >= 1 && steep > 2.2)) {
      out.copy(STRATA[level % STRATA.length]);
      return out.multiplyScalar(1 - Math.min(depth, 5) * 0.06); // deeper = darker
    }

    // Open ground: bright dust or red rust, darkened where the bedrock shows.
    out.copy(C.ochre).lerp(C.rust, clamp(0.3 + t.n2 * 1.6 + t.south * 0.4, 0, 1));
    out.lerp(C.basalt, t.dark * 0.85);
    if (t.bulge > 0.35) out.lerp(C.tharsis, (t.bulge - 0.35) * 0.9);
    if (t.basin > 0) out.lerp(C.basin, t.basin * 0.75);
    else if (t.crater > 0.25) out.multiplyScalar(0.84);
    if (t.rim > 0.3) out.lerp(C.ochre, 0.3 * t.rim);
    if (t.volcano > 0) {
      out.lerp(C.shield, 0.75);
      out.lerp(C.summit, ramp(0.45, 0.9, t.volcano) * 0.6);
      out.multiplyScalar(level % 2 ? 1.05 : 0.95); // every other step slightly darker: reads as contour lines
    }
    if (t.caldera) out.copy(C.caldera);
    // Wind-blown dune stripes on the northern plains (color only).
    if (t.south < 0.5 && t.volcano === 0 && t.canyon < 0.04) {
      const stripe = Math.sin((dir.x * 0.6 + dir.y * 0.3 - dir.z * 0.74) * 70 + t.n1 * 9);
      out.multiplyScalar(1 + stripe * 0.035 * (1 - t.south * 2));
    }
    // Canyons: a dark floor with pale dunes; the stepped walls show the rock layers like contour lines.
    if (t.canyon > 0.8) out.copy(C.canyonFloor).lerp(C.sand, clamp(0.2 + t.n2 * 2.6, 0, 0.6));
    else if (t.canyon > 0.04) out.copy(STRATA[level % STRATA.length]).multiplyScalar(1.08);
    if (t.flat > 0) out.lerp(C.regolith, 0.45 * t.flat);

    // Relief shading: there are no cast shadows, so fake depth with brightness.
    // Hollows go darker, crests a touch lighter. RELIEF.strength = how strong the effect is.
    out.multiplyScalar(1 + clamp(relief * RELIEF.strength, t.volcano > 0 ? -0.2 : -0.42, 0.16));
    // Hill shading, the way maps do it: slopes facing north-west are lit, slopes facing
    // south-east are in shade. It's painted on, so it doesn't follow the real sun, but it
    // is what makes volcanoes and crater rims read as shapes. RELIEF.hill = strength.
    out.multiplyScalar(1 + clamp(slope * RELIEF.hill, -0.3, 0.24));
    return out;
  }

  // Heights are asked for a few hundred thousand times while the globe is built,
  // so survey the planet once on a 1-degree grid and read between the grid points after that.
  const COLS = 360, ROWS = 181;
  const map = new Float32Array((COLS + 1) * ROWS);
  const at = new THREE.Vector3();
  for (let row = 0; row < ROWS; row++) {
    const lat = (row - 90) / DEG;
    for (let col = 0; col <= COLS; col++) {
      const lon = (col - 180) / DEG;
      at.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
      map[row * (COLS + 1) + col] = survey(at, false).h;
    }
  }
  function heightAt(d) {
    const row = clamp(Math.asin(clamp(d.y, -1, 1)) * DEG + 90, 0, ROWS - 1.0001);
    const col = clamp(Math.atan2(d.x, d.z) * DEG + 180, 0, COLS - 0.0001);
    const r = Math.floor(row), c = Math.floor(col), fr = row - r, fc = col - c;
    const i = r * (COLS + 1) + c;
    return (map[i] * (1 - fc) + map[i + 1] * fc) * (1 - fr) + (map[i + COLS + 1] * (1 - fc) + map[i + COLS + 2] * fc) * fr;
  }

  return { heightAt, colorAt, K };
}

/* ==========================================================================
   4. MODEL HELPERS
   A building is a "model": a list of cubes on a small grid. Each cube has a
   color and a kind:
       "solid"  normal painted cube (lit by the sun)
       "glow"   a light: always bright, blooms (windows, lamps, flames)
       "glass"  see-through (greenhouse roof, canopies)
   Writing to the same grid cell twice replaces the cube, so you can paint a
   wall and then put a window "into" it.
   ========================================================================== */
function newModel(size = CELL) {
  return { size, cells: new Map() };
}
function put(m, x, y, z, color, kind = "solid") {
  m.cells.set(`${x},${y},${z}`, [x, y, z, color, kind]);
}
/** Fill a box of cubes (corners inclusive). */
function box(m, [x0, y0, z0], [x1, y1, z1], color, kind = "solid") {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) put(m, x, y, z, color, kind);
}
/** A flat round slab (or a cylinder, if y0 < y1). `paint` may be a color or (x, z, distance) => color. */
function disc(m, cx, cz, r, y0, y1, paint, kind = "solid") {
  const R = Math.ceil(r);
  for (let x = -R; x <= R; x++)
    for (let z = -R; z <= R; z++) {
      const dist = Math.hypot(x, z);
      if (dist > r) continue;
      const color = typeof paint === "function" ? paint(x, z, dist) : paint;
      if (color == null) continue;
      for (let y = y0; y <= y1; y++) put(m, cx + x, y, cz + z, color, kind);
    }
}
/** A hollow dome (upper half of a ball). paint(x, y, z) -> [color, kind]; x,y,z are relative to the dome's center. */
function dome(m, cx, cy, cz, r, paint) {
  const R = Math.ceil(r);
  for (let x = -R; x <= R; x++)
    for (let y = 0; y <= R; y++)
      for (let z = -R; z <= R; z++) {
        const dist = Math.hypot(x, y, z);
        if (dist > r + 0.3 || dist < r - 1.0) continue;
        const cube = paint(x, y, z);
        if (cube) put(m, cx + x, cy + y, cz + z, cube[0], cube[1] || "solid");
      }
}

// The three materials every building shares.
const unitCube = new THREE.BoxGeometry(1, 1, 1);
const solidMaterial = voxelMaterial();
const glowMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(GLOW_STRENGTH, GLOW_STRENGTH, GLOW_STRENGTH) });
const glassMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false, flatShading: true }); // Lambert = no mirror-like glare
const MATERIALS = { solid: solidMaterial, glow: glowMaterial, glass: glassMaterial };

/**
 * A batch collects many models (each with its own position on the planet) and
 * turns them into just three meshes, one per kind, so the whole static base
 * costs three draw calls.
 */
function makeBatch(seed = 5, materials = MATERIALS) {
  const lists = { solid: [], glow: [], glass: [] };
  const rand = mulberry32(seed);
  const cellMatrix = new THREE.Matrix4();
  const color = new THREE.Color();
  return {
    /**
     * model   from newModel()
     * matrix  where it goes (THREE.Matrix4), usually from an object stood on the surface
     * bend    true = sink far-away cubes a little so wide buildings follow the planet's curve
     */
    add(model, matrix, bend = true) {
      const size = model.size;
      const buried = (x, y, z) => model.cells.get(`${x},${y},${z}`)?.[4] === "solid";
      model.cells.forEach(([x, y, z, paint, kind]) => {
        // Skip cubes nobody can see (completely surrounded by other solid cubes).
        if (kind === "solid" && buried(x + 1, y, z) && buried(x - 1, y, z) && buried(x, y + 1, z) && buried(x, y - 1, z) && buried(x, y, z + 1) && buried(x, y, z - 1)) return;
        const px = x * size, pz = z * size;
        let py = (y + 0.5) * size;
        if (bend) py -= (px * px + pz * pz) / (2 * RADIUS);
        cellMatrix.makeScale(size, size, size).setPosition(px, py, pz);
        color.set(paint);
        if (kind === "solid") color.multiplyScalar(1 + (rand() - 0.5) * 0.09); // slight per-cube variation
        lists[kind].push([matrix ? new THREE.Matrix4().multiplyMatrices(matrix, cellMatrix) : cellMatrix.clone(), color.clone()]);
      });
      return this;
    },
    /** -> THREE.Group holding up to three InstancedMeshes. */
    build() {
      const group = new THREE.Group();
      Object.entries(lists).forEach(([kind, list]) => {
        if (!list.length) return;
        const mesh = new THREE.InstancedMesh(unitCube, materials[kind], list.length);
        list.forEach(([matrix, tint], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, tint);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
        if (kind === "glass") mesh.renderOrder = 2;
        group.add(mesh);
        group.userData[kind] = mesh;
      });
      return group;
    },
    count: () => lists.solid.length + lists.glow.length + lists.glass.length,
  };
}
/** Shortcut: one model -> its own group (for things that move: rocket, dish, rover). */
const meshesFor = (model, seed, materials) => makeBatch(seed, materials).add(model, null, false).build();

/* ==========================================================================
   5. BUILDINGS
   Each function returns a model. Units are building cubes (CELL, about 0.09
   world units). x = east, y = up, z = toward the viewer on arrival (south).
   y = 0 is the first cube above the ground; negative y is foundation.
   ========================================================================== */

/** The main habitat: a big dome with an airlock, plus a lab module on stilts. This is StudioHone's home. */
function habitatModel() {
  const m = newModel();
  // Foundation: a berm of piled regolith with a concrete floor on top.
  disc(m, 0, 0, 12.2, -5, -2, B.berm);
  disc(m, 0, 0, 11, -1, -1, B.concreteDark);
  disc(m, 0, 0, 10.2, 0, 0, B.concrete);

  // The dome. Rows 3-4 are a ring of windows; the top is a skylight.
  dome(m, 0, 1, 0, 9, (x, y, z) => {
    const slice = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16);
    if (y === 3 || y === 4) return slice % 2 === 0 ? [B.window, "glow"] : [B.frame];
    if (y === 9) return Math.hypot(x, z) < 1.6 ? [B.lamp, "glow"] : [B.frame];
    if (y === 8) return [B.frame];
    if (y === 6 || y === 0) return [B.hullShade];
    return [B.hull];
  });

  // Airlock on the front, with a door, a light over it and steps down.
  box(m, [-2, 1, 8], [2, 5, 12], B.hullShade);
  box(m, [-3, 6, 8], [3, 6, 13], B.orange);
  box(m, [-1, 1, 12], [1, 3, 12], B.dark);
  box(m, [-1, 4, 12], [1, 4, 12], B.window, "glow");
  box(m, [-2, 0, 13], [2, 0, 15], B.concrete);

  // Lab module: a cylinder lying on its side to the east, joined to the dome by a collar.
  box(m, [8, 2, -1], [10, 5, 1], B.frame);
  for (let x = 10; x <= 22; x++)
    for (let y = 1; y <= 8; y++)
      for (let z = -4; z <= 4; z++) {
        const r = Math.hypot(y - 4.5, z);
        if (r > 3.7) continue;
        const cap = x === 10 || x === 22;
        if (!cap && r < 2.6) continue; // hollow
        put(m, x, y, z, x === 11 || x === 21 ? B.orange : B.hull);
      }
  [13, 15, 17, 19].forEach((x) => box(m, [x, 4, 3], [x, 5, 4], B.window, "glow")); // portholes, front
  [14, 18].forEach((x) => box(m, [x, 4, -4], [x, 5, -3], B.window, "glow")); // and back
  box(m, [22, 4, -1], [22, 5, 0], B.cyan, "glow"); // end window
  [11, 21].forEach((x) => box(m, [x, -4, -3], [x, 0, 3], B.steel)); // cradle legs
  box(m, [16, 9, 0], [16, 15, 0], B.steel); // whip antenna
  put(m, 16, 16, 0, B.beacon, "glow");
  box(m, [12, 9, -1], [13, 9, 0], B.steel); // roof vents

  // Odds and ends by the door: cargo crates and a tank.
  box(m, [5, 0, 11], [6, 1, 12], B.orange);
  box(m, [7, 0, 12], [7, 0, 13], B.steel);
  box(m, [5, 2, 11], [5, 2, 11], B.hullShade);
  disc(m, -6, 11, 1.6, 0, 3, B.hull);
  disc(m, -6, 11, 1.6, 2, 2, B.orange);
  return m;
}

/** A smaller dome joined to the habitat by a tube (crew quarters, if you like). */
function annexModel() {
  const m = newModel();
  disc(m, 0, 0, 7.6, -5, -2, B.berm);
  disc(m, 0, 0, 6.6, -1, 0, B.concreteDark);
  dome(m, 0, 1, 0, 5.4, (x, y, z) => {
    const slice = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 10);
    if (y === 2) return slice % 2 === 0 ? [B.window, "glow"] : [B.frame];
    if (y >= 5) return Math.hypot(x, z) < 1.2 ? [B.cyan, "glow"] : [B.frame];
    return [y === 0 ? B.hullShade : B.hull];
  });
  // Tube toward the main dome (east), with a glass roof strip.
  box(m, [5, 1, -1], [11, 3, 1], B.hullShade);
  box(m, [6, 3, 0], [10, 3, 0], B.cyan, "glass");
  box(m, [5, -4, -1], [11, 0, 1], B.steel);
  return m;
}

/** The greenhouse: a glass tunnel with planters and grow-lights inside. */
function greenhouseModel() {
  const m = newModel();
  const rand = mulberry32(21);
  box(m, [-11, -5, -7], [11, -2, 7], B.berm);
  box(m, [-10, -1, -6], [10, 0, 6], B.concreteDark);
  for (let x = -10; x <= 10; x++)
    for (let y = 1; y <= 7; y++)
      for (let z = -6; z <= 6; z++) {
        const r = Math.hypot(y - 1, z);
        if (r > 5.9) continue;
        const end = Math.abs(x) === 10;
        if (!end && r < 4.8) continue;
        const rib = (x + 10) % 4 === 0 || y === 1;
        if (end) put(m, x, y, z, B.hull);
        else if (rib) put(m, x, y, z, B.hull);
        else put(m, x, y, z, "#cfeee0", "glass");
      }
  // Two planter rows, plants of different heights, and a line of grow-lights along the ridge.
  for (let x = -8; x <= 8; x++)
    [-3, -2, 2, 3].forEach((z) => {
      put(m, x, 1, z, B.soil);
      put(m, x, 2, z, B.leaf[Math.floor(rand() * B.leaf.length)]);
      if (rand() > 0.55) put(m, x, 3, z, B.leaf[Math.floor(rand() * B.leaf.length)]);
    });
  for (let x = -8; x <= 8; x += 2) put(m, x, 5, 0, B.grow, "glow");
  // Door on the east end, water tank on the west end.
  box(m, [10, 1, -1], [10, 3, 1], B.dark);
  put(m, 10, 4, 0, B.grow, "glow");
  disc(m, -14, 0, 2.3, -4, 4, B.hullShade);
  disc(m, -14, 0, 2.3, 5, 5, B.steel);
  disc(m, -14, 0, 2.3, 2, 2, "#4f86c6");
  box(m, [-12, 1, 0], [-11, 1, 0], B.steel);
  return m;
}

/** The launch pad: scorched concrete, edge lights, a service tower and fuel tanks. */
function padModel() {
  const m = newModel();
  disc(m, 0, 0, 13.4, -5, -2, B.berm);
  disc(m, 0, 0, 12.4, -1, -1, B.concreteDark);
  disc(m, 0, 0, 12.4, 0, 0, (x, z, dist) => {
    if (dist < 4.2) return "#2a2523"; // blast scorch
    if (dist > 8.6 && dist < 9.9) return "#cfc7ba"; // painted ring
    if ((Math.abs(x) < 1 || Math.abs(z) < 1) && dist > 4.2 && dist < 8.6) return B.orange; // cross
    return B.concrete;
  });
  // Edge lights.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    put(m, Math.round(Math.cos(a) * 11.4), 1, Math.round(Math.sin(a) * 11.4), i % 2 ? B.window : B.cyan, "glow");
  }
  // Service tower: an open lattice with an arm reaching to the rocket.
  for (let y = 1; y <= 27; y++)
    for (let x = -11; x <= -9; x++)
      for (let z = -1; z <= 1; z++) {
        const corner = (x === -11 || x === -9) && (z === -1 || z === 1);
        const ring = y % 4 === 0 && (x !== -10 || z !== 0);
        const brace = (x === -10 || z === 0) && !(x === -10 && z === 0) && y % 4 === 2;
        if (corner || ring || brace) put(m, x, y, z, y % 8 < 4 ? B.red : "#8a2f1f");
      }
  box(m, [-11, 28, -1], [-9, 28, 1], B.steel);
  box(m, [-8, 20, 0], [-4, 20, 0], B.steel);
  box(m, [-8, 21, 0], [-8, 21, 0], B.window, "glow");
  box(m, [-10, 29, 0], [-10, 31, 0], B.steel);
  // Fuel: a ball tank on legs and a long tank, with a pipe to the pad.
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 3; y++)
      for (let z = -3; z <= 3; z++) if (Math.hypot(x, y, z) <= 3.3) put(m, 9 + x, 4 + y, -8 + z, y === 0 ? B.orange : B.hull);
  [[7, -10], [11, -10], [7, -6], [11, -6]].forEach(([x, z]) => box(m, [x, -3, z], [x, 1, z], B.steel));
  for (let x = 5; x <= 10; x++)
    for (let y = 1; y <= 4; y++)
      for (let z = 7; z <= 10; z++) if (Math.hypot(y - 2.5, z - 8.5) < 2.1) put(m, x, y, z, x === 5 || x === 10 ? B.steel : B.hullShade);
  box(m, [4, 1, 8], [1, 1, 8], B.steel);
  return m;
}

/** The rocket. Its own model so it can lift off the pad. */
function rocketModel() {
  const m = newModel();
  // Engine bell.
  disc(m, 0, 0, 1.6, 1, 2, B.dark);
  // Body: an eight-sided tube with painted bands.
  for (let y = 3; y <= 22; y++)
    disc(m, 0, 0, 2.6, y, y, (x, z, dist) => {
      if (y === 5 || y === 6) return "#3a3533"; // interstage
      if ((y === 12 || y === 13) && dist > 1.6) return (x + z + y) % 2 === 0 ? B.dark : B.hull; // checker band
      if (y === 19 || y === 20) return B.orange;
      return B.hull;
    });
  // Nose cone, getting narrower.
  disc(m, 0, 0, 2.2, 23, 24, B.hull);
  disc(m, 0, 0, 1.5, 25, 26, B.red);
  disc(m, 0, 0, 1.0, 27, 28, B.red);
  box(m, [0, 29, 0], [0, 30, 0], B.red);
  // Porthole on the front.
  box(m, [0, 16, 2], [0, 17, 2], B.cyan, "glow");
  box(m, [-1, 16, 2], [-1, 17, 2], B.dark);
  box(m, [1, 16, 2], [1, 17, 2], B.dark);
  // Four fins that double as landing legs.
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
    for (let i = 0; i < 3; i++) box(m, [dx * (3 + i), 1 - (i === 2 ? 1 : 0), dz * (3 + i)], [dx * (3 + i), 8 - i * 3, dz * (3 + i)], B.red);
    put(m, dx * 5, 0, dz * 5, B.dark);
  });
  return m;
}

/** The rocket's flame (only shown while the engine is lit). Points down from y = 0. */
function flameModel() {
  const m = newModel();
  for (let y = 0; y < 11; y++) {
    const r = y < 3 ? 1.6 : y < 6 ? 1.2 : y < 9 ? 0.7 : 0;
    disc(m, 0, 0, r, -y - 1, -y - 1, y < 4 ? B.flameHot : B.flame, "glow");
  }
  return m;
}

/** Comms: the pedestal for the big dish, three masts and an equipment shed. */
function commsModel() {
  const m = newModel();
  disc(m, 0, 0, 6.4, -5, -2, B.berm);
  disc(m, 0, 0, 5.4, -1, 0, B.concreteDark);
  box(m, [-1, 1, -1], [1, 8, 1], B.hullShade);
  box(m, [-1, 4, -1], [1, 4, 1], B.orange);
  box(m, [-2, 9, -2], [2, 9, 2], B.steel);
  // Masts: thin lattice poles with a red light on top. [x, z, height]
  [[10, -5, 19], [13, 3, 12], [-9, -6, 24]].forEach(([x, z, tall]) => {
    box(m, [x - 1, -4, z - 1], [x + 1, 0, z + 1], B.concreteDark);
    for (let y = 1; y <= tall; y++) {
      put(m, x, y, z, y % 6 < 3 ? B.red : B.hull);
      if (y % 5 === 0 && y < tall - 1) {
        put(m, x - 1, y, z, B.steel);
        put(m, x + 1, y, z, B.steel);
      }
    }
    put(m, x, tall + 1, z, B.beacon, "glow");
  });
  // Equipment shed with a lit window.
  box(m, [5, -4, 6], [10, 3, 10], B.hullShade);
  box(m, [5, 4, 6], [10, 4, 10], B.orange);
  box(m, [6, 2, 10], [7, 2, 10], B.window, "glow");
  box(m, [9, 1, 10], [9, 2, 10], B.dark);
  return m;
}

/** A dish (bowl opening toward +y). `r` = radius in cubes. Used big and small. */
function dishModel(r, feed = true) {
  const m = newModel();
  const curve = r * 1.9;
  const R = Math.ceil(r);
  for (let x = -R; x <= R; x++)
    for (let z = -R; z <= R; z++) {
      const dist = Math.hypot(x, z);
      if (dist > r + 0.2) continue;
      const y = Math.round((dist * dist) / curve);
      const rim = dist > r - 0.9;
      put(m, x, y, z, rim ? B.orange : x === 0 || z === 0 ? B.frame : B.hull);
      if (!rim && Math.round(((dist + 1) * (dist + 1)) / curve) > y + 1) put(m, x, y + 1, z, B.hull); // close gaps on the steep part
    }
  if (feed) {
    // The feed horn: held over the middle of the bowl on four struts; its tip glows.
    const top = Math.round(r * 0.95);
    box(m, [0, 0, 0], [0, -2, 0], B.steel);
    for (let i = 1; i <= top; i++) {
      const out = Math.round((r - 1.5) * (1 - i / top));
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
        if (out > 0) put(m, dx * out, Math.round((out * out) / curve) + i, dz * out, B.steel);
      });
    }
    box(m, [0, top, 0], [0, top + 1, 0], B.dark);
    put(m, 0, top - 1, 0, B.window, "glow");
  }
  return m;
}

/** One solar panel (lying flat; it's tilted when placed) and the post it stands on. */
function solarPanelModel() {
  const m = newModel();
  for (let x = -4; x <= 4; x++)
    for (let z = -3; z <= 3; z++) {
      const edge = Math.abs(x) === 4 || Math.abs(z) === 3;
      put(m, x, 0, z, edge ? "#b5b1a9" : x === 0 || z === 0 ? B.solarLine : B.solar);
    }
  return m;
}
function solarPostModel() {
  const m = newModel();
  box(m, [0, -5, 0], [0, 3, 0], B.steel);
  box(m, [-1, -5, -1], [1, -1, 1], B.concreteDark);
  return m;
}

/** A path light: a short post with a warm lamp on top. */
function lampModel() {
  const m = newModel();
  box(m, [0, -4, 0], [0, 2, 0], B.steel);
  put(m, 0, 3, 0, B.lamp, "glow");
  return m;
}

/** A boulder (a few dark cubes). */
function rockModel(rand) {
  const m = newModel();
  const tone = ["#6b3a2a", "#7d4630", "#56302a"][Math.floor(rand() * 3)];
  const w = rand() > 0.6 ? 1 : 0;
  box(m, [0, -3, 0], [w, -1, rand() > 0.5 ? 1 : 0], tone);
  if (rand() > 0.4) put(m, 0, 0, 0, tone);
  return m;
}

/** The rover. Smaller cubes than the buildings so it can have detail. Drives toward +z. */
const ROVER_CELL = CELL * 0.72;
function roverModel() {
  const m = newModel(ROVER_CELL);
  // Six wheels.
  [-5, 0, 5].forEach((z) =>
    [-5, 5].forEach((x) => {
      box(m, [x, 0, z - 1], [x, 2, z + 1], "#262120");
      put(m, x, 1, z, "#8a8278");
    }),
  );
  // Chassis and a white body with an orange stripe.
  box(m, [-4, 2, -6], [4, 2, 6], "#4a4542");
  box(m, [-3, 3, -6], [3, 4, 6], B.hull);
  box(m, [-3, 3, -6], [3, 3, 6], B.orange);
  // Cabin at the front with a glass canopy and a lit interior.
  box(m, [-3, 5, 1], [3, 7, 5], B.hull);
  box(m, [-2, 5, 5], [2, 6, 6], B.cyan, "glass");
  box(m, [-2, 6, 2], [2, 6, 4], B.window, "glow");
  box(m, [-3, 6, 2], [-3, 6, 4], B.window, "glow");
  box(m, [3, 6, 2], [3, 6, 4], B.window, "glow");
  box(m, [-3, 8, 1], [3, 8, 5], B.hullShade);
  // Solar deck at the back.
  box(m, [-4, 5, -6], [4, 5, -1], B.solar);
  box(m, [-4, 5, -4], [4, 5, -4], B.solarLine);
  box(m, [0, 5, -6], [0, 5, -1], B.solarLine);
  // Camera mast (the "head") and a whip antenna.
  box(m, [2, 9, 4], [2, 12, 4], B.steel);
  box(m, [1, 13, 4], [3, 13, 5], B.hullShade);
  put(m, 1, 13, 6, B.cyan, "glow");
  put(m, 3, 13, 6, B.cyan, "glow");
  box(m, [-3, 9, 1], [-3, 13, 1], B.steel);
  put(m, -3, 14, 1, B.beacon, "glow");
  // Headlights.
  put(m, -2, 4, 7, B.lamp, "glow");
  put(m, 2, 4, 7, B.lamp, "glow");
  return m;
}

/* ==========================================================================
   6. THE PLANET
   ========================================================================== */

// Where each building stands, as [degrees east, degrees north] of BASE.
// One degree is about 0.15 world units (1.7 building cubes).
const SITE = {
  habitat: [0, 0],
  annex: [-12.5, 1.5],
  greenhouse: [-13, -13],
  pad: [17, 12],
  comms: [-20, 11],
  smallDishes: [[-27, 6, 30], [-25, 15, -40]], // [east, north, which way it faces]
  solar: { at: [15, -11.5], rows: 2, perRow: 3, gapEast: 6.4, gapNorth: 5.6 },
  lamps: [[-4.5, -8.5], [4.5, -8.5], [9.5, -3.5], [13, 4], [9, 9], [-6, 8], [-13, 9], [-17, 3], [-5, -12.5]],
};
// The rover's loop, as points it passes through (same units). It's smoothed into a curve.
// It threads between the buildings, so if you move a building, check the route.
const ROVER_ROUTE = [[-9, -21], [-2, -15.5], [4, -20.5], [14, -22.5], [24, -19.5], [27.5, -10.5], [24, -4.6], [15, -5.6], [8, -7], [2.5, -11], [-3.4, -10.2], [-7.5, -6.4], [-14, -5.4], [-23, -5], [-30, -10], [-29, -19], [-20, -23]];
const ROVER_START = 0.085; // where on the loop it is when the page loads (0..1)
const ROVER_SPEED = 0.3; // world units per second (the loop is ~21 units long)
const POWER_ON_SECONDS = 1.6; // how long the base's lights take to flicker on when you arrive
const TRACK_LENGTH = 0.8; // how much of the loop keeps its tracks before the wind covers them (0..1)

export default {
  id: "mars",
  name: "Mars",
  role: "tech",
  title: "Mars",
  kicker: "fourth planet · tech",
  tagline: "Where things get built: engineering work, the stack, and StudioHone.",
  fonts: "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600;700&family=Martian+Mono:wght@300;400;500;600&display=swap",
  radius: RADIUS,
  tilt: 25, // Mars really is tilted 25 degrees
  autoRotate: 0.03,
  homeShift: 0.1,
  theme: {
    accent: "#ff9d4d", // marker dots, nav dot, focus rings
    sky: "#ffd6bf", // warm tint over the stars while you're here
  },

  build(ctx) {
    const V = Math.round(VOXELS * ctx.detail);
    const size = RADIUS / V; // world size of one ground cube
    const terrain = makeTerrain(V);
    const group = new THREE.Group(); // turns with the planet
    const orbit = new THREE.Group(); // does not

    /* ---- 6a. ground --------------------------------------------------- */
    // The ground's material. Plain cubes are lit one flat face at a time, which on a
    // globe makes harsh zebra stripes wherever the staircase of cubes runs diagonally
    // to the sun. This blends each face's direction with the direction a smooth ball
    // would have there, so the planet is lit like a planet but still looks like cubes.
    // GROUND_ROUNDNESS: 0 = pure flat-faced cubes, 1 = lit exactly like a smooth ball.
    const groundMaterial = voxelMaterial();
    groundMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uRound = { value: GROUND_ROUNDNESS };
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", "varying vec3 vRadial;\nvoid main() {")
        .replace("#include <project_vertex>", "#include <project_vertex>\n  vRadial = normalMatrix * normalize((instanceMatrix * vec4(position, 1.0)).xyz);");
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "varying vec3 vRadial;\nuniform float uRound;\nvoid main() {")
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n  normal = normalize(mix(normal, normalize(vRadial), uRound));");
    };
    const planet = voxelSphere({
      material: groundMaterial,
      radius: RADIUS,
      voxels: V,
      heightAt: terrain.heightAt,
      minHeight: MIN_HEIGHT * terrain.K,
      maxHeight: MAX_HEIGHT * terrain.K,
      colorAt: terrain.colorAt,
      jitter: 0.07,
      seed: 4,
    });
    group.add(planet);

    /**
     * World distance from the planet's center to the top of the ground along `dir`.
     * (The kit's surfaceRadius gives the smooth height; this finds the actual
     * top face of the actual cube, so things sit on the steps properly.)
     */
    const probe = new THREE.Vector3();
    function groundAt(dir) {
      for (let r = V + terrain.heightAt(dir) + 2.5; r > V - 8; r -= 0.1) {
        const x = Math.round(dir.x * r), y = Math.round(dir.y * r), z = Math.round(dir.z * r);
        const len = Math.hypot(x, y, z);
        if (len <= V + terrain.heightAt(probe.set(x / len, y / len, z / len))) return (r + 0.05) * size;
      }
      return V * size;
    }

    // Directions around the base: baseDir(east, north) in degrees of arc.
    const baseCenter = latLon(BASE.lat, BASE.lon);
    const baseEast = new THREE.Vector3(0, 1, 0).cross(baseCenter).normalize();
    const baseNorth = baseCenter.clone().cross(baseEast).normalize();
    const baseDir = (east, north) =>
      baseCenter.clone().addScaledVector(baseEast, Math.tan(east / DEG)).addScaledVector(baseNorth, Math.tan(north / DEG)).normalize();

    /**
     * An empty object standing on the ground at [east, north], y axis pointing up.
     * `reach` (degrees): also check the ground this far around, and stand on the
     * highest bit, so wide buildings never have terrain poking through the floor.
     */
    function stand([east, north], spinDeg = 0, reach = 0) {
      const dir = baseDir(east, north);
      let ground = groundAt(dir);
      if (reach) {
        const drop = RADIUS * (1 - Math.cos(reach / DEG));
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ground = Math.max(ground, groundAt(baseDir(east + Math.cos(a) * reach, north + Math.sin(a) * reach)) + drop - size * 0.5);
        }
      }
      const object = placeOnSurface(new THREE.Object3D(), dir, ground, spinDeg);
      object.updateMatrix();
      object.userData = { dir, ground };
      return object;
    }
    /** A point floating `height` above the ground at a site (markers hang off these). */
    function anchorOver(site, height) {
      const anchor = new THREE.Object3D();
      anchor.position.copy(site.userData.dir).multiplyScalar(site.userData.ground + height);
      group.add(anchor);
      return anchor;
    }
    /** An invisible box that catches clicks for a hotspot. Sizes in world units. */
    const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
    function hitBox(parent, w, h, d, y = h / 2, x = 0, z = 0) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMaterial);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    /* ---- 6b. outpost -------------------------------------------------- */
    const outpost = makeBatch(9);

    // Habitat + annex + greenhouse.
    const habitatSite = stand(SITE.habitat, 0, 5);
    outpost.add(habitatModel(), habitatSite.matrix);
    group.add(habitatSite);
    const annexSite = stand(SITE.annex, 0, 3);
    outpost.add(annexModel(), annexSite.matrix);
    const greenhouseSite = stand(SITE.greenhouse, 8, 5);
    outpost.add(greenhouseModel(), greenhouseSite.matrix);

    // Launch pad (static) and the rocket (its own meshes, so it can fly).
    const padSite = stand(SITE.pad, -20, 6);
    outpost.add(padModel(), padSite.matrix);
    group.add(padSite);
    const rocket = meshesFor(rocketModel(), 3);
    padSite.add(rocket);
    const flameMaterial = glowMaterial.clone();
    const flame = meshesFor(flameModel(), 1, { ...MATERIALS, glow: flameMaterial });
    flame.position.y = CELL * 1.2;
    flame.visible = false;
    rocket.add(flame);
    const flameGlow = glowSprite(0xff9a3c, 3.2, 0);
    flameGlow.position.y = -CELL * 2;
    rocket.add(flameGlow);
    // The red light on top of the service tower.
    const towerBeacon = glowSprite(0xff3b28, 0.9, 1);
    towerBeacon.position.set(-10 * CELL, 32.5 * CELL, 0);
    padSite.add(towerBeacon);

    // Comms: static pedestal + masts, and a dish that slowly sweeps the sky.
    const commsSite = stand(SITE.comms, 25, 4);
    outpost.add(commsModel(), commsSite.matrix);
    group.add(commsSite);
    const dishPivot = new THREE.Group(); // turns left-right
    dishPivot.position.y = CELL * 11.5;
    const dishHead = meshesFor(dishModel(8.5), 6);
    dishHead.rotation.x = 0.72; // tilt: 0 = straight up, 1.57 = at the horizon
    dishPivot.add(dishHead);
    commsSite.add(dishPivot);
    const feedGlow = glowSprite(0xffb24a, 0.7, 0.8);
    feedGlow.position.y = CELL * 7;
    dishHead.add(feedGlow);
    // Signal pulses: small lights that run out along the dish's line of sight while the Stack panel is open.
    const pulses = [0, 1, 2, 3].map(() => {
      const pulse = glowSprite(0xffd59a, 0.3, 0);
      dishHead.add(pulse);
      return pulse;
    });
    // Two small fixed dishes nearby.
    SITE.smallDishes.forEach(([east, north, face]) => {
      const site = stand([east, north], face);
      const post = newModel();
      box(post, [0, -4, 0], [0, 4, 0], B.steel);
      box(post, [-1, -4, -1], [1, -1, 1], B.concreteDark);
      outpost.add(post, site.matrix);
      const tilt = new THREE.Matrix4().makeTranslation(0, CELL * 5.5, 0).multiply(new THREE.Matrix4().makeRotationX(0.9));
      outpost.add(dishModel(3.6), site.matrix.clone().multiply(tilt), false);
    });

    // Solar field: rows of tilted panels on posts.
    {
      const { at, rows, perRow, gapEast, gapNorth } = SITE.solar;
      const panel = solarPanelModel(), post = solarPostModel();
      const tilt = new THREE.Matrix4().makeTranslation(0, CELL * 4.6, 0).multiply(new THREE.Matrix4().makeRotationX(0.6));
      for (let row = 0; row < rows; row++)
        for (let i = 0; i < perRow; i++) {
          const site = stand([at[0] + (i - (perRow - 1) / 2) * gapEast, at[1] - row * gapNorth], -6);
          outpost.add(post, site.matrix);
          outpost.add(panel, site.matrix.clone().multiply(tilt), false);
        }
    }

    // Path lights and a scatter of boulders.
    const lamp = lampModel();
    SITE.lamps.forEach((at) => outpost.add(lamp, stand(at).matrix));
    const rockRand = mulberry32(12);
    for (let i = 0; i < 34; i++) {
      const a = rockRand() * Math.PI * 2, far = 12 + rockRand() * 24;
      outpost.add(rockModel(rockRand), stand([Math.cos(a) * far, Math.sin(a) * far * 0.8], Math.floor(rockRand() * 4) * 90).matrix, false);
    }

    const outpostMeshes = outpost.build();
    group.add(outpostMeshes);

    // Soft halos so the base feels warm from far away.
    const habitatGlow = glowSprite(0xffa04a, 2.4, 0.2);
    habitatGlow.position.copy(habitatSite.userData.dir).multiplyScalar(habitatSite.userData.ground + 0.5);
    const greenhouseGlow = glowSprite(0x9dff7a, 1.7, 0.16);
    greenhouseGlow.position.copy(greenhouseSite.userData.dir).multiplyScalar(greenhouseSite.userData.ground + 0.35);
    group.add(habitatGlow, greenhouseGlow);

    /* ---- 6c. rover ---------------------------------------------------- */
    // Smooth the route into a closed curve of many small steps.
    const routeDirs = ROVER_ROUTE.map(([east, north]) => baseDir(east, north));
    const curve = new THREE.CatmullRomCurve3(routeDirs, true, "centripetal");
    const STEPS = 560;
    const path = []; // { dir, pos, at (distance along the loop) }
    for (let i = 0; i < STEPS; i++) path.push({ dir: curve.getPoint(i / STEPS).normalize() });
    // Ride height: the highest ground under the rover, then averaged so it glides over the steps.
    const raw = path.map((p) => groundAt(p.dir));
    const high = raw.map((_, i) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((o) => raw[(i + o + STEPS) % STEPS])));
    let loopLength = 0;
    path.forEach((p, i) => {
      let sum = 0;
      for (let o = -6; o <= 6; o++) sum += high[(i + o + STEPS) % STEPS];
      p.pos = p.dir.clone().multiplyScalar(sum / 13 + 0.005);
    });
    path.forEach((p, i) => {
      p.at = loopLength;
      loopLength += p.pos.distanceTo(path[(i + 1) % STEPS].pos);
    });

    const rover = new THREE.Group();
    rover.add(meshesFor(roverModel(), 8));
    const headlight = glowSprite(0xffe2b0, 0.55, 0.9);
    headlight.position.set(0, ROVER_CELL * 4.5, ROVER_CELL * 7.6);
    const lightPool = glowSprite(0xffc27a, 1.3, 0.2); // the patch of lit ground ahead
    lightPool.position.set(0, ROVER_CELL * 1.5, ROVER_CELL * 20);
    rover.add(headlight, lightPool);
    group.add(rover);
    const roverHit = hitBox(rover, 0.75, 0.9, 1.0);

    // Wheel tracks: two rows of small dark marks along the whole loop. Only the
    // stretch behind the rover is shown; the rest has "blown away".
    const TRACK_EVERY = 2; // one pair of marks every this many path steps
    const trackCount = Math.floor(STEPS / TRACK_EVERY);
    const tracks = new THREE.InstancedMesh(unitCube, new THREE.MeshStandardMaterial({ color: "#6a3220", roughness: 1 }), trackCount * 2);
    const trackMatrices = [];
    const basis = new THREE.Matrix4(), side = new THREE.Vector3(), forward = new THREE.Vector3(), up = new THREE.Vector3();
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    /** Fill `basis` with the rover's orientation at path step i. */
    function frameAt(i) {
      const a = path[(i + STEPS) % STEPS], b = path[(i + 1) % STEPS];
      up.copy(a.pos).normalize();
      forward.copy(b.pos).sub(a.pos);
      forward.addScaledVector(up, -forward.dot(up)).normalize();
      side.crossVectors(up, forward);
      basis.makeBasis(side, up, forward);
    }
    for (let n = 0; n < trackCount; n++) {
      frameAt(n * TRACK_EVERY);
      [-1, 1].forEach((sgn, k) => {
        const p = path[n * TRACK_EVERY].pos.clone().addScaledVector(side, sgn * ROVER_CELL * 5);
        const dir = p.clone().normalize();
        const m = basis.clone().scale(new THREE.Vector3(0.07, 0.016, 0.084)).setPosition(dir.multiplyScalar(groundAt(dir) + 0.006));
        trackMatrices[n * 2 + k] = m;
        tracks.setMatrixAt(n * 2 + k, hidden);
      });
    }
    tracks.frustumCulled = false; // marks appear all along the loop, so never skip drawing it
    group.add(tracks);
    const showTrack = (n, on) => {
      n = ((n % trackCount) + trackCount) % trackCount;
      tracks.setMatrixAt(n * 2, on ? trackMatrices[n * 2] : hidden);
      tracks.setMatrixAt(n * 2 + 1, on ? trackMatrices[n * 2 + 1] : hidden);
    };
    const trackKeep = Math.floor(trackCount * TRACK_LENGTH);

    const drive = { at: loopLength * ROVER_START, step: 0, speed: 1, lastMark: -1 };
    function placeRover() {
      // Find which step of the path we're on, then blend to the next one.
      while (path[(drive.step + 1) % STEPS].at <= drive.at && drive.step < STEPS - 1) drive.step++;
      if (drive.at < path[drive.step].at) drive.step = 0;
      const a = path[drive.step], b = path[(drive.step + 1) % STEPS];
      const span = (drive.step === STEPS - 1 ? loopLength : b.at) - a.at;
      const t = clamp((drive.at - a.at) / span, 0, 1);
      frameAt(drive.step);
      rover.quaternion.setFromRotationMatrix(basis);
      rover.position.copy(a.pos).lerp(b.pos, t);
      // Lay a new pair of marks behind us and let the oldest pair blow away.
      const mark = Math.floor(drive.step / TRACK_EVERY) - 4;
      if (mark !== drive.lastMark) {
        showTrack(mark, true);
        showTrack(mark - trackKeep, false);
        drive.lastMark = mark;
        tracks.instanceMatrix.needsUpdate = true;
      }
    }
    placeRover();
    for (let n = 0; n < trackKeep; n++) showTrack(drive.lastMark - n, true); // tracks already laid at load
    tracks.instanceMatrix.needsUpdate = true;

    /* ---- 6d. sky ------------------------------------------------------ */
    // A thin butterscotch glow. intensity = strength, thickness = how far it reaches.
    orbit.add(atmosphere({ radius: RADIUS * 1.02, color: "#f0a070", intensity: 0.8, power: 3.0, thickness: 0.14 }));

    // Phobos and Deimos: two lumpy little rocks. They orbit over the equator,
    // so their paths are tilted with the planet.
    const moonPlane = new THREE.Group();
    moonPlane.rotation.z = THREE.MathUtils.degToRad(this.tilt);
    orbit.add(moonPlane);
    const moonNoise = makeNoise(9);
    const makeMoon = ({ radius, voxels, distance, color, period, start, seed }) => {
      const mesh = voxelSphere({
        radius,
        voxels,
        minHeight: -1.6,
        maxHeight: 1.2,
        heightAt: (d) => moonNoise.fbm(d.x * 1.3 + seed, d.y * 1.3, d.z * 1.3, 2) * 2.6 - (d.x > 0.72 ? 1.1 : 0), // the dent is a big crater
        colorAt: ({ depth, dir }) => (depth > 0.9 || dir.x > 0.78 ? "#4b3f3a" : color),
        jitter: 0.1,
        seed,
      });
      mesh.scale.set(1.25, 0.92, 1); // potato-shaped
      mesh.position.x = distance;
      const pivot = new THREE.Group();
      pivot.add(mesh);
      pivot.rotation.y = start;
      moonPlane.add(pivot);
      return { pivot, mesh, period };
    };
    const moons = [
      makeMoon({ radius: 0.42, voxels: 5, distance: RADIUS * 1.62, color: "#7b6a5e", period: 70, start: 2.3, seed: 2 }), // Phobos: close and fast
      makeMoon({ radius: 0.3, voxels: 4, distance: RADIUS * 2.35, color: "#9a8672", period: 260, start: -0.55, seed: 6 }), // Deimos: far and slow
    ];

    // Dust devils: little spinning columns that wander over the plains.
    // lat/lon = where it lives, roam = how far it wanders (degrees), tall = height in world units.
    const DEVILS = [
      { lat: 6, lon: -4, roam: 5, speed: 0.05, tall: 1.15 },
      { lat: -30, lon: 14, roam: 6, speed: -0.04, tall: 0.95 },
      { lat: 14, lon: 44, roam: 5, speed: 0.06, tall: 1.05 },
      { lat: 36, lon: -52, roam: 4, speed: -0.05, tall: 0.9 },
    ];
    const DEVIL_SLICES = 22;
    const devils = new THREE.InstancedMesh(
      unitCube,
      new THREE.MeshBasicMaterial({ color: "#f6c796", transparent: true, opacity: 0.13, depthWrite: false }),
      DEVILS.length * DEVIL_SLICES,
    );
    devils.frustumCulled = false;
    devils.renderOrder = 3;
    group.add(devils);
    DEVILS.forEach((dv) => {
      dv.center = latLon(dv.lat, dv.lon);
      dv.east = new THREE.Vector3(0, 1, 0).cross(dv.center).normalize();
      dv.north = dv.center.clone().cross(dv.east);
    });
    const devilDir = new THREE.Vector3(), devilPos = new THREE.Vector3(), devilQuat = new THREE.Quaternion(), devilTwist = new THREE.Quaternion();
    const devilScale = new THREE.Vector3(), devilMatrix = new THREE.Matrix4();
    const Y = new THREE.Vector3(0, 1, 0);
    function updateDevils(time) {
      DEVILS.forEach((dv, n) => {
        const a = time * dv.speed + n * 2.1;
        devilDir.copy(dv.center).addScaledVector(dv.east, (Math.cos(a) * dv.roam) / DEG).addScaledVector(dv.north, (Math.sin(a * 1.3) * dv.roam) / DEG).normalize();
        devilQuat.setFromUnitVectors(Y, devilDir);
        const ground = planet.userData.surfaceRadius(devilDir);
        for (let i = 0; i < DEVIL_SLICES; i++) {
          const f = i / (DEVIL_SLICES - 1);
          const wide = 0.05 + Math.pow(f, 1.8) * 0.17 * dv.tall; // a funnel: thin at the ground, wide at the top
          const sway = Math.sin(f * 2.4) * 0.07;
          devilPos.set(Math.sin(time * 1.4 + f * 3 + n) * sway, f * dv.tall, Math.cos(time * 1.1 + f * 2.5) * sway);
          devilPos.applyQuaternion(devilQuat).addScaledVector(devilDir, ground);
          devilTwist.setFromAxisAngle(Y, time * 3.5 + i * 0.55).premultiply(devilQuat);
          devilMatrix.compose(devilPos, devilTwist, devilScale.set(wide, (dv.tall / DEVIL_SLICES) * 1.6, wide));
          devils.setMatrixAt(n * DEVIL_SLICES + i, devilMatrix);
        }
      });
      devils.instanceMatrix.needsUpdate = true;
    }
    updateDevils(0);

    /* ---- 6e. hotspots ------------------------------------------------- */
    // `engine` is flipped by the Builds marker: opening it lights the rocket for a short hop.
    const state = { engine: 0, hop: 0, parked: 0, uplink: 0, uplinkNow: 0, lab: 0, labNow: 0, power: 1 };
    const roverAnchor = new THREE.Object3D();
    roverAnchor.position.y = 1.0;
    rover.add(roverAnchor);

    const hotspots = [
      {
        id: "studiohone",
        // `hint` is an optional second line on the marker. Left out on purpose:
        // markers say what's inside, not what the scenery is called.
        label: "StudioHone",
        anchor: anchorOver(habitatSite, 1.55),
        object: hitBox(habitatSite, 3.2, 1.3, 2.6, 0.5, 0.5, 0.1),
        focusAngle: 52,
        focusHeight: 1.02,
        zoom: 0.27,
        onOpen: () => (state.lab = 1),
        onClose: () => (state.lab = 0),
      },
      {
        id: "fieldwork",
        label: "Field work",
        anchor: roverAnchor,
        object: roverHit,
        focusAngle: 50,
        focusHeight: 1.01,
        zoom: 0.2,
        onOpen: () => (state.parked = 1),
        onClose: () => (state.parked = 0),
      },
      {
        id: "stack",
        label: "Stack",
        anchor: anchorOver(commsSite, 2.35),
        object: hitBox(commsSite, 2.2, 2.4, 2.0, 1.1),
        focusAngle: 54,
        focusHeight: 1.08,
        zoom: 0.27,
        onOpen: () => (state.uplink = 1),
        onClose: () => (state.uplink = 0),
      },
      {
        id: "builds",
        label: "Builds",
        anchor: anchorOver(padSite, 3.35),
        object: hitBox(padSite, 2.2, 3.0, 2.2, 1.5),
        focusAngle: 58,
        focusHeight: 1.17,
        zoom: 0.33,
        onOpen: () => (state.engine = 1),
        onClose: () => (state.engine = 0),
      },
    ];

    /* ---- 6f. update --------------------------------------------------- */
    const calm = ctx.reducedMotion; // reduced motion: lights stay steady, nothing drives or flies
    function update(dt, time, view) {
      // Moons.
      moons.forEach((moon) => {
        if (!calm) moon.pivot.rotation.y += (dt * Math.PI * 2) / moon.period;
        moon.mesh.rotation.y = time * 0.05; // each rock also tumbles slowly
      });
      if (calm) return;

      // Arriving: the outpost's lights stutter on, like a generator catching (see onEnter below).
      // After that the windows just breathe very slightly.
      state.power = Math.min(1, state.power + dt / POWER_ON_SECONDS);
      const p = state.power;
      const lit = p >= 1 ? 1 : (p > 0.18 && p < 0.26) || (p > 0.4 && p < 0.5) || p > 0.64 ? 0.35 + p * 0.65 : 0.04;
      glowMaterial.color.setScalar(GLOW_STRENGTH * lit * (1 + 0.05 * Math.sin(time * 1.7)));
      greenhouseGlow.material.opacity = 0.16 * lit;
      towerBeacon.material.opacity = time % 1.8 < 0.22 ? 1 : 0.06;
      // The habitat's halo swells while its panel (StudioHone) is open.
      state.labNow = THREE.MathUtils.damp(state.labNow, state.lab, 2, dt);
      habitatGlow.material.opacity = lit * (0.2 + 0.03 * Math.sin(time * 0.9) + state.labNow * (0.16 + 0.05 * Math.sin(time * 2.4)));
      habitatGlow.scale.setScalar(2.4 + state.labNow * 0.9);

      // Dish: sweeps the sky; while the Stack panel is open it locks on and its feed pulses.
      state.uplinkNow = THREE.MathUtils.damp(state.uplinkNow, state.uplink, 2.5, dt);
      dishPivot.rotation.y = Math.sin(time * 0.13) * 0.8 * (1 - state.uplinkNow) + 0.35 * state.uplinkNow;
      feedGlow.material.opacity = 0.55 + 0.25 * Math.sin(time * 2) + state.uplinkNow * (0.6 + 0.6 * Math.sin(time * 9));
      feedGlow.scale.setScalar(0.7 + state.uplinkNow * 0.5);
      pulses.forEach((pulse, i) => {
        const along = (time * 0.55 + i / pulses.length) % 1; // 0 at the feed, 1 far out in space
        pulse.position.y = CELL * 9 + along * 5.5;
        pulse.material.opacity = state.uplinkNow * Math.sin(along * Math.PI) * 0.9;
        pulse.scale.setScalar(0.16 + along * 0.22);
      });

      // Rover: drives the loop, parks while its panel is open.
      drive.speed = THREE.MathUtils.damp(drive.speed, state.parked ? 0 : 1, 2.2, dt);
      drive.at = (drive.at + ROVER_SPEED * drive.speed * dt) % loopLength;
      if (drive.speed > 0.01) placeRover();
      rover.position.addScaledVector(up.copy(rover.position).normalize(), Math.sin(time * 9) * 0.004 * drive.speed); // a little suspension bounce
      headlight.material.opacity = 0.85 + 0.1 * Math.sin(time * 13);

      // Rocket: while the Builds panel is open the engine lights and it hovers over the pad.
      state.hop = THREE.MathUtils.damp(state.hop, state.engine, state.engine ? 0.9 : 1.4, dt);
      const lift = ease.inOut(clamp(state.hop, 0, 1));
      const burning = state.hop > 0.015 && (state.engine === 1 || state.hop > 0.03);
      rocket.position.y = lift * 1.25 + (burning ? Math.sin(time * 1.3) * 0.05 * lift : 0);
      rocket.position.x = burning ? Math.sin(time * 31) * 0.004 : 0;
      flame.visible = burning;
      if (burning) {
        const flicker = 0.8 + 0.25 * Math.sin(time * 37) + 0.15 * Math.sin(time * 23.7);
        flame.scale.set(1, (0.55 + lift * 0.75) * flicker, 1);
        flameMaterial.color.setScalar(GLOW_STRENGTH * (1.1 + 0.3 * flicker));
      }
      flameGlow.material.opacity = burning ? 0.55 + 0.2 * Math.sin(time * 29) : 0;

      updateDevils(time);
    }

    return {
      group,
      orbit,
      hotspots,
      update,
      // Each time the camera arrives, the base powers up again.
      onEnter() {
        if (!calm) state.power = 0;
      },
    };
  },

  renderPanel(hotspotId, body, ctx) {
    return renderConsole(hotspotId, body, ctx);
  },
};

/* ==========================================================================
   7. PANELS  —  the mission-control consoles
   One function per marker builds the HTML; css/planets/mars.css styles it.
   All facts come from ctx.profile. Class names start with "mc-" (mission control).
   ========================================================================== */

// The four consoles, in tab order. `unit` and `boot` are outpost flavor text.
const CONSOLES = [
  { id: "studiohone", tab: "StudioHone", unit: "HAB-01 · LAB", boot: "hab-01 link ok · loading featured build" },
  { id: "fieldwork", tab: "Field work", unit: "ROVER-1 · FIELD LOG", boot: "rover-1 parked · reading field logs" },
  { id: "stack", tab: "Stack", unit: "COMMS · MANIFEST", boot: "dish locked · receiving equipment manifest" },
  { id: "builds", tab: "Builds", unit: "PAD-A · LAUNCH BAY", boot: "pad-a engine test · listing builds" },
];

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** "August 2026 – September 2026" -> a number that sorts by the first month mentioned. */
function periodKey(period = "") {
  const match = period.toLowerCase().match(/([a-z]+)\s+(\d{4})/);
  if (match && MONTHS.includes(match[1])) return Number(match[2]) * 12 + MONTHS.indexOf(match[1]);
  const year = period.match(/\d{4}/);
  return year ? Number(year[0]) * 12 : 0;
}

/** Text -> nodes, with every number wrapped so the CSS can light it up like a readout. */
function readout(text) {
  return String(text)
    .split(/(\$?\d[\d,]*(?:\.\d+)?[KMBk]?\+?)/)
    .map((part, i) => (i % 2 ? el("b", { className: "mc-num" }, part) : part));
}
const pad2 = (n) => String(n).padStart(2, "0");

/**
 * The real time on Mars right now (Coordinated Mars Time, the clock at Mars's
 * prime meridian), worked out from the visitor's clock. A Mars day ("sol") is
 * 24 h 39 m 35 s, so this runs a little slower than a clock on Earth.
 */
function marsTime() {
  const julian = Date.now() / 86400000 + 2440587.5 + 69.184 / 86400;
  const sols = (julian - 2405522.0028779) / 1.0274912517; // sols since Dec 29, 1873 (the usual zero point)
  const hours = (sols % 1) * 24;
  const h = Math.floor(hours), m = Math.floor((hours - h) * 60), s = Math.floor(((hours - h) * 60 - m) * 60);
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function renderConsole(id, body, ctx) {
  const { profile } = ctx;
  const info = CONSOLES.find((c) => c.id === id) || CONSOLES[0];
  const stoppers = []; // functions that stop timers when the panel closes
  let order = 0;
  /** Mark a block so it fades in after the ones before it (the "boot" reveal). */
  const reveal = (node) => {
    node.style.setProperty("--i", order++);
    node.classList.add("mc-reveal");
    return node;
  };
  const heading = (code, text, extra) => el("h3", { className: "mc-h" }, el("span", { className: "mc-h-code", attrs: { "aria-hidden": "true" } }, code), el("span", { className: "mc-h-text" }, text), extra && el("span", { className: "mc-h-extra" }, extra));
  const jump = (target, text) => el("button", { type: "button", className: "mc-jump", onclick: () => ctx.openHotspot(target) }, text);

  /* --- the fixed top strip: status lights, unit name, Mars clock, tabs --- */
  const clock = el("span", { className: "mc-clock", title: "Coordinated Mars Time: the real time at Mars's prime meridian, from your clock" }, el("span", { className: "mc-clock-label" }, "Mars time "), el("span", { className: "mc-clock-value" }, marsTime()));
  const clockTimer = setInterval(() => (clock.lastChild.textContent = marsTime()), 1000);
  stoppers.push(() => clearInterval(clockTimer));

  const tabs = el(
    "nav",
    { className: "mc-tabs", attrs: { "aria-label": "Outpost consoles" } },
    CONSOLES.map((c, i) =>
      el("button", { type: "button", className: "mc-tab", attrs: c.id === id ? { "aria-current": "page" } : {}, onclick: () => ctx.openHotspot(c.id) }, el("span", { className: "mc-tab-n", attrs: { "aria-hidden": "true" } }, pad2(i + 1)), c.tab),
    ),
  );
  const top = el(
    "header",
    { className: "mc-top" },
    el("div", { className: "mc-bar" }, el("span", { className: "mc-lights", attrs: { "aria-hidden": "true" } }, el("i"), el("i"), el("i")), el("span", { className: "mc-unit" }, info.unit), clock),
    tabs,
  );

  /* --- the typed "boot" line (decoration, hidden from screen readers) --- */
  const bootText = el("span", {});
  const boot = el("p", { className: "mc-boot", attrs: { "aria-hidden": "true" } }, "> ", bootText, el("i", { className: "mc-caret" }));
  if (ctx.reducedMotion) bootText.textContent = info.boot;
  else {
    let shown = 0;
    const typer = setInterval(() => {
      bootText.textContent = info.boot.slice(0, ++shown);
      if (shown >= info.boot.length) clearInterval(typer);
    }, 22);
    stoppers.push(() => clearInterval(typer));
  }

  const main = el("div", { className: "mc-main" }, boot);
  const add = (...nodes) => nodes.forEach((node) => node && main.append(reveal(node)));

  /* --------------------------------------------------------------------
     StudioHone: the featured build, drawn as a system diagram.
     -------------------------------------------------------------------- */
  if (id === "studiohone") {
    const hone = profile.studiohone;
    const paper = profile.publications.find((p) => p.url === hone.paper);
    add(
      el("p", { className: "mc-eyebrow" }, "Featured build"),
      el("h2", { className: "mc-title" }, hone.name),
      el("p", { className: "mc-lede" }, hone.line),
      el(
        "p",
        { className: "mc-actions" },
        el("a", { className: "mc-btn mc-btn--main", href: hone.url, ...linkAttrs(hone.url) }, hone.url.replace(/^https?:\/\//, ""), el("span", { attrs: { "aria-hidden": "true" } }, " ↗")),
        hone.paper && el("a", { className: "mc-btn", href: hone.paper, target: "_blank", rel: "noopener" }, paper ? paper.linkLabel : "read the paper (pdf)", el("span", { attrs: { "aria-hidden": "true" } }, " ↗")),
      ),
    );

    // The diagram: input -> model -> output, from `facts`. Any other fact becomes a labelled flag beneath.
    const fact = (label) => hone.facts.find((f) => f.label === label);
    const stages = ["input", "model", "output"].map(fact).filter(Boolean);
    const flags = hone.facts.filter((f) => !stages.includes(f));
    add(
      el(
        "section",
        { className: "mc-sec" },
        heading("01", "Signal path"),
        el(
          "ol",
          { className: "mc-flow" },
          stages.map((f) => el("li", { className: `mc-node mc-node--${f.label}` }, el("span", { className: "mc-node-k" }, f.label), el("span", { className: "mc-node-v" }, f.value))),
        ),
        flags.length > 0 && el("dl", { className: "mc-flags" }, flags.map((f) => el("div", { className: "mc-flag" }, el("dt", {}, f.label), el("dd", {}, f.value)))),
        paper && el("p", { className: "mc-note" }, el("span", { className: "mc-note-k" }, "Paper"), el("a", { href: hone.paper, target: "_blank", rel: "noopener" }, paper.title), el("span", { className: "mc-note-meta" }, paper.venue)),
      ),
      el("section", { className: "mc-sec" }, heading("02", "Subsystems", `${pad2(hone.notes.length)} entries`), el("ol", { className: "mc-list" }, hone.notes.map((note, i) => el("li", {}, el("span", { className: "mc-list-n", attrs: { "aria-hidden": "true" } }, pad2(i + 1)), el("p", {}, readout(note)))))),
    );
  }

  /* --------------------------------------------------------------------
     Field work: engineering roles as rover mission logs, newest first.
     -------------------------------------------------------------------- */
  if (id === "fieldwork") {
    const roles = profile.experiences.filter((x) => (x.planets || []).includes("mars")).sort((a, b) => periodKey(b.period) - periodKey(a.period));
    const others = { jupiter: "Jupiter · finance", earth: "Earth", venus: "Venus · research" };
    add(el("p", { className: "mc-eyebrow" }, "Mission logs"), el("h2", { className: "mc-title" }, "Field work"), el("p", { className: "mc-lede" }, `${roles.length} roles, newest first.`));
    const logs = el("ol", { className: "mc-logs" });
    roles.forEach((role, i) => {
      const elsewhere = (role.planets || []).filter((p) => p !== "mars" && others[p]);
      logs.append(
        reveal(
          el(
            "li",
            { className: "mc-log" },
            el(
              "p",
              { className: "mc-log-meta" },
              el("span", { className: "mc-log-id" }, `Log ${pad2(roles.length - i)}`),
              el("span", { className: "mc-log-when" }, role.period),
              role.upcoming && el("span", { className: "mc-log-flag" }, "upcoming"),
            ),
            el("h3", { className: "mc-log-org" }, role.organization),
            el("p", { className: "mc-log-role" }, role.role, el("span", { className: "mc-log-where" }, role.location)),
            el("ul", { className: "mc-lines" }, role.notes.map((note) => el("li", {}, readout(note)))),
            elsewhere.map((p) => el("p", { className: "mc-xref" }, el("button", { type: "button", className: "mc-jump", onclick: () => ctx.travelTo(p) }, `also filed on ${others[p]} →`))),
          ),
        ),
      );
    });
    main.append(logs);
  }

  /* --------------------------------------------------------------------
     Stack: an equipment manifest. Next to each item, the logs and builds
     on this planet whose text names it (found by searching the text, so
     it stays right when data.js changes).
     -------------------------------------------------------------------- */
  if (id === "stack") {
    // Everything on Mars that can mention a tool: [name shown, text to search, console to open].
    const sources = [
      ...profile.experiences.filter((x) => (x.planets || []).includes("mars")).map((x) => [x.organization, x.notes.join(" "), "fieldwork"]),
      [profile.studiohone.name, [profile.studiohone.line, ...profile.studiohone.notes].join(" "), "studiohone"],
      ...profile.projects.filter((p) => p.title !== profile.studiohone.name).map((p) => [p.title, [p.description, ...(p.tags || [])].join(" "), "builds"]),
    ];
    // How to look for each item. Most are matched as a whole word; a few need a looser pattern.
    const special = { "REST APIs": /\bREST\b/, WebSockets: /websocket/i, "CI/CD": /\bCI\b/ };
    const finder = (name) => {
      if (special[name]) return special[name];
      const escaped = name.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      return new RegExp(`(^|[^A-Za-z])${escaped}($|[^A-Za-z])`, name.length <= 2 ? "" : "i"); // short names (R, Go) must match case exactly
    };
    const groups = [
      { key: "languages", code: "L", title: "Languages" },
      { key: "frameworks", code: "F", title: "Frameworks" },
      { key: "infrastructure", code: "I", title: "Infrastructure" },
    ].filter((g) => (profile.stack[g.key] || []).length);
    const total = groups.reduce((n, g) => n + profile.stack[g.key].length, 0);

    add(el("p", { className: "mc-eyebrow" }, "Equipment manifest"), el("h2", { className: "mc-title" }, "Stack"), el("p", { className: "mc-lede" }, `${total} items in the kit. A tag beside an item means that log or build mentions it.`));
    groups.forEach((g) => {
      const items = profile.stack[g.key];
      add(
        el(
          "section",
          { className: "mc-sec" },
          heading(g.code, g.title, `${pad2(items.length)} items`),
          el(
            "ul",
            { className: "mc-manifest" },
            items.map((name, i) => {
              const seen = sources.filter(([, text]) => finder(name).test(text));
              return el(
                "li",
                { className: "mc-item" + (seen.length ? " is-used" : "") },
                el("span", { className: "mc-item-id", attrs: { "aria-hidden": "true" } }, `${g.code}-${pad2(i + 1)}`),
                el("span", { className: "mc-item-name" }, name),
                seen.length > 0 && el("span", { className: "mc-item-refs" }, seen.map(([label, , target]) => jump(target, label))),
              );
            }),
          ),
        ),
      );
    });
  }

  /* --------------------------------------------------------------------
     Builds: projects on the launch pad.
     -------------------------------------------------------------------- */
  if (id === "builds") {
    add(el("p", { className: "mc-eyebrow" }, "On the pad"), el("h2", { className: "mc-title" }, "Builds"), el("p", { className: "mc-lede" }, `${profile.projects.length} projects, each with a link to the real thing.`));
    const list = el("ol", { className: "mc-builds" });
    profile.projects.forEach((project, i) => {
      list.append(
        reveal(
          el(
            "li",
            { className: "mc-build" },
            el("span", { className: "mc-build-id", attrs: { "aria-hidden": "true" } }, `B-${pad2(i + 1)}`),
            el("h3", { className: "mc-build-name" }, project.title),
            el("p", { className: "mc-build-text" }, readout(project.description)),
            el("ul", { className: "mc-tags", attrs: { "aria-label": "Tags" } }, (project.tags || []).map((tag) => el("li", {}, tag))),
            el(
              "p",
              { className: "mc-actions" },
              project.repo && el("a", { className: "mc-btn mc-btn--main", href: project.repo, ...linkAttrs(project.repo) }, project.linkLabel || "open", el("span", { attrs: { "aria-hidden": "true" } }, " ↗")),
              project.title === profile.studiohone.name && jump("studiohone", "open its console →"),
            ),
          ),
        ),
      );
    });
    main.append(list);
  }

  /* --- footer: true facts about Mars, as an environment readout --- */
  main.append(
    reveal(
      el(
        "footer",
        { className: "mc-foot" },
        el("span", { className: "mc-foot-k" }, "Outside"),
        el("span", {}, "−63 °C on average"),
        el("span", {}, "air pressure 6 mbar"),
        el("span", {}, "0.38 g"),
        el("span", {}, "1 sol = 24 h 39 m"),
      ),
    ),
  );

  body.append(el("article", { className: "mc", dataset: { console: id } }, top, main));
  return () => stoppers.forEach((stop) => stop());
}
