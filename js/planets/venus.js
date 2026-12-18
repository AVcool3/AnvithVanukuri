/* ==========================================================================
   js/planets/venus.js  —  VENUS · RESEARCH
   --------------------------------------------------------------------------
   The veiled planet. You only learn what is underneath by measuring carefully,
   so this is where the research lives: an observatory airship riding above the
   sulfur clouds, with its telescope following a pair of stars.

   What is in the scene
     - a dark volcanic surface with glowing lava (mostly hidden)
     - a gold cloud deck with gaps, drifting faster than the surface turns,
       and a thin layer of see-through wisps above it
     - lightning inside the clouds, a thick golden atmosphere
     - THE OBSERVATORY  an airship with a dome on its back   -> hotspot "observatory"
     - THE DOUBLE STAR  two stars orbiting each other        -> hotspot "binary"
     - THE SURVEY BALLOON  a small balloon with instruments  -> hotspot "portfolio"

   Contents (search for the heading to jump):
     1. SETTINGS          -> the numbers to change to adjust the look
     2. SMALL HELPERS     -> math, hollow voxel shapes, the day/night material
     3. SURFACE           -> terrain, volcanoes, lava
     4. CLOUD DECK        -> the cloud pattern (the sideways "Y"), its colors, the wisps
     5. LIGHTNING         -> flashes inside the clouds
     6. OBSERVATORY       -> the airship, its dome and the telescope that tracks the stars
     7. SURVEY BALLOON    -> the second, smaller platform
     8. DOUBLE STAR       -> the two stars, their orbits and the measuring marks
     9. THE PLANET        -> the object the engine reads: build(), update(), hotspots
    10. PANELS            -> what each marker opens (all text comes from js/data.js)
    11. PLATES            -> the SVG drawings used inside the panels

   All words about the owner and his papers come from `profile` in js/data.js.
   The only text written here is interface copy and general astronomy.
   ========================================================================== */
import * as THREE from "three";
import {
  voxelSphere, voxelModel, voxelMaterial, fillBox, placeOnSurface, latLon,
  atmosphere, glowSprite, makeNoise, mulberry32, el, linkAttrs, SUN_DIR,
} from "../kit.js";
import { makeRocket } from "../rocket.js"; // the contact rocket every planet shares

/* ==========================================================================
   1. SETTINGS
   Change numbers here first. Sizes are in world units (the planet is 9.5 across
   its radius); "cubes" means voxels of that layer.
   ========================================================================== */
const LOOK = {
  // --- the two shells ---
  surfaceRadius: 7.7,   // sea level of the rocky surface (it is shrunk automatically if it would touch the clouds)
  surfaceVoxels: 24,    // cubes along that radius: higher = finer terrain, more cubes
  cloudRadius: 8.8,     // middle height of the cloud deck
  cloudVoxels: 32,      // cubes along that radius (the biggest single cost: 32 is about 11,000 cubes)

  // --- the cloud pattern ---
  cloudGap: 0.25,       // cloud density below this is a hole. Raise for more holes (0.15 - 0.3)
  cloudRim: 0.6,        // how strongly the edges of the holes glow from the lava below (0 = off)
  chevron: 1.9,         // how strongly the cloud streaks sweep back toward the poles (0 = plain bands)
  cloudDrift: -0.03,    // how fast the clouds circle the planet, radians/second (negative = westward)
  cloudStart: 0.35,     // where the cloud pattern starts (radians). Change it to move the dark "Y" around
  veilAmount: 0.2,      // the thin wisps above the deck: higher = fewer wisps (0.05 - 0.3)
  veilOpacity: 0.3,     // how see-through those wisps are (0 = invisible, 1 = solid)
  veilDrift: -0.012,    // extra speed of the wisps relative to the deck, radians/second

  // --- light ---
  cloudNight: 0.16,     // brightness of the clouds on the night side (0 = black, 1 = no night)
  cloudSoft: 0.55,      // 0 = hard blocky light on the clouds, 1 = smooth flat light
  lavaGlow: 1.0,        // overall lava brightness
  lightningEvery: 2.6,  // roughly how many seconds pass between lightning flashes

  // --- where things are (latitude, longitude in degrees; lon 0 faces you on arrival) ---
  observatoryAt: [35, 22],
  balloonAt: [-6, -20],
  rocketAt: [2, 50],    // the contact rocket's floating pad
  rocketCube: 0.085,    // size of one rocket cube (the rocket is 21 cubes tall)

  // --- the double star ---
  starPeriod: 28,         // seconds for one full orbit
  starEccentricity: 0.42, // 0 = circles, close to 1 = long thin ellipses
  starOrbit: 2.3,         // size of the orbit (world units)
  // Where the pair sits relative to the planet's center: [right, up, toward you].
  // "Home" is the normal place. "Focus" is where it glides to while the observatory
  // panel is open, so that it stays on screen beside the airship.
  // Wide = landscape screens, Tall = phones held upright.
  starHomeWide: [16.6, 10.2, 4],
  starHomeTall: [6.4, 14.6, 4],
  starFocusWide: [-5.4, 15.2, 2.2],
  starFocusTall: [-2.4, 12.6, 3],
};

const COLORS = {
  // clouds, from thin and dark to thick and bright
  cloud: ["#5e340f", "#9b5d18", "#cf8f2a", "#e9b64c", "#f6d98a", "#fdf0c8"],
  veil: "#ffdf9a", // the see-through wisps above the deck
  // rock, from low basalt plains to the bright mountain tops
  rock: ["#120c0a", "#211611", "#33221a", "#523625", "#7d5c3c"],
  scorched: "#4f1c0c",
  // the airship
  ivory: "#f1e6c9", ivoryShade: "#d9c9a2", brass: "#b98a34", brassDark: "#7d5a1f",
  walnut: "#4b2f1d", walnutDark: "#2e1c12", verdigris: "#63b09a", verdigrisDark: "#3f8573", verdigrisLight: "#8fd2bb",
  oxblood: "#983a25", oxbloodDark: "#6e2618",
};

// True when the page was opened with ?still=1 (the screenshot tool does this).
const STILL = new URLSearchParams(location.search).has("still");

/* ==========================================================================
   2. SMALL HELPERS
   ========================================================================== */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = (v) => Math.exp(-v * v); // 1 at v = 0, fading to 0 by about |v| = 2
const rad = THREE.MathUtils.degToRad;

/** Blend along a list of colors: t = 0 gives the first, t = 1 the last. */
function ramp(colors, t, out) {
  const x = clamp(t, 0, 1) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(x));
  return out.copy(colors[i]).lerp(colors[i + 1], x - i);
}

/** Push every cube inside an ellipsoid. colorAt(x, y, z) picks each cube's color (null = skip). */
function fillEllipsoid(list, [cx, cy, cz], [rx, ry, rz], colorAt) {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
        const n = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
        if (n > 1) continue;
        const color = colorAt(x, y, z);
        if (color != null) list.push([x, y, z, color]);
      }
  return list;
}

/** Drop cubes that are completely buried (all six neighbors present). Saves a lot of cubes. */
function hollow(cubes) {
  const key = (x, y, z) => `${x},${y},${z}`;
  const set = new Set(cubes.map(([x, y, z]) => key(x, y, z)));
  return cubes.filter(([x, y, z]) =>
    !(set.has(key(x + 1, y, z)) && set.has(key(x - 1, y, z)) && set.has(key(x, y + 1, z)) &&
      set.has(key(x, y - 1, z)) && set.has(key(x, y, z + 1)) && set.has(key(x, y, z - 1))));
}

/** A color brighter than white (so it glows through the bloom effect). */
const hdr = (hex, strength) => new THREE.Color(hex).multiplyScalar(strength);

/** A flat, unlit, glowing material for lava, windows and lamps. */
const glowMaterial = () => new THREE.MeshBasicMaterial({ color: 0xffffff });

/** Decorative sprites and lines should never catch clicks meant for the 3D objects. */
const noClick = (object) => { object.raycast = () => {}; return object; };

/**
 * dayNightMaterial(options) -> a voxel material with a smooth planet-wide day/night.
 * Cubes only have six faces, so plain lighting on a cube planet looks patchy. This
 * adds a soft terminator (the line between day and night) based on where each cube
 * sits on the globe, a warm sunset band along it, and a faint ember glow at night.
 *   night      how bright the night side stays (0..1)
 *   ember      color added on the night side (the lava's light on the clouds)
 *   sunset     color multiplied in along the terminator
 *   soft       0 = every cube face lit on its own (hard, blocky light),
 *              1 = lit only by where the cube is on the globe (smooth, flat)
 *   rim        color added to cubes flagged as glowing. A mesh flags cubes by giving its
 *              geometry a per-cube number called "aVnGlow" (0 = no glow, 1 = full glow).
 * The mesh using it must sit at the planet's center.
 */
function dayNightMaterial({ night = 0.2, ember = 0x000000, sunset = 0xffb070, soft = 0.5, rim = 0x000000 } = {}) {
  const material = voxelMaterial();
  const uniforms = {
    uVnSun: { value: SUN_DIR.clone() },
    uVnNight: { value: night },
    uVnEmber: { value: new THREE.Color(ember) },
    uVnSunset: { value: new THREE.Color(sunset) },
    uVnSoft: { value: soft },
    uVnRim: { value: new THREE.Color(rim) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vVnDir; attribute float aVnGlow; varying float vVnGlow;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 vnWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          vnWorld = instanceMatrix * vnWorld;
        #endif
        vnWorld = modelMatrix * vnWorld;
        vVnDir = vnWorld.xyz - modelMatrix[3].xyz; // direction from the planet's center
        vVnGlow = aVnGlow;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vVnDir; uniform vec3 uVnSun; uniform float uVnNight; uniform vec3 uVnEmber; uniform vec3 uVnSunset; uniform float uVnSoft; uniform vec3 uVnRim; varying float vVnGlow;",
      )
      .replace(
        "#include <tonemapping_fragment>",
        `float vnFacing = dot(normalize(vVnDir), uVnSun);          // +1 noon, -1 midnight
        float vnDay = smoothstep(-0.34, 0.42, vnFacing);
        // Smooth light: the cube's own color, shaded only by its place on the globe.
        vec3 vnSmooth = diffuseColor.rgb * (0.34 + 0.62 * smoothstep(-0.25, 0.95, vnFacing));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vnSmooth, uVnSoft);
        float vnDusk = exp(-pow((vnFacing + 0.02) / 0.2, 2.0));    // a band along the terminator
        gl_FragColor.rgb *= mix(uVnNight, 1.0, vnDay);
        gl_FragColor.rgb *= mix(vec3(1.0), uVnSunset, vnDusk * 0.75);
        gl_FragColor.rgb += uVnEmber * (1.0 - vnDay);
        gl_FragColor.rgb += uVnRim * vVnGlow * (0.4 + 0.6 * (1.0 - vnDay)); // lava light on the edges of cloud holes
        #include <tonemapping_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "venus-daynight";
  material.userData.uniforms = uniforms;
  return material;
}

/* ==========================================================================
   3. SURFACE
   Venus under the clouds: dark basalt plains, two highland "continents", and
   shield volcanoes. The named features sit roughly at their real coordinates
   (real east longitude; anything past 180 is written as a negative number).
   Lava is exaggerated on purpose so it can smoulder through the cloud gaps.
   ========================================================================== */
const VOLCANOES = [
  // name            lat    lon   width(deg) height(cubes)
  ["Maat Mons",       0.5, -165.4, 13, 2.3],
  ["Ozza Mons",       4.5, -159.0, 10, 1.7],
  ["Sapas Mons",      8.5, -172.0,  9, 1.4],
  ["Sif Mons",       22.0,   -8.0, 10, 1.6],
  ["Gula Mons",      22.0,    1.0, 11, 1.9],
  ["Theia Mons",     22.7,  -79.0, 12, 1.9],
  ["Rhea Mons",      32.4,  -77.8,  9, 1.5],
  ["Idunn Mons",    -46.0, -145.5, 10, 1.6],
  ["Tepev Mons",     29.5,   45.5,  9, 1.5],
  ["Ushas Mons",    -24.3,  -35.4, 10, 1.6],
  ["Innini Mons",   -34.6,  -31.5,  8, 1.3],
  ["Kunapipi Mons", -33.9,   86.0, 10, 1.5],
].map(([name, lat, lon, width, height], i) => ({ name, dir: latLon(lat, lon), width: rad(width), cos: Math.cos(rad(width)), height, seed: i * 7.3 }));

// The highlands. Aphrodite is long, so it is described as a chain of blobs.
const ISHTAR = latLon(68, 5);
const MAXWELL = latLon(65, 3);
const APHRODITE = [[-6, 62], [-9, 82], [-7, 102], [-12, 122], [-14, 142]].map(([lat, lon]) => latLon(lat, lon));
const LADA = latLon(-62, 20);

function makeSurface(ctx, ceiling) {
  const { fbm, noise3 } = makeNoise(41);
  const voxels = Math.round(LOOK.surfaceVoxels * ctx.detail);
  // `ceiling` is the underside of the clouds. Shrink the surface a touch if its
  // highest peak would otherwise poke through (this matters on phones, where cubes are bigger).
  const radius = Math.min(LOOK.surfaceRadius, ((ceiling - 0.05) * voxels) / (voxels + 1.7 + 0.5));
  const out = { h: 0, heat: 0 };

  /** Height (in cubes) and lava heat (0..1) at a point on the globe. */
  function terrain(d) {
    let h = fbm(d.x * 1.7 + 3, d.y * 1.7, d.z * 1.7, 4) * 1.7; // rolling plains
    const rough = fbm(d.x * 4.2, d.y * 4.2 + 9, d.z * 4.2, 3);

    // Highlands: plateaus with rough tops.
    h += smooth(Math.cos(rad(25)), Math.cos(rad(11)), d.dot(ISHTAR)) * (1.2 + rough * 0.9);
    h += smooth(Math.cos(rad(7)), Math.cos(rad(2)), d.dot(MAXWELL)) * 1.1; // Maxwell Montes, the highest point
    let aphrodite = 0;
    for (const blob of APHRODITE) aphrodite = Math.max(aphrodite, smooth(Math.cos(rad(17)), Math.cos(rad(6)), d.dot(blob)));
    h += aphrodite * (1.0 + rough * 1.1);
    h += smooth(Math.cos(rad(20)), Math.cos(rad(8)), d.dot(LADA)) * (0.7 + rough * 0.6);

    // Shield volcanoes: broad cones with a sunken caldera and lava channels down the sides.
    let heat = 0;
    for (const v of VOLCANOES) {
      const c = d.dot(v.dir);
      if (c < v.cos) continue;
      const a = Math.acos(Math.min(1, c)) / v.width; // 0 at the summit, 1 at the foot
      h += v.height * Math.pow(1 - a, 1.25);
      if (a < 0.17) { h -= 0.9; heat = 1; continue; } // caldera
      const channel = 1 - smooth(0.0, 0.1, Math.abs(noise3(d.x * 9 + v.seed, d.y * 9, d.z * 9)));
      heat = Math.max(heat, channel * (1.15 - a) * 0.95);
    }

    // Rifts (long cracks) and lava pools in the low plains.
    const low = smooth(0.7, -0.3, h);
    const rift = 1 - smooth(0.0, 0.085, Math.abs(fbm(d.x * 2.5 + 11, d.y * 2.5 + 5, d.z * 2.5, 3)));
    heat = Math.max(heat, rift * low);
    // A finer web of cracks everywhere in the plains, like the skin on a cooling lava lake.
    const crack = 1 - smooth(0.0, 0.07, Math.abs(noise3(d.x * 6.3 + 2, d.y * 6.3 + 8, d.z * 6.3)));
    heat = Math.max(heat, crack * (0.55 + 0.45 * low) * 0.85);
    const pool = smooth(0.05, 0.3, fbm(d.x * 3.1 + 20, d.y * 3.1, d.z * 3.1 + 4, 3)) * smooth(0.5, -0.4, h);
    heat = Math.max(heat, pool * 0.9);

    if (heat > 0.35) h -= 0.55; // lava sits a little lower than the rock around it
    out.h = clamp(h, -1.6, 1.7);
    out.heat = heat;
    return out;
  }

  const rockColors = COLORS.rock.map((c) => new THREE.Color(c));
  const scorched = new THREE.Color(COLORS.scorched);
  const lavaColors = [hdr("#b01a04", 1.0), hdr("#ff4a0a", 1.5), hdr("#ff8a1c", 2.3), hdr("#ffd070", 3.0)];
  const tmp = new THREE.Color();
  const shared = { radius, voxels, minHeight: -1.6, maxHeight: 1.7, heightAt: (d) => terrain(d).h };

  // The rock: everything that is not lava.
  const rock = voxelSphere({
    ...shared,
    seed: 5,
    jitter: 0.09,
    material: dayNightMaterial({ night: 0.6, ember: 0x1a0602, soft: 0.3 }),
    colorAt: ({ dir, height }) => {
      const { heat } = terrain(dir);
      if (heat > 0.35) return null;
      ramp(rockColors, (height + 1.4) / 3.0, tmp);
      if (heat > 0.12) tmp.lerp(scorched, smooth(0.12, 0.35, heat)); // rock next to lava is scorched red
      return tmp;
    },
  });

  // The lava: a second set of cubes with a glowing, unlit material.
  const lava = voxelSphere({
    ...shared,
    seed: 6,
    jitter: 0.16,
    material: glowMaterial(),
    colorAt: ({ dir }) => {
      const { heat } = terrain(dir);
      if (heat <= 0.35) return null;
      return ramp(lavaColors, (heat - 0.35) / 0.65, tmp);
    },
  });

  return { rock, lava };
}

/* ==========================================================================
   4. CLOUD DECK
   One number, "density", decides everything about a patch of cloud: below
   LOOK.cloudGap it is a hole; low is thin, dark and low; high is thick, bright
   and tall. The pattern is long streaks that sweep back toward the poles, plus
   one big dark sideways "Y" (Venus really shows one in ultraviolet light).
   ========================================================================== */
function makeClouds(ctx) {
  const { fbm } = makeNoise(23);
  const voxels = Math.round(LOOK.cloudVoxels * ctx.detail);

  function density(d) {
    const lat = Math.asin(clamp(d.y, -1, 1));
    const absLat = Math.abs(lat);
    // Twist the globe: the farther from the equator, the more the pattern lags behind.
    // Streaks that would be plain bands become chevrons.
    const lon = Math.atan2(d.x, d.z) + LOOK.chevron * Math.pow(absLat, 1.15);
    const flat = Math.cos(lat);
    const x = flat * Math.sin(lon), z = flat * Math.cos(lon);

    const streaks = fbm(x * 1.5, d.y * 4.8, z * 1.5, 4, 2, 0.55);       // long, thin, along the wind
    const billows = fbm(d.x * 5.4 + 7, d.y * 5.4, d.z * 5.4 + 2, 3);     // small lumps
    const wobble = fbm(x * 2.2 + 30, d.y * 2.2, z * 2.2, 2) * 0.35;

    // The dark "Y", twice around the planet so one is always in view.
    // u runs along the wind; 0 is the point where the arms meet.
    let u = (lon + wobble) % Math.PI;
    if (u > Math.PI / 2) u -= Math.PI;
    if (u < -Math.PI / 2) u += Math.PI;
    const arms = bump(u / 0.2) * smooth(1.15, 0.7, absLat);                         // the two arms
    const stem = bump((lat + wobble * 0.3) / 0.15) * smooth(-0.12, 0.1, u) * smooth(1.25, 0.75, u); // the tail along the equator
    const yMark = Math.max(arms, stem);

    const polarHood = smooth(1.0, 1.3, absLat) * 0.3;        // bright caps over the poles
    const collar = bump((absLat - 0.92) / 0.07) * 0.16;      // a darker ring around each cap

    return 0.6 + streaks * 0.72 + billows * 0.2 - yMark * 0.5 + polarHood - collar;
  }

  const heightOf = (dens, d) =>
    clamp(-1 + smooth(LOOK.cloudGap, 0.95, dens) * 3.6 + fbm(d.x * 6, d.y * 6 + 3, d.z * 6, 2) * 0.4, -1, 2.5);

  const palette = COLORS.cloud.map((c) => new THREE.Color(c));
  const tmp = new THREE.Color();
  const mesh = voxelSphere({
    radius: LOOK.cloudRadius,
    voxels,
    minHeight: -1,
    maxHeight: 2.5,
    seed: 9,
    jitter: 0.07,
    material: dayNightMaterial({ night: LOOK.cloudNight, ember: 0x1c0802, soft: LOOK.cloudSoft, rim: hdr("#ff5a12", 1.5) }),
    heightAt: (d) => heightOf(density(d), d),
    colorAt: ({ dir, height, depth }) => {
      const dens = density(dir);
      if (dens < LOOK.cloudGap) return null; // a hole: the surface shows through
      // Thick cloud is bright; tall cloud is brighter still; the sides of steps are in shade.
      const t = smooth(LOOK.cloudGap, 1.0, dens) * 0.78 + (height + 1) * 0.07;
      ramp(palette, t, tmp);
      if (depth >= 1) tmp.multiplyScalar(0.86);
      return tmp;
    },
  });

  // Flag the cubes right at the edge of a hole so the material can make them glow,
  // as if lit by the lava underneath. (One number per cube, read by dayNightMaterial.)
  const glow = new Float32Array(mesh.count);
  const matrix = new THREE.Matrix4(), at = new THREE.Vector3();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    at.setFromMatrixPosition(matrix).normalize();
    glow[i] = smooth(LOOK.cloudGap + 0.13, LOOK.cloudGap, density(at));
  }
  mesh.geometry.setAttribute("aVnGlow", new THREE.InstancedBufferAttribute(glow, 1));

  // --- The veil: a sparse layer of see-through wisps riding just above the deck.
  // It drifts a little faster than the deck (see update()), which gives the clouds depth.
  const veilNoise = makeNoise(57).fbm;
  const veilColor = new THREE.Color(COLORS.veil);
  const veilMaterial = dayNightMaterial({ night: LOOK.cloudNight, soft: 0.8 });
  veilMaterial.transparent = true;
  veilMaterial.opacity = LOOK.veilOpacity;
  veilMaterial.depthWrite = false;
  const size = mesh.userData.voxelSize;
  const top = (voxels + 2.5 + 0.5) * size;
  const veil = voxelSphere({
    radius: top + size * 0.2,
    voxels,
    seed: 14,
    jitter: 0.05,
    material: veilMaterial,
    colorAt: ({ dir, top: isTop }) => {
      if (!isTop) return null;
      // Long thin wisps along the wind, thinning out toward the poles.
      const wisp = veilNoise(dir.x * 1.6 + 5, dir.y * 7.5, dir.z * 1.6, 4, 2, 0.55) - Math.abs(dir.y) * 0.12;
      return wisp > LOOK.veilAmount ? veilColor : null;
    },
  });
  noClick(veil);

  return { mesh, veil, size, top, floor: (voxels - 1 - 0.5) * size, topAt: mesh.userData.surfaceRadius };
}

/* ==========================================================================
   5. LIGHTNING
   A few reusable "strikes". Each is a soft flash plus a short jagged bolt made
   of glowing cubes lying on the cloud tops. They live in the cloud group, so
   they drift with the clouds. Turned off for people who prefer reduced motion.
   ========================================================================== */
const _q = new THREE.Quaternion(); // scratch value reused by makeLightning
function makeLightning(clouds, cloudGroup, rand, camera) {
  const BOLT_CUBES = 12;
  const strikes = [];
  const matrix = new THREE.Matrix4();
  const dir = new THREE.Vector3(), step = new THREE.Vector3(), side = new THREE.Vector3(), world = new THREE.Vector3();
  const pick = new THREE.Vector3(), center = new THREE.Vector3(), toCamera = new THREE.Vector3();

  for (let i = 0; i < 3; i++) {
    const flash = noClick(glowSprite(0x8f9dff, 3.4, 0));
    const core = noClick(glowSprite(0xe6eaff, 0.9, 0));
    const bolt = new THREE.InstancedMesh(
      new THREE.BoxGeometry(clouds.size * 0.42, clouds.size * 0.42, clouds.size * 0.42),
      new THREE.MeshBasicMaterial({ color: hdr("#dfe4ff", 3.2) }),
      BOLT_CUBES,
    );
    bolt.visible = false;
    bolt.frustumCulled = false; // its cubes move every strike, so skip the "is it on screen" shortcut
    noClick(bolt);
    cloudGroup.add(flash, core, bolt);
    strikes.push({ flash, core, bolt, age: 9, wait: 1 + rand() * LOOK.lightningEvery * 3 });
  }

  /**
   * Pick a new place and lay out a new jagged bolt there. Of a few random spots it
   * keeps the one in the dimmest light that still faces the viewer, because a
   * flash is lost against bright cloud and wasted on the far side.
   */
  function place(strike) {
    cloudGroup.getWorldQuaternion(_q);
    cloudGroup.getWorldPosition(center);
    toCamera.copy(camera.position).sub(center).normalize();
    let best = 9;
    for (let tries = 0; tries < 10; tries++) {
      const u = rand() * 2 - 1, a = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pick.set(s * Math.cos(a), u * 0.8, s * Math.sin(a)).normalize();
      world.copy(pick).applyQuaternion(_q);
      const score = world.dot(SUN_DIR) + (world.dot(toCamera) < 0.5 ? 5 : 0);
      if (score < best) { best = score; dir.copy(pick); }
    }
    const radius = clouds.topAt(dir) + clouds.size * 0.35;
    strike.flash.position.copy(dir).multiplyScalar(radius + 0.12);
    strike.core.position.copy(strike.flash.position);
    // Walk along the cloud tops in a wobbly line.
    step.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).cross(dir).normalize();
    side.crossVectors(dir, step);
    const p = dir.clone().multiplyScalar(radius);
    for (let n = 0; n < BOLT_CUBES; n++) {
      matrix.makeTranslation(p.x, p.y, p.z);
      strike.bolt.setMatrixAt(n, matrix);
      p.addScaledVector(step, clouds.size * 0.42).addScaledVector(side, (rand() - 0.5) * clouds.size * 0.9);
      p.setLength(radius);
    }
    strike.bolt.instanceMatrix.needsUpdate = true;
  }

  function update(dt, enabled) {
    for (const strike of strikes) {
      strike.age += dt;
      strike.wait -= dt;
      if (strike.wait <= 0 && enabled) {
        strike.wait = LOOK.lightningEvery * 3 * (0.4 + rand() * 1.2);
        strike.age = 0;
        place(strike);
      }
      // A flash is one bright pulse and a weaker echo, gone in about half a second.
      const t = strike.age;
      const power = t > 0.6 ? 0 : Math.exp(-t * 7) * (0.55 + 0.45 * Math.cos(t * 24));
      strike.flash.material.opacity = Math.min(1, power) * 0.6;
      strike.core.material.opacity = Math.min(1, power * 1.4);
      strike.bolt.visible = power > 0.28;
    }
  }
  return { update };
}

/* ==========================================================================
   6. OBSERVATORY
   An airship. Ivory envelope with brass ribs, a walnut gondola with lit
   windows underneath, engine pods with turning propellers, and on its back a
   verdigris dome whose telescope keeps pointing at the double star.

   The model is written in "cubes": x = across, y = up, z = along the ship
   (nose at +z). `unit` is the size of one cube.
   ========================================================================== */
function makeObservatory() {
  const unit = 0.18; // size of one cube. Bigger = a bigger airship.
  const C = COLORS;

  const body = [];   // ordinary lit cubes
  const lights = []; // glowing cubes (windows, lamps)

  // --- Envelope (the balloon). Ribs every 4 cubes, a verdigris nose, an oxblood tail.
  const envelope = fillEllipsoid([], [0, 10, 0], [5.6, 4.6, 13.4], (x, y, z) => {
    if (z >= 11) return C.verdigris;
    if (z <= -11) return C.oxblood;
    if (Math.abs(z) % 4 === 0) return y < 9 ? C.brassDark : C.brass;
    if (x === 0 && y > 12) return C.brass; // a spine along the top
    return y < 8 ? C.ivoryShade : C.ivory;
  });
  hollow(envelope).forEach((cube) => {
    const [x, y, z] = cube;
    // Portholes: a row of lit windows along each side.
    if (y === 9 && Math.abs(z) % 4 === 2 && Math.abs(z) < 10 && Math.abs(x) >= 4) lights.push([x, y, z, hdr("#ffc46b", 2.4)]);
    else body.push(cube);
  });

  // --- Tail fins.
  for (let z = -15; z <= -10; z++) {
    const reach = 3 + (z + 15) * 0.9; // fins get taller toward the front
    for (let k = 4; k <= 4 + reach; k++) {
      const trim = k >= 3 + reach || z === -15 ? C.brass : C.oxblood;
      body.push([0, 10 + k, z, trim], [0, 10 - k, z, z === -15 ? C.brass : C.oxbloodDark]);
      body.push([k + 1, 10, z, trim], [-k - 1, 10, z, trim]);
    }
  }

  // --- Gondola under the belly, with windows.
  fillBox(body, [-2, 2, -6], [2, 5, 7], C.walnut);
  fillBox(body, [-2, 5, -6], [2, 5, 7], C.brassDark);   // roof trim
  fillBox(body, [-1, 1, -5], [1, 1, 6], C.walnutDark);  // keel
  fillBox(body, [-1, 2, 8], [1, 4, 8], C.walnut);       // rounded bow
  const hull = body.splice(0); // take everything so far, then put it back minus the window cubes
  hull.forEach((cube) => {
    const [x, y, z] = cube;
    const sideWindow = Math.abs(x) === 2 && y === 3 && z >= -5 && z <= 6 && Math.abs(z) % 2 === 0; // every other cube
    const bowWindow = z === 8 && y === 3;
    if (sideWindow || bowWindow) lights.push([x, y, z, hdr("#ffd28a", 2.8)]);
    else body.push(cube);
  });

  // --- Engine pods on short struts.
  [-1, 1].forEach((sideSign) => {
    fillBox(body, [sideSign * 6, 7, -3], [sideSign * 6, 7, -2], C.brassDark);       // strut
    fillBox(body, [sideSign * 7, 6, -5], [sideSign * 8, 7, -1], C.walnut);          // pod
    fillBox(body, [sideSign * 7, 6, 0], [sideSign * 8, 7, 0], C.brass);             // pod nose
  });

  // --- Nose boom with instruments, and a lamp at its tip.
  fillBox(body, [0, 10, 14], [0, 10, 19], C.brassDark);
  body.push([0, 11, 17, C.brass], [1, 10, 16, C.brass], [-1, 10, 16, C.brass]);
  lights.push([0, 10, 20, hdr("#ff8a3a", 3.2)]);

  // --- The observing deck on the airship's back.
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      const r = Math.hypot(x, z);
      if (r > 5.3) continue;
      body.push([x, 15, z, r > 4.3 ? C.brass : C.walnut]);
      if (r <= 4.6 && r > 3.6) body.push([x, 16, z, C.verdigrisDark]); // the wall the dome turns on
    }
  fillBox(body, [-1, 13, -1], [1, 14, 1], C.walnutDark); // the pedestal joining deck to envelope

  // --- A sounding line: a lamp lowered into the clouds to see what is down there.
  for (let y = 0; y >= -5; y -= 2) body.push([0, y, -2, C.brassDark]);
  lights.push([0, -7, -2, hdr("#ffb347", 3.0)]);

  const ship = new THREE.Group();
  ship.add(voxelModel(body, { size: unit, seed: 3, jitter: 0.05 }));
  ship.add(voxelModel(lights, { size: unit, seed: 4, jitter: 0.1, material: glowMaterial() }));

  // --- Propellers (two crossed blades each), turned in update().
  const propellers = [-1, 1].map((sideSign) => {
    const blades = [];
    for (let k = -2; k <= 2; k++) blades.push([k, -0.5, 0, C.brass], [0, k - 0.5, 0, C.brass]);
    const propeller = voxelModel(blades, { size: unit * 0.8, seed: 8 });
    propeller.position.set(sideSign * 7.5 * unit, 7 * unit, -6 * unit);
    ship.add(propeller);
    return propeller;
  });

  // --- The dome: a hollow half-sphere with a slit. It turns left/right (dome.rotation.y).
  const dome = new THREE.Group();
  dome.position.set(0, 17 * unit, 0);
  const domeCubes = hollow(fillEllipsoid([], [0, 0, 0], [4.4, 4.4, 4.4], (x, y, z) => (y < 0 ? null : C.verdigris)))
    .filter(([x, y, z]) => !(Math.abs(x) <= 1 && z >= -1)) // the slit, from the horizon to just past the top
    .map(([x, y, z]) => [x, y, z, Math.abs(x) === 2 && z >= -1 ? C.brass : y === 0 ? C.verdigrisDark : y >= 3 ? C.verdigrisLight : C.verdigris]);
  dome.add(voxelModel(domeCubes, { size: unit, seed: 12, jitter: 0.06 }));

  // --- The telescope: tilts up/down inside the dome (scope.rotation.x). It points along +z.
  const scope = new THREE.Group();
  scope.position.set(0, 1.2 * unit, 0);
  const tube = [];
  for (let z = -3; z <= 7; z++) {
    const ring = z === -3 || z === 2 || z === 7;
    fillBox(tube, [-1, -1, z], [0, 0, z], ring ? C.brass : C.ivory);
  }
  fillBox(tube, [-1, -2, -2], [0, -2, -1], C.brassDark); // counterweight
  const tubeMesh = voxelModel(tube, { size: unit, seed: 2 });
  tubeMesh.position.x = unit * 0.5; // center the 2-cube-wide tube on the slit
  scope.add(tubeMesh);
  const lens = noClick(glowSprite(0xbfe6ff, 0.5, 0.9)); // a glint on the front lens
  lens.position.set(0, 0, 7.7 * unit);
  scope.add(lens);
  const tip = new THREE.Object3D(); // the far end of the tube (the sight line starts here)
  tip.position.set(0, 0, 8 * unit);
  scope.add(tip);
  dome.add(scope);
  ship.add(dome);

  // --- Soft light around the lamps (pulsed in update()).
  const noseLamp = noClick(glowSprite(0xff8a3a, 1.5, 0.8));
  noseLamp.position.set(0, 10.5 * unit, 20 * unit);
  const soundingLamp = noClick(glowSprite(0xffa23a, 2.2, 0.7));
  soundingLamp.position.set(0, -6.5 * unit, -2 * unit);
  const cabinGlow = noClick(glowSprite(0xffc070, 2.4, 0.28));
  cabinGlow.position.set(0, 3.5 * unit, 1 * unit);
  ship.add(noseLamp, soundingLamp, cabinGlow);

  // The marker floats just above the dome.
  const anchor = new THREE.Object3D();
  anchor.position.set(0, 24.5 * unit, 0);
  ship.add(anchor);

  // `station` is what gets placed on the planet; `ship` bobs inside it.
  const station = new THREE.Group();
  station.add(ship);

  const local = new THREE.Vector3();
  const state = { yaw: 0.6, pitch: 0.6, sees: 0 };

  /**
   * Called every frame: bob gently, turn the propellers, and aim the telescope
   * at `target` (a world position). Sets state.sees to 1 when the target is above
   * the airship's horizon and 0 when the planet is in the way.
   */
  function update(dt, time, target, moving) {
    if (moving) {
      ship.position.y = Math.sin(time * 0.55) * 0.07;
      ship.rotation.z = Math.sin(time * 0.37) * 0.035;
      ship.rotation.x = Math.sin(time * 0.29 + 1) * 0.025;
      propellers.forEach((p, i) => { p.rotation.z = time * (i ? 7 : -7); });
      noseLamp.material.opacity = 0.45 + 0.4 * Math.max(0, Math.sin(time * 2.1));
      soundingLamp.material.opacity = 0.55 + 0.15 * Math.sin(time * 1.3);
    }
    // Where is the target, seen from the dome?
    dome.parent.worldToLocal(local.copy(target)).sub(dome.position);
    const flat = Math.hypot(local.x, local.z);
    const height = Math.atan2(local.y, flat);
    const visible = height > rad(4);
    const wantYaw = Math.atan2(local.x, local.z);
    const wantPitch = visible ? clamp(height, rad(6), rad(84)) : rad(38); // parked when it can't see
    const k = moving ? 1 - Math.exp(-dt * 2.4) : 1;
    // Turn the short way round.
    let turn = wantYaw - state.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    state.yaw += turn * k;
    state.pitch += (wantPitch - state.pitch) * k;
    state.sees += ((visible ? 1 : 0) - state.sees) * k;
    dome.rotation.y = state.yaw;
    scope.rotation.x = -state.pitch;
  }

  return { station, ship, anchor, tip, update, state, height: 21 * unit };
}

/* ==========================================================================
   7. SURVEY BALLOON
   The second platform: a striped balloon carrying a small instrument cabin,
   with a spinning wind gauge on a side boom. It holds the portfolio paper.
   ========================================================================== */
function makeBalloon() {
  const unit = 0.15; // size of one cube. Bigger = a bigger balloon.
  const C = COLORS;
  const body = [];
  const lights = [];

  // The balloon: eight vertical gores in ivory and oxblood, a brass band round the middle.
  hollow(fillEllipsoid([], [0, 15, 0], [5.3, 5.7, 5.3], (x, y, z) => {
    if (y === 15) return C.brass;
    const gore = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8 + 0.5) % 2;
    return gore ? (y < 13 ? C.oxbloodDark : C.oxblood) : (y < 13 ? C.ivoryShade : C.ivory);
  })).forEach((cube) => body.push(cube));
  fillBox(body, [-1, 21, -1], [1, 21, 1], C.brass); // the cap
  // The neck, narrowing down to a brass ring.
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.6 && Math.hypot(x, z) > 1.2) body.push([x, 9, z, C.ivoryShade]);
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) body.push([x, 8, z, C.brass]);

  // Four lines from the ring down to the corners of the cabin.
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => body.push([x, 7, z, C.brassDark], [x * 2, 6, z * 2, C.brassDark]));

  // The cabin: walnut with a brass roof and two lit windows on every side.
  fillBox(body, [-2, 2, -2], [2, 4, 2], C.walnut);
  fillBox(body, [-2, 5, -2], [2, 5, 2], C.brassDark);
  fillBox(body, [-1, 1, -1], [1, 1, 1], C.walnutDark);
  const cabin = body.splice(0);
  cabin.forEach((cube) => {
    const [x, y, z] = cube;
    const onWall = (Math.abs(x) === 2 && Math.abs(z) === 1) || (Math.abs(z) === 2 && Math.abs(x) === 1);
    if (y === 3 && onWall) lights.push([x, y, z, hdr("#ffd28a", 2.8)]);
    else body.push(cube);
  });

  // A boom out to one side for the wind gauge, a small dish on the other.
  fillBox(body, [3, 4, 0], [6, 4, 0], C.brassDark);
  body.push([-3, 3, 0, C.brassDark], [-4, 3, 0, C.verdigris], [-4, 4, 0, C.verdigris], [-4, 2, 0, C.verdigris], [-4, 3, 1, C.verdigris], [-4, 3, -1, C.verdigris]);
  // A lamp lowered on a line, like the airship's.
  for (let y = 0; y >= -4; y -= 2) body.push([0, y, 0, C.brassDark]);
  lights.push([0, -6, 0, hdr("#ffb347", 2.8)]);

  const craft = new THREE.Group();
  craft.add(voxelModel(body, { size: unit, seed: 21, jitter: 0.05 }));
  craft.add(voxelModel(lights, { size: unit, seed: 22, material: glowMaterial() }));

  // The wind gauge: four little cups on a cross, spinning.
  const cups = [];
  for (let k = -2; k <= 2; k++) cups.push([k, 0, 0, k === 0 ? C.brassDark : Math.abs(k) === 2 ? C.verdigris : C.brass], [0, 0, k, Math.abs(k) === 2 ? C.verdigris : C.brass]);
  const gauge = voxelModel(cups, { size: unit * 0.8, seed: 23 });
  gauge.position.set(6 * unit, 5.2 * unit, 0);
  craft.add(gauge);

  const lamp = noClick(glowSprite(0xffa23a, 1.8, 0.6));
  lamp.position.set(0, -5.5 * unit, 0);
  const cabinGlow = noClick(glowSprite(0xffc070, 1.6, 0.3));
  cabinGlow.position.set(0, 3.5 * unit, 0);
  craft.add(lamp, cabinGlow);

  // The marker floats just above the balloon.
  const anchor = new THREE.Object3D();
  anchor.position.set(0, 24.5 * unit, 0);
  craft.add(anchor);

  // `station` is what gets placed on the planet; `craft` bobs and turns inside it.
  const station = new THREE.Group();
  station.add(craft);

  function update(time) {
    craft.position.y = Math.sin(time * 0.6 + 2) * 0.06;
    craft.rotation.z = Math.sin(time * 0.41) * 0.05;
    craft.rotation.y = 0.5 + Math.sin(time * 0.13) * 0.4;
    gauge.rotation.y = time * 3.1;
    lamp.material.opacity = 0.45 + 0.2 * Math.sin(time * 1.7);
  }
  update(0);

  return { station, craft, anchor, update, height: 22 * unit };
}

/* ==========================================================================
   8. DOUBLE STAR
   Two stars on real (Kepler) orbits around the point they balance on: they
   speed up when close and slow down when far apart. Around them, drawn like
   the notes on a star chart: each orbit as a faint line that glows just behind
   its star, a measuring circle with north at the top, the line between the
   stars (their separation) and the arc from north round to it (their position
   angle). Those two numbers are what an observer of a double star writes down.
   ========================================================================== */
function makeDoubleStar(ctx) {
  const A = LOOK.starOrbit, E = LOOK.starEccentricity;
  const B_SEMI = A * Math.sqrt(1 - E * E);
  // The heavier star makes the smaller loop. These two shares add up to 1.
  const SHARE_PRIMARY = 0.38, SHARE_COMPANION = 0.62;
  const GOLD = new THREE.Color("#ffd58a"), BLUE = new THREE.Color("#8fc4ff");

  const group = new THREE.Group();       // moved around as a whole (home / focus position)
  const plane = new THREE.Group();       // the tilted plane the orbits lie in
  plane.rotation.set(rad(-58), rad(22), rad(28)); // tilt of the orbit as seen from the camera
  group.add(plane);

  /** One star: a glowing cube, a soft halo, and two thin "spikes" like a telescope image. */
  function makeStar(color, size, halo) {
    const star = new THREE.Group();
    const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(3.4) }));
    const glow = noClick(glowSprite(color, halo, 0.7));
    const spikeH = noClick(glowSprite(color, 1, 0.55));
    const spikeV = noClick(glowSprite(color, 1, 0.55));
    spikeH.scale.set(halo * 1.9, halo * 0.07, 1);
    spikeV.scale.set(halo * 0.07, halo * 1.9, 1);
    star.add(noClick(cube), glow, spikeH, spikeV);
    star.userData = { cube, glow, halo };
    return star;
  }
  const primary = makeStar(GOLD, 0.46, 3.4);
  const companion = makeStar(BLUE, 0.3, 2.3);
  plane.add(primary, companion);

  /** Position on the relative orbit for a given angle E (the "eccentric anomaly"). */
  const onOrbit = (ecc, out) => out.set(A * (Math.cos(ecc) - E), B_SEMI * Math.sin(ecc), 0);

  /** The faint orbit line for one star. Colors are rewritten every frame to make the trail. */
  const TRACE_POINTS = 180;
  function makeTrace(share, color) {
    const positions = new Float32Array((TRACE_POINTS + 1) * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i <= TRACE_POINTS; i++) {
      onOrbit((i / TRACE_POINTS) * Math.PI * 2, p).multiplyScalar(share);
      positions.set([p.x, p.y, p.z], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array((TRACE_POINTS + 1) * 3), 3));
    const line = noClick(new THREE.Line(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    line.userData.color = color;
    plane.add(line);
    return line;
  }
  const tracePrimary = makeTrace(-SHARE_PRIMARY, GOLD);
  const traceCompanion = makeTrace(SHARE_COMPANION, BLUE);

  function paintTrace(line, ecc, strength) {
    const colors = line.geometry.attributes.color;
    const { r, g, b } = line.userData.color;
    const here = ((ecc % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    for (let i = 0; i <= TRACE_POINTS; i++) {
      let behind = here - i / TRACE_POINTS;
      if (behind < 0) behind += 1;
      const v = (0.2 + 1.5 * Math.exp(-behind * 7)) * strength; // faint everywhere, bright just behind the star
      colors.setXYZ(i, r * v, g * v, b * v);
    }
    colors.needsUpdate = true;
  }

  // --- The measuring marks. They always face the camera, like marks on an eyepiece.
  const marks = new THREE.Group();
  group.add(marks);
  const inkMaterial = (opacity) => new THREE.LineBasicMaterial({ color: 0xf3cf7a, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

  // The circle with a tick every 10 degrees (longer every 30, longest at north).
  const RING = 3.55;
  const ring = [];
  for (let i = 0; i < 120; i++) {
    const a0 = (i / 120) * Math.PI * 2, a1 = ((i + 1) / 120) * Math.PI * 2;
    ring.push(Math.sin(a0) * RING, Math.cos(a0) * RING, 0, Math.sin(a1) * RING, Math.cos(a1) * RING, 0);
  }
  for (let deg = 0; deg < 360; deg += 10) {
    const a = rad(deg), len = deg === 0 ? 0.62 : deg % 30 === 0 ? 0.3 : 0.14;
    ring.push(Math.sin(a) * RING, Math.cos(a) * RING, 0, Math.sin(a) * (RING + len), Math.cos(a) * (RING + len), 0);
  }
  const ringGeometry = new THREE.BufferGeometry();
  ringGeometry.setAttribute("position", new THREE.Float32BufferAttribute(ring, 3));
  const ringLine = noClick(new THREE.LineSegments(ringGeometry, inkMaterial(0.3)));
  marks.add(ringLine);

  // The live measurement: north line, separation line, position-angle arc. Rewritten every frame.
  const ARC_POINTS = 48;
  const measureGeometry = new THREE.BufferGeometry();
  measureGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array((2 + 2 + ARC_POINTS * 2) * 3), 3));
  const measureLine = noClick(new THREE.LineSegments(measureGeometry, inkMaterial(0.55)));
  measureLine.frustumCulled = false;
  marks.add(measureLine);

  // An invisible ball around the pair so it is easy to click.
  const hit = new THREE.Mesh(new THREE.SphereGeometry(RING + 0.4, 12, 8), new THREE.MeshBasicMaterial());
  hit.visible = false;
  group.add(hit);

  // The marker sits at the lower right of the circle, out of the stars' way.
  const anchor = new THREE.Object3D();
  anchor.position.set(RING * 0.74, -RING * 0.74, 0);
  marks.add(anchor);

  const rel = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const goal = new THREE.Vector3();
  let emphasis = 0;

  /** Solve Kepler's equation: where on its orbit a star is at a given moment. */
  function eccentricAnomaly(mean) {
    let ecc = mean;
    for (let i = 0; i < 6; i++) ecc -= (ecc - E * Math.sin(ecc) - mean) / (1 - E * Math.cos(ecc));
    return ecc;
  }

  function update(dt, time, state, camera) {
    // 1. Glide between the home position and the position used while the observatory is open.
    // On tall (phone) screens the pair is a little smaller and its marker moves to the
    // left of the circle, where there is room for the label.
    const tall = camera.aspect < 0.9;
    group.scale.setScalar(tall ? 0.86 : 1);
    if (tall) anchor.position.set(-RING, -RING * 0.1, 0);
    else anchor.position.set(RING * 0.74, -RING * 0.74, 0);
    const preset = state.hotspot === "observatory"
      ? (tall ? LOOK.starFocusTall : LOOK.starFocusWide)
      : (tall ? LOOK.starHomeTall : LOOK.starHomeWide);
    goal.fromArray(preset);
    if (update.first) { group.position.copy(goal); update.first = false; }
    else group.position.lerp(goal, ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 2.0));

    // 2. Move the stars.
    const mean = ctx.reducedMotion || STILL ? 2.2 : (time / LOOK.starPeriod) * Math.PI * 2 + 2.2;
    const ecc = eccentricAnomaly(mean);
    onOrbit(ecc, rel);
    primary.position.copy(rel).multiplyScalar(-SHARE_PRIMARY);
    companion.position.copy(rel).multiplyScalar(SHARE_COMPANION);
    primary.userData.cube.rotation.set(time * 0.5, time * 0.37, 0);
    companion.userData.cube.rotation.set(time * 0.7, 0, time * 0.45);
    const twinkle = 1 + 0.06 * Math.sin(time * 3.1);
    primary.userData.glow.scale.setScalar(primary.userData.halo * twinkle);
    companion.userData.glow.scale.setScalar(companion.userData.halo * (2 - twinkle));

    // 3. Trails and marks get brighter while the double star's own panel is open.
    emphasis += ((state.hotspot === "binary" ? 1 : 0) - emphasis) * (1 - Math.exp(-dt * 3));
    paintTrace(tracePrimary, ecc, 0.5 + emphasis * 0.35);
    paintTrace(traceCompanion, ecc, 0.5 + emphasis * 0.35);
    ringLine.material.opacity = 0.2 + emphasis * 0.25;
    measureLine.material.opacity = 0.45 + emphasis * 0.4;

    // 4. Face the marks to the camera and redraw the measurement in their flat space.
    marks.quaternion.copy(camera.quaternion);
    inverse.copy(marks.quaternion).invert();
    pa.copy(primary.position).applyQuaternion(plane.quaternion).applyQuaternion(inverse);
    pb.copy(companion.position).applyQuaternion(plane.quaternion).applyQuaternion(inverse);
    const positions = measureGeometry.attributes.position;
    let n = 0;
    const put = (x, y) => positions.setXYZ(n++, x, y, pa.z);
    const dx = pb.x - pa.x, dy = pb.y - pa.y;
    const separation = Math.hypot(dx, dy);
    let angle = Math.atan2(-dx, dy); // from north (up) round through east (left)
    if (angle < 0) angle += Math.PI * 2;
    const arcRadius = Math.min(0.95, separation * 0.55);
    put(pa.x, pa.y + 0.28); put(pa.x, pa.y + 1.5);                       // the line to north
    const gap = 0.3 / Math.max(separation, 0.01);                        // leave the stars themselves clear
    put(pa.x + dx * gap, pa.y + dy * gap); put(pb.x - dx * gap * 0.7, pb.y - dy * gap * 0.7); // separation
    for (let i = 0; i < ARC_POINTS; i++) {                               // the angle arc
      const a0 = (i / ARC_POINTS) * angle, a1 = ((i + 1) / ARC_POINTS) * angle;
      put(pa.x - Math.sin(a0) * arcRadius, pa.y + Math.cos(a0) * arcRadius);
      put(pa.x - Math.sin(a1) * arcRadius, pa.y + Math.cos(a1) * arcRadius);
    }
    positions.needsUpdate = true;
  }
  update.first = true;

  return { group, anchor, hit, update };
}

/* ==========================================================================
   9. THE PLANET
   ========================================================================== */
export default {
  id: "venus",
  name: "Venus",
  role: "research",
  title: "Venus",
  kicker: "research",
  tagline: "Research in orbital estimation, Bayesian methods, and portfolio optimization.",
  fonts: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,300;1,400;1,500&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Courier+Prime:wght@400;700&display=swap",
  radius: 9.5,
  tilt: 3,              // Venus barely leans (and spins backward, hence the negative autoRotate)
  autoRotate: -0.012,
  homeShift: 0.13,
  theme: { accent: "#e8c05a", sky: "#ffe9b8" },

  build(ctx) {
    const rand = mulberry32(77);
    const group = new THREE.Group(); // turns when you drag
    const orbit = new THREE.Group(); // does not turn: glow, double star, sight line

    // --- The two shells.
    const clouds = makeClouds(ctx);
    const cloudGroup = new THREE.Group(); // spins on its own inside the planet group
    cloudGroup.rotation.y = LOOK.cloudStart;
    cloudGroup.add(clouds.mesh, clouds.veil);
    group.add(cloudGroup);

    const surface = makeSurface(ctx, clouds.floor);
    group.add(surface.rock, surface.lava);

    const lightning = makeLightning(clouds, cloudGroup, rand, ctx.camera);

    // --- Glow: a dense amber layer hugging the clouds and a wider, paler one outside it.
    orbit.add(atmosphere({ radius: clouds.top, color: "#f0a93c", intensity: 1.15, power: 2.1, thickness: 0.3 }));
    orbit.add(atmosphere({ radius: clouds.top, color: "#ffe6a6", intensity: 0.4, power: 4.5, thickness: 0.13 }));

    // --- The observatory airship.
    const observatory = makeObservatory();
    const observatoryDir = latLon(...LOOK.observatoryAt);
    placeOnSurface(observatory.station, observatoryDir, clouds.top + 0.32, 74); // last number: which way the nose points
    group.add(observatory.station);

    // --- The survey balloon.
    const balloon = makeBalloon();
    const balloonDir = latLon(...LOOK.balloonAt);
    placeOnSurface(balloon.station, balloonDir, clouds.top + 0.7, 20);
    group.add(balloon.station);

    // --- The contact rocket (js/rocket.js) on a floating pad: a brass keel hangs under it, with a lamp.
    const rocket = makeRocket({ cube: LOOK.rocketCube, reducedMotion: ctx.reducedMotion, colors: { pad: COLORS.walnut, padMark: COLORS.brass } });
    {
      const keel = [];
      for (let y = -3; y >= -8; y--) {
        const radius = 6.2 + (y + 2) * 1.05; // narrows toward the bottom
        for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z) <= radius) keel.push([x, y, z, y % 2 ? COLORS.brassDark : COLORS.brass]);
      }
      rocket.group.add(voxelModel(keel, { size: LOOK.rocketCube, seed: 31, jitter: 0.05 }));
      const lamp = noClick(glowSprite(0xffa23a, 1.3, 0.55));
      lamp.position.y = -LOOK.rocketCube * 9.5;
      rocket.group.add(lamp);
    }
    placeOnSurface(rocket.group, latLon(...LOOK.rocketAt), clouds.top + 0.95);
    group.add(rocket.group);

    // --- The double star and the dotted sight line from the telescope to it.
    const stars = makeDoubleStar(ctx);
    orbit.add(stars.group);

    const sightGeometry = new THREE.BufferGeometry();
    sightGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    sightGeometry.setAttribute("lineDistance", new THREE.BufferAttribute(new Float32Array(2), 1));
    const sight = noClick(new THREE.Line(sightGeometry, new THREE.LineDashedMaterial({
      color: 0xf3cf7a, dashSize: 0.16, gapSize: 0.3, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    })));
    sight.frustumCulled = false;
    orbit.add(sight);

    const rimColor = clouds.mesh.material.userData.uniforms.uVnRim.value; // glow on the edges of cloud holes
    const rimBase = rimColor.clone();
    const starWorld = new THREE.Vector3(), tipWorld = new THREE.Vector3(), center = new THREE.Vector3();
    const moving = !ctx.reducedMotion;

    const hotspots = [
      {
        id: "observatory",
        // `hint` is an optional second line on the marker. Left out on purpose:
        // markers say what's inside, not what the scenery is called.
        label: "Double stars",
        anchor: observatory.anchor,
        object: observatory.ship,
        focusAngle: 55,
        focusHeight: (clouds.top + observatory.height * 0.55) / this.radius,
        zoom: 0.46,
      },
      {
        id: "binary",
        label: "A visual double",
        anchor: stars.anchor,
        object: stars.hit,
        kind: "orbit",
        zoom: 0.72,
      },
      {
        id: "portfolio",
        label: "Portfolio theory",
        anchor: balloon.anchor,
        object: balloon.craft,
        focusAngle: 52,
        focusHeight: (clouds.top + balloon.height * 0.5) / this.radius,
        zoom: 0.5,
      },
      {
        // The contact rocket: opening the page launches it, closing the page lands it.
        id: "hello",
        label: "Contact",
        anchor: rocket.anchor,
        object: rocket.hit,
        focusAngle: 52,
        focusHeight: (clouds.top + 0.95 + rocket.height * 0.5) / this.radius,
        zoom: 0.5,
        onOpen: () => rocket.launch(),
        onClose: () => rocket.land(),
      },
    ];

    function update(dt, time, state) {
      // Clouds circle the planet on their own.
      if (moving && !STILL) {
        cloudGroup.rotation.y = LOOK.cloudStart + time * LOOK.cloudDrift;
        clouds.veil.rotation.y = time * LOOK.veilDrift;
      }
      // Lava breathes slowly.
      const breath = moving ? 0.86 + 0.14 * Math.sin(time * 0.9) : 1;
      surface.lava.material.color.setScalar(LOOK.lavaGlow * breath);
      rimColor.copy(rimBase).multiplyScalar(LOOK.cloudRim * breath);
      lightning.update(dt, moving && state.active);

      stars.update(dt, time, state, ctx.camera);
      stars.group.getWorldPosition(starWorld);
      observatory.update(dt, time, starWorld, moving);
      if (moving) balloon.update(time);
      rocket.update(dt, time);

      // The sight line: from the end of the telescope to the pair, only while it can see them.
      orbit.getWorldPosition(center);
      observatory.tip.getWorldPosition(tipWorld).sub(center);
      starWorld.sub(center);
      const reach = tipWorld.distanceTo(starWorld);
      const trim = Math.max(0, 1 - 3.9 / reach); // stop at the measuring circle
      const positions = sightGeometry.attributes.position;
      positions.setXYZ(0, tipWorld.x, tipWorld.y, tipWorld.z);
      positions.setXYZ(1, tipWorld.x + (starWorld.x - tipWorld.x) * trim, tipWorld.y + (starWorld.y - tipWorld.y) * trim, tipWorld.z + (starWorld.z - tipWorld.z) * trim);
      positions.needsUpdate = true;
      sightGeometry.attributes.lineDistance.setX(1, reach * trim);
      sightGeometry.attributes.lineDistance.needsUpdate = true;
      const looking = state.hotspot === "observatory" || state.hotspot === "binary";
      sight.material.opacity = observatory.state.sees * (looking ? 0.6 : 0.3);
    }

    return { group, orbit, hotspots, update };
  },

  renderPanel(hotspotId, body, ctx) {
    if (hotspotId === "observatory") return panelObservatory(body, ctx);
    if (hotspotId === "binary") return panelBinary(body, ctx);
    if (hotspotId === "portfolio") return panelPortfolio(body, ctx);
    if (hotspotId === "hello") return panelContact(body, ctx);
    return null;
  },
};

/* ==========================================================================
   10. PANELS
   Each panel is a page of an old observatory logbook. All class names start
   with "vn-" and are styled in css/planets/venus.css.

   The papers come from profile.publications in js/data.js:
     glyph "stars"    -> the observatory panel
     glyph "frontier" -> the survey balloon panel
   ========================================================================== */
const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
const DESIGNATION = /WDS \d{5}[+-]\d{4}/g; // catalog names like "WDS 21555+1053"

/** A paper's title, with any catalog designations set in the typewriter face. */
function titleNodes(title) {
  const nodes = [];
  let last = 0;
  for (const match of title.matchAll(DESIGNATION)) {
    if (match.index > last) nodes.push(title.slice(last, match.index));
    nodes.push(el("span", { className: "vn-desig" }, match[0]));
    last = match.index + match[0].length;
  }
  nodes.push(title.slice(last));
  return nodes;
}

/** The link to a paper. PDFs are files on this site; they open in a new tab. */
function readLink(publication) {
  const external = /^https?:/.test(publication.url);
  return el(
    "a",
    { className: "vn-read", href: publication.url, ...(external ? linkAttrs(publication.url) : { target: "_blank", rel: "noopener" }) },
    el("span", {}, publication.linkLabel || "read (pdf)"),
    el("span", { className: "vn-read-arrow", attrs: { "aria-hidden": "true" } }, "↗"),
    el("span", { className: "vn-sr" }, " (opens in a new tab)"),
  );
}

/** One paper as a catalog entry. `number` is its place in the catalog (0 = No. I). */
function catalogEntry(publication, number) {
  return el(
    "article",
    { className: "vn-card" },
    el("p", { className: "vn-card-no", attrs: { "aria-hidden": "true" } }, el("small", {}, "No."), ROMAN[number] || String(number + 1)),
    el(
      "div",
      { className: "vn-card-main" },
      el("p", { className: "vn-card-meta" }, el("span", {}, publication.venue), el("span", { className: "vn-card-date" }, publication.period)),
      el("h4", { className: "vn-card-title" }, titleNodes(publication.title)),
      publication.authors && el("p", { className: "vn-card-authors" }, publication.authors),
      el("p", { className: "vn-card-text" }, publication.description),
      publication.tags?.length && el("ul", { className: "vn-tags", attrs: { "aria-label": "Topics" } }, publication.tags.map((tag) => el("li", {}, tag))),
      readLink(publication),
    ),
  );
}

/** The top of every page: running head, big title, one line, and an ornamental rule. */
function pageHead(runningLeft, runningRight, title, lead) {
  return el(
    "header",
    { className: "vn-head" },
    el("p", { className: "vn-running" }, el("span", {}, runningLeft), el("span", {}, runningRight)),
    el("h2", { className: "vn-title" }, title),
    lead && el("p", { className: "vn-lead" }, lead),
    ornament(),
  );
}

const ornament = () => el("div", { className: "vn-ornament", attrs: { "aria-hidden": "true" } }, el("span", {}, "✦"));

/** A dark engraved plate with a caption underneath. `svg` is one of the drawings in section 11. */
function plate(svg, number, caption) {
  return el(
    "figure",
    { className: "vn-plate" },
    el("div", { className: "vn-plate-art", html: svg }),
    el("figcaption", {}, el("span", { className: "vn-plate-no" }, `Plate ${number}.`), " ", caption),
  );
}

/** A button that jumps to another marker or another planet. */
const jump = (label, note, onClick) =>
  el("button", { type: "button", className: "vn-jump", onclick: onClick }, el("span", { className: "vn-jump-label" }, label), note && el("span", { className: "vn-jump-note" }, note), el("span", { className: "vn-jump-arrow", attrs: { "aria-hidden": "true" } }, "→"));

const astronomyPapers = (profile) => profile.publications.filter((p) => p.glyph === "stars");
const portfolioPapers = (profile) => profile.publications.filter((p) => p.glyph === "frontier");

/* --- Contact: every way to reach me, from profile.socials in js/data.js. Opened by the rocket. --- */
function panelContact(body, ctx) {
  const { profile } = ctx;
  body.append(
    el(
      "article",
      { className: "vn-page" },
      pageHead("Venus", profile.name, "Contact"),
      el(
        "nav",
        { className: "vn-jumps vn-contacts", attrs: { "aria-label": "Contact links" } },
        profile.socials.map((social) =>
          el(
            "a",
            { className: "vn-jump", href: social.url, ...linkAttrs(social.url) },
            el("span", { className: "vn-jump-label" }, social.label),
            el("span", { className: "vn-jump-note" }, social.handle),
            el("span", { className: "vn-jump-arrow", attrs: { "aria-hidden": "true" } }, "↗"),
          ),
        ),
      ),
    ),
  );
  return null;
}

/* --- Panel 1: the observatory (the two astronomy papers) ---------------------- */
function panelObservatory(body, ctx) {
  const { profile } = ctx;
  const papers = astronomyPapers(profile);

  body.append(
    el(
      "article",
      { className: "vn-page" },
      pageHead("Venus", "Research", "Double Stars", "Two papers: one measures pairs of stars, the other estimates the orbits they trace."),

      // What the work was (data: profile.research.astronomy in js/data.js).
      profile.research?.astronomy && el("section", { className: "vn-section" }, el("h3", { className: "vn-label" }, "Background"), el("p", { className: "vn-dropcap" }, profile.research.astronomy)),

      plate(PLATE_CHART, "I", "A visual double star and the orbit its companion appears to trace. A schematic, not drawn from data."),

      el(
        "section",
        { className: "vn-section" },
        el("h3", { className: "vn-label" }, "Publications"),
        papers.map((paper, i) => catalogEntry(paper, i)),
      ),

      plate(PLATE_TELESCOPE, "II", "A reflecting telescope in section. Speckle interferometry takes many very short exposures, which keep detail that one long exposure loses to atmospheric blur. A schematic."),

      el(
        "nav",
        { className: "vn-jumps", attrs: { "aria-label": "More on Venus" } },
        jump("The double star", "what is being measured", () => ctx.openHotspot("binary")),
        jump("Portfolio theory", "the project", () => ctx.openHotspot("portfolio")),
      ),
    ),
  );
  return null;
}

/* --- Panel 2: the double star (plain-words explainer) ------------------------- */
function panelBinary(body, ctx) {
  const { profile } = ctx;
  const papers = astronomyPapers(profile);
  // Use a real designation from the paper titles as the worked example.
  const designation = papers.map((p) => p.title.match(DESIGNATION)).find(Boolean)?.[0] || null;
  const speckle = papers.find((p) => DESIGNATION.test(p.title));
  DESIGNATION.lastIndex = 0;

  const figure = el("figure", { className: "vn-plate vn-plate--eyepiece" },
    el("div", { className: "vn-plate-art", html: PLATE_EYEPIECE }),
    el("figcaption", {}, el("span", { className: "vn-plate-no" }, "Plate III."), " The view in the eyepiece, north up and east to the left. The small marks are illustrative points, not measured observations."),
  );

  body.append(
    el(
      "article",
      { className: "vn-page" },
      pageHead("Venus", "Explainer", "A Visual Double", "Two stars so close together in the sky that it takes a telescope to split them."),

      el(
        "section",
        { className: "vn-section" },
        el("p", { className: "vn-dropcap" }, "Some pairs only look close: two unrelated stars that happen to line up from here. Others are true binaries, bound by gravity and orbiting their common center of mass. Telling the two apart, and finding the orbit of a true pair, starts with measuring where one star sits relative to the other."),
      ),

      figure,

      el(
        "section",
        { className: "vn-section" },
        el("h3", { className: "vn-label" }, "Observational measurements"),
        el(
          "dl",
          { className: "vn-defs" },
          el("dt", {}, el("span", { className: "vn-symbol" }, "θ"), "position angle"),
          el("dd", {}, "The direction from the brighter star to its companion, in degrees, counted from north round through east."),
          el("dt", {}, el("span", { className: "vn-symbol" }, "ρ"), "separation"),
          el("dd", {}, "How far apart the two appear, in arcseconds. One arcsecond is 1/3600 of a degree."),
          el("dt", {}, el("span", { className: "vn-symbol" }, "t"), "the date"),
          el("dd", {}, "Because the pair keeps moving. Many of these orbits take decades or centuries to close."),
        ),
      ),

      el(
        "section",
        { className: "vn-section" },
        el("h3", { className: "vn-label" }, "Fitting an orbit"),
        el("p", {}, "Over the years a pair collects a scatter of these measurements, made by different observers with different instruments. What they trace is the apparent orbit: the true orbit projected onto the plane of the sky, which is a different ellipse from the physical one."),
        el("p", {}, "Fitting an orbit means estimating seven parameters: the period (P), the time of periastron passage (T), the eccentricity (e), the semi-major axis (a), the inclination (i), the longitude of the ascending node (Ω), and the argument of periastron (ω)."),
        el("p", {}, "A Bayesian fit returns a posterior distribution over those seven parameters instead of a single best orbit, so every estimate comes with its uncertainty."),
      ),

      designation && el(
        "section",
        { className: "vn-section" },
        el("h3", { className: "vn-label" }, "Reading a designation"),
        designationCard(designation),
        el("p", { className: "vn-small" }, "A Washington Double Star number is an address: it says where in the sky to point.", speckle ? ` This one is from the title of the ${speckle.period} speckle interferometry paper.` : ""),
      ),

      el(
        "nav",
        { className: "vn-jumps", attrs: { "aria-label": "More on Venus" } },
        jump("Double stars", "the two papers", () => ctx.openHotspot("observatory")),
      ),
    ),
  );

  // Animate the eyepiece drawing. Returns a function that stops it when the panel closes.
  return animateEyepiece(figure, ctx.reducedMotion);
}

/** "WDS 21555+1053" taken apart: catalog, right ascension, declination. */
function designationCard(designation) {
  const [, ra, sign, dec] = designation.match(/WDS (\d{5})([+-])(\d{4})/);
  const part = (code, meaning, value) => el("div", { className: "vn-slip-part" }, el("span", { className: "vn-slip-code" }, code), el("span", { className: "vn-slip-meaning" }, meaning), value && el("span", { className: "vn-slip-value" }, value));
  return el(
    "div",
    { className: "vn-slip", attrs: { role: "group", "aria-label": `How to read ${designation}` } },
    part("WDS", "Washington Double Star catalog"),
    part(ra, "right ascension", `${ra.slice(0, 2)}h ${ra.slice(2, 4)}.${ra.slice(4)}m`),
    part(`${sign}${dec}`, "declination", `${sign === "-" ? "−" : "+"}${dec.slice(0, 2)}° ${dec.slice(2)}′`),
  );
}

/* --- Panel 3: the survey balloon (the portfolio paper) ------------------------ */
function panelPortfolio(body, ctx) {
  const { profile } = ctx;
  const papers = portfolioPapers(profile);
  const offset = astronomyPapers(profile).length; // the catalog numbering carries on from the observatory

  body.append(
    el(
      "article",
      { className: "vn-page" },
      pageHead("Venus", "Research", "Portfolio Theory", "A class research project for MATH 285-3 at Northwestern, written with Tae Kim."),

      el(
        "section",
        { className: "vn-section" },
        el("h3", { className: "vn-label" }, "Research project"),
        papers.map((paper, i) => catalogEntry(paper, offset + i)),
      ),

      plate(PLATE_FRONTIER, "IV", "The efficient frontier: for each amount of risk, the best expected return a mix of assets can offer. A schematic, not drawn from data."),

      el(
        "section",
        { className: "vn-section vn-onward" },
        el(
          "nav",
          { className: "vn-jumps", attrs: { "aria-label": "Elsewhere" } },
          jump("Related finance work", "on Jupiter", () => ctx.travelTo("jupiter")),
          jump("Double stars", "the two papers", () => ctx.openHotspot("observatory")),
        ),
      ),
    ),
  );
  return null;
}

/* ==========================================================================
   11. PLATES
   The drawings inside the panels, written as SVG. They are illustrations of
   ideas: nothing in them is plotted from data, and they carry no numbers.
   Colors come from CSS (see ".vn-plate" in css/planets/venus.css):
     .ink = main line   .faint = light line   .fill = solid gold   .label = text
   ========================================================================== */

/** A handful of small background stars for a plate, always the same ones. */
function fieldStars(count, width, height, seed, avoid) {
  const rand = mulberry32(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = 14 + rand() * (width - 28), y = 14 + rand() * (height - 28), r = 0.5 + rand() * rand() * 1.5;
    if (avoid && avoid(x, y)) continue;
    out += `<circle class="fill" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" opacity="${(0.35 + rand() * 0.5).toFixed(2)}"/>`;
  }
  return out;
}

/** An eight-pointed star glyph, as engravers drew bright stars. */
function starGlyph(x, y, r, cls = "fill") {
  let d = "";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.36 : i % 4 === 0 ? r : r * 0.62;
    d += `${i ? "L" : "M"}${(x + Math.cos(a) * rr).toFixed(2)} ${(y + Math.sin(a) * rr).toFixed(2)}`;
  }
  return `<path class="${cls}" d="${d}Z"/>`;
}

/** The double frame every plate shares. */
const plateFrame = (w, h) => `<rect class="frame" x="5" y="5" width="${w - 10}" height="${h - 10}"/><rect class="frame thin" x="10" y="10" width="${w - 20}" height="${h - 20}"/>`;

/* Plate I: a star chart with the apparent orbit of a double star. */
const PLATE_CHART = (() => {
  const W = 520, H = 340, cx = 250, cy = 172;
  // Chart grid: circles of declination and lines of right ascension, as on a polar chart.
  let grid = "";
  [60, 105, 150].forEach((r) => { grid += `<circle class="faint dashed" cx="${cx}" cy="${cy}" r="${r}"/>`; });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    grid += `<line class="faint" x1="${(cx + Math.cos(a) * 60).toFixed(1)}" y1="${(cy + Math.sin(a) * 60).toFixed(1)}" x2="${(cx + Math.cos(a) * 150).toFixed(1)}" y2="${(cy + Math.sin(a) * 150).toFixed(1)}"/>`;
  }
  // Degree ticks round the outside.
  let ticks = "";
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, len = i % 6 === 0 ? 8 : 4;
    ticks += `<line class="ink thin" x1="${(cx + Math.cos(a) * 150).toFixed(1)}" y1="${(cy + Math.sin(a) * 150).toFixed(1)}" x2="${(cx + Math.cos(a) * (150 + len)).toFixed(1)}" y2="${(cy + Math.sin(a) * (150 + len)).toFixed(1)}"/>`;
  }
  const stars = fieldStars(46, W, H, 5, (x, y) => Math.hypot(x - cx, y - cy) < 100 || x > 395);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic star chart: a bright star with a smaller companion on a tilted elliptical orbit around it.">
    ${plateFrame(W, H)}
    <g>${grid}${ticks}</g>
    <circle class="ink" cx="${cx}" cy="${cy}" r="150"/>
    ${stars}
    <g transform="translate(${cx} ${cy}) rotate(-24)">
      <ellipse class="ink" cx="14" cy="0" rx="82" ry="44"/>
      <line class="faint dashed" x1="-68" y1="0" x2="96" y2="0"/>
    </g>
    ${starGlyph(cx, cy, 13)}
    <circle class="fill" cx="${cx + 71}" cy="${cy - 62}" r="4.6"/>
    <circle class="ink thin" cx="${cx + 71}" cy="${cy - 62}" r="8"/>
    <line class="ink thin" x1="${cx + 7}" y1="${cy - 6}" x2="${cx + 65}" y2="${cy - 57}"/>
    <g class="label">
      <line class="ink thin" x1="424" y1="74" x2="424" y2="46"/><path class="fill" d="M424 38l4 10h-8z"/>
      <text x="424" y="32" text-anchor="middle">N</text>
      <line class="ink thin" x1="424" y1="74" x2="398" y2="74"/><text x="390" y="78" text-anchor="end">E</text>
      <text x="${cx - 16}" y="${cy + 30}" text-anchor="end" class="italic">primary</text>
      <text x="${cx + 86}" y="${cy - 66}" class="italic">companion</text>
      <text x="${cx - 6}" y="${cy + 74}" text-anchor="middle" class="italic">apparent orbit</text>
      <text x="424" y="300" text-anchor="middle" class="caps">schematic</text>
    </g>
  </svg>`;
})();

/* Plate II: a reflecting telescope in section + three little views that explain speckle imaging. */
const PLATE_TELESCOPE = (() => {
  const W = 520, H = 360;
  // Light rays: in from the left, off the big mirror, off the small mirror, out the back.
  const rays = [-34, -20, 20, 34].map((off) => {
    const y = 104 + off;
    return `<polyline class="ray" points="26,${y} 372,${y} 150,${104 + off * 0.16} 402,104"/>`;
  }).join("");
  // Three round views. Dots are placed by a fixed recipe so the picture never changes.
  const rand = mulberry32(19);
  const view = (x, label, content) => `<g transform="translate(${x} 272)"><circle class="ink" r="42"/><circle class="faint" r="46"/>${content}<text class="label italic" y="66" text-anchor="middle">${label}</text></g>`;
  let speckles = "";
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 24, s = 1 + rand() * 1.6;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    // Every speckle is a tiny copy of the pair: two dots, the same distance and direction apart.
    speckles += `<circle class="fill" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" opacity="0.85"/><circle class="fill" cx="${(x + 7).toFixed(1)}" cy="${(y - 5).toFixed(1)}" r="${(s * 0.6).toFixed(1)}" opacity="0.7"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic: starlight enters a telescope tube, reflects off a large mirror at the back and a small mirror at the front, and reaches a camera. Below, three views: a long exposure is a blur, a short exposure is a pattern of speckles, and many short exposures combined show two separate stars.">
    <defs><radialGradient id="vn-blur"><stop offset="0" stop-color="currentColor" stop-opacity="0.75"/><stop offset="0.55" stop-color="currentColor" stop-opacity="0.28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
    ${plateFrame(W, H)}
    ${rays}
    <path class="ink" d="M96 58H388V150H96"/>
    <path class="ink" d="M96 58v-6M96 150v6"/>
    <path class="ink heavy" d="M372 62q14 42 0 34"/><path class="ink heavy" d="M372 112q14 -8 0 34"/>
    <path class="hatch" d="M378 62h8v84h-8"/>
    <path class="ink heavy" d="M150 96q-7 8 0 16"/>
    <path class="ink thin" d="M150 104h-10M140 58v92"/>
    <rect class="ink" x="402" y="92" width="34" height="24"/><rect class="fill" x="402" y="99" width="5" height="10"/>
    <g class="label">
      <text x="30" y="52" class="italic">starlight</text>
      <text x="150" y="42" text-anchor="middle" class="italic">small mirror</text><line class="ink thin" x1="150" y1="47" x2="150" y2="58"/>
      <text x="356" y="42" text-anchor="middle" class="italic">main mirror</text><line class="ink thin" x1="372" y1="47" x2="372" y2="58"/>
      <text x="470" y="108" text-anchor="middle" class="italic">camera</text>
    </g>
    <line class="faint dashed" x1="40" y1="196" x2="480" y2="196"/>
    ${view(110, "one long exposure", `<circle r="34" fill="url(#vn-blur)" class="blur"/>`)}
    ${view(260, "one short exposure", speckles)}
    ${view(410, "many, combined", `${starGlyph(-9, 6, 9)}<circle class="fill" cx="12" cy="-9" r="3.6"/>`)}
    <path class="ink thin" d="M164 272h34m-6 -4l6 4l-6 4M314 272h34m-6 -4l6 4l-6 4"/>
  </svg>`;
})();

/* Plate III: the eyepiece view. The moving parts are filled in by animateEyepiece() below. */
const EYEPIECE = { W: 520, H: 380, cx: 260, cy: 196, rx: 104, ry: 58, tilt: -28, focus: 46 };
const PLATE_EYEPIECE = (() => {
  const { W, H, cx, cy, rx, ry, tilt, focus } = EYEPIECE;
  let ticks = "";
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, len = i % 6 === 0 ? 9 : 4;
    ticks += `<line class="ink thin" x1="${(cx + Math.sin(a) * 160).toFixed(1)}" y1="${(cy - Math.cos(a) * 160).toFixed(1)}" x2="${(cx + Math.sin(a) * (160 + len)).toFixed(1)}" y2="${(cy - Math.cos(a) * (160 + len)).toFixed(1)}"/>`;
  }
  const stars = fieldStars(30, W, H, 31, (x, y) => Math.hypot(x - cx, y - cy) > 150 || Math.hypot(x - cx, y - cy) < 40);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic eyepiece view: the brighter star at the center, its companion moving round an ellipse. A line joins the two stars and an arc sweeps from north to that line.">
    ${plateFrame(W, H)}
    <circle class="ink" cx="${cx}" cy="${cy}" r="160"/>${ticks}
    <line class="faint" x1="${cx - 160}" y1="${cy}" x2="${cx + 160}" y2="${cy}"/>
    <line class="faint" x1="${cx}" y1="${cy - 160}" x2="${cx}" y2="${cy + 160}"/>
    ${stars}
    <g transform="translate(${cx} ${cy}) rotate(${tilt})"><ellipse class="faint dashed" cx="${focus}" cy="0" rx="${rx}" ry="${ry}"/></g>
    <g class="vn-eye-marks"></g>
    <path class="ink vn-eye-arc" d=""/>
    <line class="ink vn-eye-sep" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy}"/>
    ${starGlyph(cx, cy, 12)}
    <g class="vn-eye-companion"><circle class="fill" r="5"/><circle class="ink thin" r="9"/></g>
    <g class="label">
      <text x="${cx}" y="22" text-anchor="middle">N</text>
      <text x="${cx - 178}" y="${cy + 5}" text-anchor="end">E</text>
      <text class="vn-eye-theta symbol" x="0" y="0" text-anchor="middle">θ</text>
      <text class="vn-eye-rho symbol" x="0" y="0" text-anchor="middle">ρ</text>
    </g>
  </svg>`;
})();

/**
 * Moves the companion round its ellipse and redraws the separation line (ρ) and
 * the position-angle arc (θ). With reduced motion it draws one still frame.
 * Returns a cleanup function for the engine to call when the panel closes.
 */
function animateEyepiece(figure, reducedMotion) {
  const { cx, cy, rx, ry, tilt, focus } = EYEPIECE;
  const svg = figure.querySelector("svg");
  if (!svg) return null;
  const companion = svg.querySelector(".vn-eye-companion");
  const sep = svg.querySelector(".vn-eye-sep");
  const arc = svg.querySelector(".vn-eye-arc");
  const theta = svg.querySelector(".vn-eye-theta");
  const rho = svg.querySelector(".vn-eye-rho");
  const marks = svg.querySelector(".vn-eye-marks");
  const e = focus / rx; // how off-center the bright star is inside the ellipse
  const cosT = Math.cos(rad(tilt)), sinT = Math.sin(rad(tilt));
  const PERIOD = 26000; // milliseconds for one lap
  const MARK_EVERY = PERIOD / 22;
  let raf = 0, start = null, lastMark = -1;

  function at(mean) {
    let ecc = mean;
    for (let i = 0; i < 6; i++) ecc -= (ecc - e * Math.sin(ecc) - mean) / (1 - e * Math.cos(ecc));
    // Point on the ellipse (bright star at one focus), then turned by the ellipse's tilt.
    const x = focus + rx * Math.cos(ecc + Math.PI), y = ry * Math.sin(ecc + Math.PI);
    return { x: cx + x * cosT - y * sinT, y: cy + x * sinT + y * cosT };
  }

  function draw(mean) {
    const p = at(mean);
    companion.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    const dx = p.x - cx, dy = p.y - cy, dist = Math.hypot(dx, dy);
    sep.setAttribute("x1", (cx + (dx / dist) * 15).toFixed(1));
    sep.setAttribute("y1", (cy + (dy / dist) * 15).toFixed(1));
    sep.setAttribute("x2", (p.x - (dx / dist) * 11).toFixed(1));
    sep.setAttribute("y2", (p.y - (dy / dist) * 11).toFixed(1));
    // Position angle: from north (up) round through east (left), i.e. counterclockwise on screen.
    let angle = Math.atan2(-dx, -dy);
    if (angle < 0) angle += Math.PI * 2;
    const r = 30;
    const ex = cx - Math.sin(angle) * r, ey = cy - Math.cos(angle) * r;
    arc.setAttribute("d", `M${cx} ${cy - r}A${r} ${r} 0 ${angle > Math.PI ? 1 : 0} 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`);
    const mid = angle / 2;
    theta.setAttribute("x", (cx - Math.sin(mid) * (r + 14)).toFixed(1));
    theta.setAttribute("y", (cy - Math.cos(mid) * (r + 14) + 5).toFixed(1));
    rho.setAttribute("x", (cx + dx * 0.62 - (dy / dist) * 13).toFixed(1));
    rho.setAttribute("y", (cy + dy * 0.62 + (dx / dist) * 13 + 5).toFixed(1));
    return p;
  }

  function addMark(p) {
    const mark = document.createElementNS("http://www.w3.org/2000/svg", "path");
    mark.setAttribute("class", "ink thin vn-eye-mark");
    mark.setAttribute("d", `M${(p.x - 3).toFixed(1)} ${p.y.toFixed(1)}h6M${p.x.toFixed(1)} ${(p.y - 3).toFixed(1)}v6`);
    marks.append(mark);
    while (marks.childNodes.length > 22) marks.firstChild.remove();
  }

  if (reducedMotion) {
    // One still frame, with the marks already laid along the orbit.
    for (let i = 0; i < 22; i++) addMark(at((i / 22) * Math.PI * 2));
    draw(1.9);
    return null;
  }

  function tick(now) {
    if (start === null) start = now - PERIOD * 0.3;
    const elapsed = now - start;
    const p = draw((elapsed / PERIOD) * Math.PI * 2);
    const slot = Math.floor(elapsed / MARK_EVERY);
    if (slot !== lastMark) { lastMark = slot; addMark(p); }
    raf = requestAnimationFrame(tick);
  }
  // Start with a few marks already down so the picture is never empty.
  for (let i = 0; i < 6; i++) addMark(at(((0.3 * 22 - 6 + i) / 22) * Math.PI * 2));
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/* Plate IV: the efficient frontier, drawn without numbers. */
const PLATE_FRONTIER = (() => {
  const W = 520, H = 330;
  const x0 = 78, y0 = 268; // where the two axes meet
  // The frontier is a sideways parabola ("the bullet"): x = a + k (y - b)^2.
  const a = 168, b = 176, k = 0.02;
  const edgeAt = (y) => a + k * (y - b) ** 2;
  let upper = "", lower = "";
  for (let y = 62; y <= b; y += 3) upper += `${upper ? "L" : "M"}${edgeAt(y).toFixed(1)} ${y}`;
  for (let y = b; y <= 244; y += 3) lower += `${lower ? "L" : "M"}${edgeAt(y).toFixed(1)} ${y}`;
  // The point where a straight line from the upright axis just touches the frontier.
  const ty = 124, tx = edgeAt(ty), slope = 1 / (2 * k * (ty - b));
  const lineY = (x) => ty + slope * (x - tx);
  // A scatter of possible mixes, all inside the bullet. Placed by a fixed recipe; they
  // stand for nothing measured. Spots where a label goes are left empty.
  const rand = mulberry32(12);
  let mixes = "";
  for (let i = 0; i < 70; i++) {
    const y = 78 + rand() * 160;
    const x = edgeAt(y) + 9 + rand() * rand() * 190;
    const underLabel = (x > tx + 8 && x < tx + 214 && y > ty + 6 && y < ty + 30) || (x > 330 && y > 222);
    if (x > 446 || underLabel) continue;
    mixes += `<circle class="ink thin" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic of the efficient frontier: a curve shaped like a bullet on axes of risk and expected return, with possible portfolios scattered inside it and a straight line touching its upper edge.">
    ${plateFrame(W, H)}
    <path class="ink" d="M${x0} 44V${y0}H462"/>
    <path class="fill" d="M${x0} 36l4 10h-8zM470 ${y0}l-10 4v-8z"/>
    ${mixes}
    <path class="ink thin dashed" d="${lower}"/>
    <path class="ink heavy" d="${upper}"/>
    <line class="ink thin dashed" x1="${x0}" y1="${lineY(x0).toFixed(1)}" x2="${(tx + 120).toFixed(1)}" y2="${lineY(tx + 120).toFixed(1)}"/>
    ${starGlyph(tx, ty, 8)}
    <circle class="fill" cx="${a}" cy="${b}" r="3.6"/>
    <g class="label">
      <text x="270" y="302" text-anchor="middle" class="caps">risk</text>
      <text transform="translate(52 156) rotate(-90)" text-anchor="middle" class="caps">expected return</text>
      <text x="${a - 10}" y="${b + 20}" text-anchor="end" class="italic">least risk</text>
      <text x="${tx + 16}" y="${ty + 24}" class="italic">best trade of risk for return</text>
      <text x="${edgeAt(84) - 12}" y="80" text-anchor="end" class="italic">the frontier</text>
      <text x="440" y="244" text-anchor="end" class="italic">possible mixes</text>
    </g>
  </svg>`;
})();
