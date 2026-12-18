/* ==========================================================================
   js/core.js  —  THE ENGINE
   --------------------------------------------------------------------------
   Runs the space version of the site. It owns everything the planets share:
   the renderer, the starry sky, the camera (orbiting a planet and flying
   between planets), the clickable markers, the content panel, the bottom
   navigation and the URL (#/mars/studiohone).

   Each planet is its own file in js/planets/. A planet describes how it looks
   and what its panels say; this file decides when to show it.

   Sections (search for the heading to jump):
     1. SETTINGS       -> where planets sit, camera numbers, timings
     2. SETUP          -> renderer, scene, lights, glow (bloom)
     3. SKY            -> nebula backdrop, stars, warp streaks
     4. PLANETS        -> loading each planet file and building it
     5. CAMERA         -> framing a planet, focusing a marker, zoom
     6. TRAVEL         -> the flight between planets
     7. SPIN           -> dragging a planet around
     8. MARKERS        -> the floating labels + clicking 3D objects
     9. PANEL          -> opening and closing a marker's content
    10. CHROME         -> title, bottom nav, hints, keyboard, URL
    11. LOOP + BOOT    -> the per-frame update and startup
   ========================================================================== */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import * as kit from "./kit.js";
import { SUN_DIR, el, ease, makeNoise, mulberry32, glowSprite } from "./kit.js";
import { profile } from "./data.js";

import venus from "./planets/venus.js";
import earth from "./planets/earth.js";
import mars from "./planets/mars.js";
import jupiter from "./planets/jupiter.js";

/* ==========================================================================
   1. SETTINGS
   ========================================================================== */

// Order here = order in the bottom nav (the real order out from the sun).
const PLANET_DEFS = [venus, earth, mars, jupiter];
const HOME = "earth";

// Where each planet sits in the scene. Distances are squeezed so the others
// stay visible as small discs in the sky.
const LAYOUT = {
  venus: new THREE.Vector3(-330, -30, -240),
  earth: new THREE.Vector3(0, 0, 0),
  mars: new THREE.Vector3(320, 34, -260),
  jupiter: new THREE.Vector3(760, -60, -700),
};

// Real average distance from the sun in AU, only used for the "78 million km" travel readout.
const AU = { venus: 0.72, earth: 1.0, mars: 1.52, jupiter: 5.2 };
const KM_PER_AU = 149.6e6;

const FOV = 36; // camera field of view in degrees
const VIEW_DIR = new THREE.Vector3(0, 0.2, 1).normalize(); // from a planet toward the camera
const TRAVEL_SECONDS = 2.8; // flight between planets
const FOCUS_SECONDS = 0.85; // planet turning to bring a marker into view
const DEFAULT_FOCUS_ANGLE = 46; // how far up the globe a focused marker sits (degrees)
const DEFAULT_FOCUS_ZOOM = 0.6; // camera distance when focused, as a fraction of the home distance

// URL switches for testing: ?planet=mars&open=lab&only=mars&fx=0&still=1
const query = new URLSearchParams(location.search);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = window.matchMedia("(max-width: 760px)").matches || window.matchMedia("(pointer: coarse)").matches;
const still = query.has("still"); // freeze idle rotation (steadier screenshots)

const $ = (id) => document.getElementById(id);
const dom = {
  canvas: $("space"),
  loader: $("loader"),
  title: $("title"),
  titleKicker: $("title-kicker"),
  titleName: $("title-name"),
  titleTagline: $("title-tagline"),
  markers: $("markers"),
  panel: $("panel"),
  panelBody: $("panel-body"),
  panelClose: $("panel-close"),
  nav: $("system-nav"),
  transit: $("transit"),
  transitRoute: $("transit-route"),
  transitKm: $("transit-km"),
  hint: $("hint"),
  wordmark: $("wordmark"),
  plainLink: $("plain-link"),
  contactLink: $("contact-link"),
};

/* ==========================================================================
   2. SETUP
   ========================================================================== */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: dom.canvas, antialias: true, powerPreference: "high-performance" });
} catch (error) {
  // No WebGL (very old device or it's switched off): send people to the plain version.
  location.replace(dom.plainLink.getAttribute("href"));
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04050a);

const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 9000);

// One sun for the whole system, plus soft fill so night sides aren't pure black.
const sunLight = new THREE.DirectionalLight(0xfff2e0, 2.7);
sunLight.position.copy(SUN_DIR).multiplyScalar(100);
scene.add(sunLight, sunLight.target);
scene.add(new THREE.HemisphereLight(0x9bb4ff, 0x1c1626, 0.62));
scene.add(new THREE.AmbientLight(0xffffff, 0.12));

// Glow: anything brighter than the threshold blooms softly. Emissive materials
// (lava, lamps, engines) with emissiveIntensity above ~1.5 will glow.
let composer = null;
let bloom = null;
if (query.get("fx") !== "0") {
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: isMobile ? 0 : 4, type: THREE.HalfFloatType });
  composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.75, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}

const viewport = { w: 1, h: 1 };
function resize() {
  viewport.w = window.innerWidth;
  viewport.h = window.innerHeight;
  renderer.setSize(viewport.w, viewport.h, false);
  if (composer) composer.setSize(viewport.w, viewport.h);
  camera.aspect = viewport.w / viewport.h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

/* ==========================================================================
   3. SKY
   The sky is a huge sphere that follows the camera, so it always looks
   infinitely far away. It holds a painted nebula, the stars, the warp
   streaks, and the sun's glare.
   ========================================================================== */
const sky = new THREE.Group();
scene.add(sky);
const SKY_RADIUS = 4000;

/** Paint a soft band of nebula into a texture once, at startup. */
function makeNebulaTexture() {
  const W = 640, H = 320;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const image = g.createImageData(W, H);
  const { fbm } = makeNoise(11);
  const bandNormal = new THREE.Vector3(0.35, 0.86, -0.36).normalize(); // tilt of the "milky way"
  const v = new THREE.Vector3();
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - y / H) * Math.PI;
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * Math.PI * 2;
      v.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
      const band = Math.exp(-Math.pow(v.dot(bandNormal) * 3.1, 2));
      const cloud = fbm(v.x * 2.2, v.y * 2.2, v.z * 2.2, 5) * 0.5 + 0.5;
      const wisps = fbm(v.x * 5.5 + 9, v.y * 5.5, v.z * 5.5, 4) * 0.5 + 0.5;
      const density = Math.max(0, band * (0.35 + cloud) * (0.5 + wisps) - 0.28) + Math.max(0, cloud - 0.68) * 0.5;
      const hue = fbm(v.x * 1.3 + 40, v.y * 1.3, v.z * 1.3, 3) * 0.5 + 0.5; // 0 = teal, 1 = rose
      const i = (y * W + x) * 4;
      image.data[i] = 4 + density * (40 + hue * 110);
      image.data[i + 1] = 5 + density * (58 - hue * 14);
      image.data[i + 2] = 10 + density * (120 - hue * 30);
      image.data[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const nebulaMaterial = new THREE.MeshBasicMaterial({ map: makeNebulaTexture(), side: THREE.BackSide, depthWrite: false, fog: false });
sky.add(new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS, 48, 24), nebulaMaterial));

/** Stars: a few thousand points that twinkle slightly. */
const starUniforms = { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } };
(function makeStars() {
  const rand = mulberry32(3);
  const COUNT = isMobile ? 2600 : 4800;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const phases = new Float32Array(COUNT);
  const c = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    positions.set([s * Math.cos(a) * SKY_RADIUS * 0.9, u * SKY_RADIUS * 0.9, s * Math.sin(a) * SKY_RADIUS * 0.9], i * 3);
    // Most stars are white; some lean blue, some lean amber.
    const temp = rand();
    c.setHSL(temp < 0.2 ? 0.6 : temp > 0.85 ? 0.08 : 0.13, temp < 0.2 || temp > 0.85 ? 0.55 : 0.12, 0.72 + rand() * 0.25);
    colors.set([c.r, c.g, c.b], i * 3);
    sizes[i] = 1.1 + Math.pow(rand(), 4) * 3.6;
    phases[i] = rand() * 100;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    vertexShader: `
      attribute float aSize; attribute float aPhase; attribute vec3 color;
      uniform float uTime; uniform float uPixelRatio;
      varying vec3 vColor; varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.78 + 0.22 * sin(uTime * (0.6 + fract(aPhase) * 1.6) + aPhase);
        gl_PointSize = aSize * uPixelRatio * (0.9 + 0.2 * vTwinkle);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vTwinkle;
        gl_FragColor = vec4(vColor * a, a);
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  sky.add(new THREE.Points(geometry, material));
})();

/** Warp streaks: thin lines that stretch away from the direction of travel. */
const warpUniforms = { uWarp: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0, -1) } };
(function makeWarp() {
  const rand = mulberry32(8);
  const COUNT = 900;
  const positions = new Float32Array(COUNT * 6);
  const tails = new Float32Array(COUNT * 2);
  const lengths = new Float32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const p = [s * Math.cos(a), u, s * Math.sin(a)];
    positions.set([...p, ...p], i * 6);
    tails.set([0, 1], i * 2);
    const len = 0.25 + rand() * 0.9;
    lengths.set([len, len], i * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aTail", new THREE.BufferAttribute(tails, 1));
  geometry.setAttribute("aLength", new THREE.BufferAttribute(lengths, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: warpUniforms,
    vertexShader: `
      attribute float aTail; attribute float aLength;
      uniform float uWarp; uniform vec3 uDir;
      varying float vAlpha;
      void main() {
        // The tail end of each line slides backward (away from where we're heading).
        vec3 p = normalize(position - uDir * uWarp * aLength * aTail * 0.55);
        vAlpha = (1.0 - aTail) * uWarp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p * ${(SKY_RADIUS * 0.8).toFixed(1)}, 1.0);
      }`,
    fragmentShader: `
      varying float vAlpha;
      void main() { gl_FragColor = vec4(vec3(0.85, 0.92, 1.0) * vAlpha, vAlpha); }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  sky.add(lines);
})();

// The sun itself: a bright glare far off in the direction the light comes from.
const sunGlare = glowSprite(0xfff1d6, 900, 1);
sunGlare.position.copy(SUN_DIR).multiplyScalar(SKY_RADIUS * 0.85);
const sunCore = glowSprite(0xffffff, 260, 1);
sunCore.position.copy(sunGlare.position);
sky.add(sunGlare, sunCore);

/* ==========================================================================
   4. PLANETS
   Each planet gets three nested groups:
     anchor  -> sits at the planet's place in space
     tilt    -> the planet's axial tilt
     spin    -> what turns when you drag (the planet file's `group` goes in here)
   The planet file's optional `orbit` group goes in `anchor`, so moons, rings
   and atmosphere glow don't turn when you drag the surface.
   ========================================================================== */
const planets = {}; // id -> runtime record
const order = PLANET_DEFS.map((def) => def.id);

const ctx = {
  THREE,
  kit,
  profile,
  renderer,
  camera,
  scene,
  sunDir: SUN_DIR,
  isMobile,
  reducedMotion,
  detail: isMobile ? 0.78 : 1, // multiply your voxel counts by this so phones stay smooth
  travelTo: (id) => travelTo(id),
  openHotspot: (id) => openHotspot(id),
  closePanel: () => closePanel(),
};

PLANET_DEFS.forEach((def) => {
  const anchor = new THREE.Group();
  anchor.position.copy(LAYOUT[def.id]);
  const tilt = new THREE.Group();
  tilt.rotation.z = THREE.MathUtils.degToRad(def.tilt || 0);
  const spin = new THREE.Group();
  tilt.add(spin);
  anchor.add(tilt);
  scene.add(anchor);

  // Until a planet is built, a plain ball in its color stands in for it.
  const placeholder = new THREE.Mesh(
    new THREE.IcosahedronGeometry(def.radius, 2),
    new THREE.MeshStandardMaterial({ color: def.theme.accent, flatShading: true, roughness: 0.9 }),
  );
  spin.add(placeholder);

  planets[def.id] = {
    def,
    anchor,
    tilt,
    spin,
    placeholder,
    api: null, // what def.build() returned
    building: null, // promise while building
    hotspots: [],
    spinVel: new THREE.Vector2(), // leftover drag speed (inertia)
    focus: null, // { from, to, start } while turning toward a marker
    idleFor: 10, // seconds since the last drag (auto-rotation fades in)
  };

  if (def.fonts) document.head.append(el("link", { rel: "stylesheet", href: def.fonts }));
});

/** Build a planet (once). Returns a promise so callers can wait for it. */
function ensureBuilt(rt) {
  if (rt.api) return Promise.resolve(rt);
  if (rt.building) return rt.building;
  rt.building = new Promise((resolve) => {
    // setTimeout lets the browser paint (loader, flight) before the heavy work.
    setTimeout(() => {
      try {
        const api = rt.def.build(ctx) || {};
        if (api.group) rt.spin.add(api.group);
        if (api.orbit) rt.anchor.add(api.orbit);
        rt.hotspots = api.hotspots || [];
        rt.api = api;
        rt.spin.remove(rt.placeholder);
        rt.placeholder.geometry.dispose();
        buildMarkers(rt);
      } catch (error) {
        // A broken planet shouldn't take the others down with it.
        console.error(`[${rt.def.id}] failed to build`, error);
        rt.api = {};
      }
      resolve(rt);
    }, 30);
  });
  return rt.building;
}

/* ==========================================================================
   5. CAMERA
   The camera always looks along the same direction. What changes is *what*
   it looks at (planet center, or a point near a focused marker), how far
   away it is, and how the picture is shifted to leave room for the panel.
   `rig.goal*` is where we want to be; the current values glide toward it.
   ========================================================================== */
let current = planets[HOME];
let traveling = null; // flight state while between planets
let openId = null; // id of the open marker, if any
let userZoom = 1;

const rig = {
  target: new THREE.Vector3(),
  dist: 100,
  shift: new THREE.Vector2(), // picture shift in pixels (x right, y down)
  goalTarget: new THREE.Vector3(),
  goalDist: 100,
  goalShift: new THREE.Vector2(),
};

/** How far the camera must be for the planet to fill a sensible part of the screen. */
function homeDistance(rt) {
  const portrait = camera.aspect < 0.9;
  const fraction = Math.min(portrait ? 0.38 : 0.45, 0.86 * camera.aspect); // planet radius as a share of half the screen height
  return rt.def.radius / Math.sin(Math.atan(Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * fraction));
}

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const WORLD_UP = new THREE.Vector3(0, 1, 0);
// "Screen up" in world space for our fixed viewing direction.
const VIEW_UP = WORLD_UP.clone().addScaledVector(VIEW_DIR, -WORLD_UP.dot(VIEW_DIR)).normalize();
const VIEW_RIGHT = new THREE.Vector3().crossVectors(VIEW_UP, VIEW_DIR).normalize();

/** The direction (from planet center) a focused marker is brought to. */
function focusDirection(angleDeg) {
  const a = THREE.MathUtils.degToRad(angleDeg);
  return VIEW_DIR.clone().multiplyScalar(Math.cos(a)).addScaledVector(VIEW_UP, Math.sin(a));
}

/** Work out where the camera should be right now (no marker open, or one open). */
function updateGoals() {
  const rt = current;
  const hotspot = openId ? rt.hotspots.find((h) => h.id === openId) : null;
  const home = homeDistance(rt);
  const portrait = camera.aspect < 0.9;

  if (hotspot) {
    const panelRect = dom.panel.getBoundingClientRect();
    const sidePanel = !portrait && panelRect.width < viewport.w * 0.8;
    if (hotspot.kind === "orbit" && hotspot.anchor) {
      // A moon or anything floating: look at the thing itself.
      hotspot.anchor.getWorldPosition(rig.goalTarget);
      rig.goalTarget.lerp(rt.anchor.position, 0.35);
      rig.goalDist = home * (hotspot.zoom ?? 0.8);
    } else {
      const f = focusDirection(hotspot.focusAngle ?? DEFAULT_FOCUS_ANGLE);
      rig.goalTarget.copy(rt.anchor.position).addScaledVector(f, rt.def.radius * (hotspot.focusHeight ?? 0.82));
      rig.goalDist = home * (hotspot.zoom ?? DEFAULT_FOCUS_ZOOM);
    }
    if (hotspot.layout === "full") rig.goalShift.set(0, 0);
    else if (sidePanel) rig.goalShift.set(-panelRect.width / 2, 0);
    else rig.goalShift.set(0, -viewport.h * 0.29); // bottom sheet on phones: lift the planet
    if (!sidePanel && hotspot.layout !== "full") rig.goalDist *= 1.25;
  } else {
    rig.goalTarget.copy(rt.anchor.position);
    rig.goalDist = home * userZoom;
    rig.goalShift.set(0, viewport.h * (rt.def.homeShift ?? 0.1)); // sit a little low, under the title
  }
}

function applyCamera() {
  camera.position.copy(rig.target).addScaledVector(VIEW_DIR, rig.dist);
  camera.up.copy(WORLD_UP);
  camera.lookAt(rig.target);
  // Shift the picture without turning the camera (keeps the horizon level).
  camera.setViewOffset(viewport.w, viewport.h, -rig.shift.x, -rig.shift.y, viewport.w, viewport.h);
}

function snapCamera() {
  updateGoals();
  rig.target.copy(rig.goalTarget);
  rig.dist = rig.goalDist;
  rig.shift.copy(rig.goalShift);
  applyCamera();
}

/* ==========================================================================
   6. TRAVEL
   ========================================================================== */
function travelTo(id, { instant = false } = {}) {
  const to = planets[id];
  if (!to || traveling) return Promise.resolve();
  if (to === current) {
    closePanel();
    return Promise.resolve();
  }
  closePanel({ silent: true });
  const from = current;
  from.api?.onLeave?.();
  ensureBuilt(to);

  // Where the flight starts and ends.
  const p0 = camera.position.clone();
  const t0 = rig.target.clone();
  const t1 = to.anchor.position.clone();
  const d1 = homeDistance(to);
  const p1 = t1.clone().addScaledVector(VIEW_DIR, d1);
  const span = p0.distanceTo(p1);
  // The path bows out toward the viewer and slightly up, like a slingshot.
  const bend = p0.clone().lerp(p1, 0.5).addScaledVector(VIEW_DIR, span * 0.28).addScaledVector(WORLD_UP, span * 0.1);

  const km = Math.abs(AU[to.def.id] - AU[from.def.id]) * KM_PER_AU;
  dom.transitRoute.textContent = `${from.def.name} → ${to.def.name}`;
  document.body.classList.add("is-traveling");
  setChromeFor(to, { during: true });

  return new Promise((resolve) => {
    traveling = {
      from, to, p0, t0, p1, t1, d1, bend, km, resolve,
      start: performance.now(),
      seconds: instant || reducedMotion ? 0.001 : TRAVEL_SECONDS,
      shift0: rig.shift.clone(),
      dir: p1.clone().sub(p0).normalize(),
      themed: false,
    };
  });
}

function updateTravel(now) {
  const tr = traveling;
  const raw = Math.min(1, (now - tr.start) / (tr.seconds * 1000));
  const e = ease.inOut(raw);

  // Position: a curved path. Look-at: swings to the destination early, then we fly in.
  const a = _v1.copy(tr.p0).lerp(tr.bend, e);
  const b = _v2.copy(tr.bend).lerp(tr.p1, e);
  camera.position.copy(a.lerp(b, e));
  const look = ease.inOut(Math.min(1, raw / 0.6));
  rig.target.copy(tr.t0).lerp(tr.t1, look);
  camera.up.copy(WORLD_UP);
  camera.lookAt(rig.target);

  // Speed effects: wider lens + star streaks at the middle of the flight.
  const rush = Math.pow(Math.sin(Math.PI * raw), 1.6);
  camera.fov = FOV + 30 * rush;
  camera.updateProjectionMatrix();
  rig.shift.copy(tr.shift0).multiplyScalar(1 - e);
  camera.setViewOffset(viewport.w, viewport.h, -rig.shift.x, -rig.shift.y, viewport.w, viewport.h);
  warpUniforms.uWarp.value = rush;
  warpUniforms.uDir.value.copy(tr.dir);
  nebulaMaterial.color.lerpColors(skyTint(tr.from), skyTint(tr.to), e);
  dom.transitKm.textContent = `${Math.round((tr.km * e) / 1e6).toLocaleString()} million km`;

  // Halfway there, swap the page's theme to the destination's.
  if (!tr.themed && raw > 0.5) {
    tr.themed = true;
    document.body.dataset.planet = tr.to.def.id;
    setTitle(tr.to);
  }

  if (raw >= 1) {
    traveling = null;
    current = tr.to;
    camera.fov = FOV;
    camera.updateProjectionMatrix();
    warpUniforms.uWarp.value = 0;
    userZoom = 1;
    snapCamera();
    document.body.classList.remove("is-traveling");
    setChromeFor(current);
    ensureBuilt(current).then(() => current.api?.onEnter?.());
    writeUrl();
    tr.resolve();
  }
}

const skyTint = (rt) => new THREE.Color(rt.def.theme.sky || "#ffffff");

/* ==========================================================================
   7. SPIN (dragging the planet)
   ========================================================================== */
const pointer = { down: false, id: null, x: 0, y: 0, startX: 0, startY: 0, startTime: 0, moved: false };
const pinch = { active: false, dist: 0 };
const touches = new Map();

/** Turn the planet about a world-space axis (used for drags and inertia). */
function rotateSpin(rt, worldAxis, angle) {
  rt.tilt.getWorldQuaternion(_q1).invert();
  const localAxis = _v3.copy(worldAxis).applyQuaternion(_q1).normalize();
  rt.spin.quaternion.premultiply(_q2.setFromAxisAngle(localAxis, angle));
}

dom.canvas.addEventListener("pointerdown", (event) => {
  touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (touches.size === 2) {
    const [a, b] = [...touches.values()];
    pinch.active = true;
    pinch.dist = Math.hypot(a.x - b.x, a.y - b.y);
    pointer.down = false;
    return;
  }
  Object.assign(pointer, { down: true, id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, startTime: performance.now(), moved: false });
  dom.canvas.setPointerCapture(event.pointerId);
});

dom.canvas.addEventListener("pointermove", (event) => {
  if (touches.has(event.pointerId)) touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinch.active && touches.size === 2) {
    const [a, b] = [...touches.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    setZoom(userZoom * (pinch.dist / dist));
    pinch.dist = dist;
    return;
  }
  if (!pointer.down || event.pointerId !== pointer.id) {
    hoverAt(event.clientX, event.clientY);
    return;
  }
  const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > 6) pointer.moved = true;
  if (!pointer.moved || traveling) return;

  // Drag distance -> rotation. A full-width drag is roughly a half turn.
  const k = Math.PI / Math.min(viewport.w, viewport.h);
  const rt = current;
  rt.focus = null;
  rotateSpin(rt, VIEW_UP, dx * k);
  rotateSpin(rt, VIEW_RIGHT, dy * k);
  rt.spinVel.set(dx * k * 60, dy * k * 60); // remembered for inertia (radians/second)
  rt.idleFor = 0;
  document.body.classList.add("has-interacted");
});

function endPointer(event) {
  touches.delete(event.pointerId);
  if (touches.size < 2) pinch.active = false;
  if (!pointer.down || event.pointerId !== pointer.id) return;
  pointer.down = false;
  const quick = performance.now() - pointer.startTime < 500;
  if (!pointer.moved && quick && !traveling) clickAt(event.clientX, event.clientY);
}
dom.canvas.addEventListener("pointerup", endPointer);
dom.canvas.addEventListener("pointercancel", endPointer);

dom.canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  setZoom(userZoom * (1 + Math.sign(event.deltaY) * 0.07));
}, { passive: false });

function setZoom(value) {
  if (openId) return; // zoom is fixed while reading a panel
  userZoom = THREE.MathUtils.clamp(value, 0.62, 1.6);
}

function updateSpin(rt, dt, now) {
  if (rt.focus) {
    // Turning to bring a marker into view.
    const t = Math.min(1, (now - rt.focus.start) / (FOCUS_SECONDS * 1000));
    rt.spin.quaternion.slerpQuaternions(rt.focus.from, rt.focus.to, reducedMotion ? 1 : ease.inOut(t));
    if (t >= 1) rt.focus = null;
    return;
  }
  const dragging = pointer.down && pointer.moved && rt === current;
  if (!dragging) {
    // Inertia: keep turning a little after the drag ends.
    if (rt.spinVel.lengthSq() > 1e-6) {
      rotateSpin(rt, VIEW_UP, rt.spinVel.x * dt);
      rotateSpin(rt, VIEW_RIGHT, rt.spinVel.y * dt);
      rt.spinVel.multiplyScalar(Math.exp(-dt * 3.2));
    }
    rt.idleFor += dt;
    // Idle: drift around the planet's own axis. Pauses while a panel is open.
    const reading = rt === current && openId;
    if (!reading && !still && !reducedMotion) {
      const fadeIn = THREE.MathUtils.smoothstep(rt.idleFor, 1.5, 4);
      rt.spin.rotateY((rt.def.autoRotate ?? 0.035) * dt * fadeIn);
    }
  }
}

/** Start turning the planet so `hotspot` ends up on the upper, camera-facing side. */
function focusHotspot(rt, hotspot) {
  if (hotspot.kind === "orbit" || !hotspot.anchor) return;
  rt.anchor.updateMatrixWorld(true);
  const from = hotspot.anchor.getWorldPosition(_v1).sub(rt.anchor.position).normalize();
  const to = focusDirection(hotspot.focusAngle ?? DEFAULT_FOCUS_ANGLE);
  const worldTurn = new THREE.Quaternion().setFromUnitVectors(from, to);
  // Convert that world-space turn into the spin group's parent space.
  const parent = rt.tilt.getWorldQuaternion(new THREE.Quaternion());
  const localTurn = parent.clone().invert().multiply(worldTurn).multiply(parent);
  rt.focus = { from: rt.spin.quaternion.clone(), to: localTurn.multiply(rt.spin.quaternion.clone()), start: performance.now() };
  rt.spinVel.set(0, 0);
}

/* ==========================================================================
   8. MARKERS
   Each hotspot gets an HTML button that floats over its 3D anchor. Planets
   you're not on get a small marker too, so you can click them in the sky.
   ========================================================================== */
function buildMarkers(rt) {
  rt.hotspots.forEach((hotspot) => {
    const button = el(
      "button",
      { className: "marker", type: "button", dataset: { planet: rt.def.id, hotspot: hotspot.id } },
      el("span", { className: "marker-dot", attrs: { "aria-hidden": "true" } }),
      el("span", { className: "marker-text" }, el("strong", {}, hotspot.label), hotspot.hint && el("small", {}, hotspot.hint)),
    );
    button.addEventListener("click", () => openHotspot(hotspot.id));
    dom.markers.append(button);
    hotspot.element = button;
  });
}

// Markers for the planets themselves (visible when you're somewhere else).
order.forEach((id) => {
  const rt = planets[id];
  const button = el(
    "button",
    { className: "marker marker--planet", type: "button", dataset: { planet: id }, attrs: { "aria-label": `Travel to ${rt.def.name}` } },
    el("span", { className: "marker-ring", attrs: { "aria-hidden": "true" } }),
    el("span", { className: "marker-text" }, el("strong", {}, rt.def.name), el("small", {}, rt.def.role)),
  );
  button.addEventListener("click", () => travelTo(id));
  dom.markers.append(button);
  rt.skyMarker = button;
});

const _ray = new THREE.Ray();
const _sphere = new THREE.Sphere();

/** Screen position of a world point. Returns false if it's behind the camera. */
function project(world, out) {
  _v2.copy(world).project(camera);
  if (_v2.z > 1 || _v2.z < -1) return false;
  out.x = (_v2.x * 0.5 + 0.5) * viewport.w;
  out.y = (-_v2.y * 0.5 + 0.5) * viewport.h;
  return true;
}

const _screen = { x: 0, y: 0 };
function updateMarkers() {
  const showHotspots = !traveling && !document.body.classList.contains("is-loading");

  order.forEach((id) => {
    const rt = planets[id];

    // Hotspot labels: only on the planet you're at, and only when not hidden behind it.
    rt.hotspots.forEach((hotspot) => {
      const node = hotspot.element;
      if (!node) return;
      let visible = showHotspots && rt === current && hotspot.anchor && (!openId || openId === hotspot.id);
      if (visible) {
        hotspot.anchor.getWorldPosition(_v1);
        visible = project(_v1, _screen);
        if (visible) {
          // Hidden if the planet's body is between the camera and the anchor.
          _ray.origin.copy(camera.position);
          _ray.direction.copy(_v1).sub(camera.position);
          const toAnchor = _ray.direction.length();
          _ray.direction.divideScalar(toAnchor);
          _sphere.set(rt.anchor.position, rt.def.radius * (hotspot.occludeRadius ?? 0.96));
          const hit = _ray.intersectSphere(_sphere, _v3);
          if (hit && hit.distanceTo(camera.position) < toAnchor - rt.def.radius * 0.05) visible = false;
        }
      }
      node.classList.toggle("is-visible", !!visible);
      node.classList.toggle("is-open", openId === hotspot.id && rt === current);
      if (visible) node.style.transform = `translate(${_screen.x.toFixed(1)}px, ${_screen.y.toFixed(1)}px)`;
    });

    // Sky marker for planets you're not at.
    let visible = !traveling && rt !== current && !openId && project(rt.anchor.position, _screen);
    if (visible) visible = _screen.x > 40 && _screen.x < viewport.w - 40 && _screen.y > 70 && _screen.y < viewport.h - 120;
    rt.skyMarker.classList.toggle("is-visible", !!visible);
    if (visible) rt.skyMarker.style.transform = `translate(${_screen.x.toFixed(1)}px, ${_screen.y.toFixed(1)}px)`;
  });
}

// Clicking the 3D objects themselves (a hotspot can name an `object` to click).
const raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
function hotspotAt(x, y) {
  if (traveling || !current.hotspots.length) return null;
  _ndc.set((x / viewport.w) * 2 - 1, -(y / viewport.h) * 2 + 1);
  raycaster.setFromCamera(_ndc, camera);
  let best = null;
  current.hotspots.forEach((hotspot) => {
    if (!hotspot.object) return;
    const hit = raycaster.intersectObject(hotspot.object, true)[0];
    if (hit && (!best || hit.distance < best.distance)) best = { hotspot, distance: hit.distance };
  });
  if (!best) return null;
  // Ignore things on the far side of the planet.
  _sphere.set(current.anchor.position, current.def.radius * 0.9);
  const body = raycaster.ray.intersectSphere(_sphere, _v3);
  if (body && body.distanceTo(camera.position) < best.distance - current.def.radius * 0.1) return null;
  return best.hotspot;
}

function clickAt(x, y) {
  const hotspot = hotspotAt(x, y);
  if (hotspot) openHotspot(hotspot.id);
  else if (openId) closePanel();
}

let lastHover = 0;
function hoverAt(x, y) {
  const now = performance.now();
  if (now - lastHover < 90 || isMobile) return;
  lastHover = now;
  const hotspot = hotspotAt(x, y);
  dom.canvas.style.cursor = hotspot ? "pointer" : "";
  current.hotspots.forEach((h) => h.element?.classList.toggle("is-hover", h === hotspot));
}

/* ==========================================================================
   9. PANEL
   ========================================================================== */
let panelCleanup = null;

async function openHotspot(id, { quiet = false } = {}) {
  if (traveling) return;
  await ensureBuilt(current);
  const hotspot = current.hotspots.find((h) => h.id === id);
  if (!hotspot) return;
  if (openId === id) return;
  if (openId) closePanel({ silent: true });

  openId = id;
  dom.panelBody.replaceChildren();
  dom.panel.dataset.planet = current.def.id;
  dom.panel.dataset.hotspot = id;
  dom.panel.dataset.layout = hotspot.layout || "side";
  dom.panel.scrollTop = 0;
  dom.panelBody.scrollTop = 0;
  try {
    panelCleanup = current.def.renderPanel?.(id, dom.panelBody, ctx) || null;
  } catch (error) {
    console.error(`[${current.def.id}] panel "${id}" failed`, error);
    dom.panelBody.append(el("p", {}, "This panel failed to load."));
  }
  dom.panel.classList.add("is-open");
  dom.panel.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-panel", "has-interacted");
  document.body.dataset.hotspot = id;
  focusHotspot(current, hotspot);
  hotspot.onOpen?.();
  if (!quiet) writeUrl();
  // Move keyboard focus into the panel so screen readers start reading it.
  dom.panel.focus({ preventScroll: true });
}

function closePanel({ silent = false } = {}) {
  if (!openId) return;
  const hotspot = current.hotspots.find((h) => h.id === openId);
  hotspot?.onClose?.();
  if (typeof panelCleanup === "function") panelCleanup();
  panelCleanup = null;
  openId = null;
  dom.panel.classList.remove("is-open");
  dom.panel.setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-panel");
  delete document.body.dataset.hotspot;
  current.idleFor = 0;
  if (!silent) writeUrl();
}
dom.panelClose.addEventListener("click", () => closePanel());

/* ==========================================================================
   10. CHROME (title, nav, keyboard, URL)
   ========================================================================== */
function setTitle(rt) {
  dom.titleKicker.textContent = rt.def.kicker || "";
  dom.titleName.textContent = rt.def.title || rt.def.name;
  dom.titleTagline.textContent = rt.def.tagline || "";
  document.title = rt.def.id === HOME ? profile.name : `${rt.def.name} · ${profile.name}`;
}

function setChromeFor(rt, { during = false } = {}) {
  dom.nav.querySelectorAll("button").forEach((button) => {
    const active = button.dataset.planet === rt.def.id;
    button.classList.toggle("is-current", active);
    if (active) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
  if (!during) {
    document.body.dataset.planet = rt.def.id;
    setTitle(rt);
    nebulaMaterial.color.copy(skyTint(rt));
    // Per-planet colors for the shared chrome (nav, markers, hint).
    document.body.style.setProperty("--accent", rt.def.theme.accent);
  }
}

// Bottom nav: one button per planet, in order from the sun.
PLANET_DEFS.forEach((def, i) => {
  const button = el(
    "button",
    { type: "button", className: "nav-planet", dataset: { planet: def.id }, style: { "--dot": def.theme.accent } },
    el("span", { className: "nav-dot", attrs: { "aria-hidden": "true" } }),
    el("span", { className: "nav-name" }, def.name),
    el("span", { className: "nav-role" }, def.role),
  );
  button.style.setProperty("--dot", def.theme.accent);
  button.addEventListener("click", () => travelTo(def.id));
  dom.nav.append(button);
  if (i < PLANET_DEFS.length - 1) dom.nav.append(el("span", { className: "nav-line", attrs: { "aria-hidden": "true" } }));
});

dom.wordmark.addEventListener("click", (event) => {
  event.preventDefault();
  if (current.def.id === HOME) closePanel();
  else travelTo(HOME);
});

// "contact" in the top bar: fly home if needed, then open the contact page.
// Which marker it opens is the link's data-hotspot attribute in index.html.
dom.contactLink?.addEventListener("click", async (event) => {
  event.preventDefault();
  if (current.def.id !== HOME) await travelTo(HOME);
  openHotspot(dom.contactLink.dataset.hotspot);
});

window.addEventListener("keydown", (event) => {
  if (event.target.closest?.("input, textarea")) return;
  if (event.key === "Escape") closePanel();
  if (openId) return;
  const i = order.indexOf(current.def.id);
  if (event.key === "ArrowRight" && i < order.length - 1) travelTo(order[i + 1]);
  if (event.key === "ArrowLeft" && i > 0) travelTo(order[i - 1]);
});

/** URL looks like  #/mars  or  #/mars/studiohone  so any view can be linked to. */
function writeUrl() {
  const atHome = current.def.id === HOME && !openId;
  const hash = atHome ? "" : `#/${current.def.id}${openId ? `/${openId}` : ""}`;
  if (location.hash === hash) return;
  history.pushState(null, "", hash || location.pathname + location.search);
}

function readUrl() {
  const [, planet, hotspot] = location.hash.split("/");
  return { planet: planets[planet] ? planet : query.get("planet") || HOME, hotspot: hotspot || query.get("open") || null };
}

window.addEventListener("popstate", async () => {
  const want = readUrl();
  if (want.planet !== current.def.id) await travelTo(want.planet);
  if (want.hotspot) openHotspot(want.hotspot, { quiet: true });
  else closePanel({ silent: true });
});

/* ==========================================================================
   11. LOOP + BOOT
   ========================================================================== */
let lastFrame = performance.now();
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  elapsed += dt;

  if (traveling) {
    updateTravel(now);
  } else {
    // Glide the camera toward where it should be.
    updateGoals();
    const k = 1 - Math.exp(-dt * (reducedMotion ? 30 : 3.6));
    rig.target.lerp(rig.goalTarget, k);
    rig.dist += (rig.goalDist - rig.dist) * k;
    rig.shift.lerp(rig.goalShift, k);
    applyCamera();
  }

  order.forEach((id) => {
    const rt = planets[id];
    updateSpin(rt, dt, now);
    const active = rt === current && !traveling;
    rt.api?.update?.(dt, elapsed, { active, panelOpen: active && !!openId, hotspot: active ? openId : null });
  });

  sky.position.copy(camera.position);
  starUniforms.uTime.value = elapsed;
  camera.updateMatrixWorld();
  updateMarkers();

  if (composer) composer.render(dt);
  else renderer.render(scene, camera);
}

async function boot() {
  resize();
  const want = readUrl();
  current = planets[want.planet] || planets[HOME];
  setChromeFor(current);
  snapCamera();
  requestAnimationFrame(frame);

  await ensureBuilt(current);
  current.api?.onEnter?.();
  snapCamera();
  // The loading screen types the name (inline script in index.html). Let it
  // finish before fading, but never wait more than 3 seconds for it.
  await Promise.race([window.__typedName, new Promise((r) => setTimeout(r, 3000))]);
  document.body.classList.remove("is-loading");
  dom.loader.setAttribute("aria-hidden", "true");
  if (want.hotspot) openHotspot(want.hotspot, { quiet: true });

  // Build the other planets one at a time in the background.
  if (!query.has("only")) {
    for (const id of order) {
      if (planets[id] === current) continue;
      await new Promise((r) => setTimeout(r, 250));
      await ensureBuilt(planets[id]);
    }
  }
  window.__space.ready = true;
}

// A small handle for testing from the browser console (and the screenshot tool).
window.__space = { ready: false, planets, travelTo, openHotspot, closePanel, get current() { return current.def.id; }, get traveling() { return !!traveling; } };

boot();
