/* ==========================================================================
   js/rocket.js  —  THE CONTACT ROCKET (shared by every planet)

   Every planet has the same little rocket. Its marker says "Contact":
   opening it lights the engine and the rocket blasts off; closing the
   contact page brings it back down onto its pad.

   A planet uses it like this (see any file in js/planets/):

     import { makeRocket } from "../rocket.js";

     const rocket = makeRocket({ cube: 0.07, reducedMotion: ctx.reducedMotion });
     placeOnSurface(rocket.group, someDirection, groundHeight);   // stand it somewhere
     group.add(rocket.group);

     hotspots.push({
       id: "hello", label: "Contact",
       anchor: rocket.anchor, object: rocket.hit,
       onOpen: () => rocket.launch(), onClose: () => rocket.land(),
     });

     // ...and in the planet's update():   rocket.update(dt, time);

   THINGS YOU MIGHT WANT TO CHANGE
     Colors .......................... COLORS just below
     The rocket's shape .............. rocketCubes()
     How fast it takes off / lands ... TIMING
   ========================================================================== */
import * as THREE from "three";
import { voxelModel, voxelMaterial, glowSprite, mulberry32 } from "./kit.js";

const COLORS = {
  hull: "#f2eee6", // white body
  shade: "#cfc8bb", // the darker ring under the nose
  red: "#d9432f", // nose cone, fins, stripe
  dark: "#2b2a2f", // engine bell, band
  window: "#9be9ff", // the porthole (glows)
  pad: "#5f5c5e", // launch pad
  padMark: "#e8b33d", // the painted ring on the pad
  smoke: "#e6e1d8",
  flameHot: "#fff3cf", // flame, next to the engine
  flameMid: "#ffb347",
  flameCool: "#ff6a2a", // flame, at the tip
};

// All times in seconds. Heights are in "rocket heights" (1 = the rocket's own height).
const TIMING = {
  ignite: 0.65, // engine lit, shaking on the pad, before it lifts
  thrust: 4.2, // how hard it accelerates once it lifts (rocket heights per second, per second)
  gone: 16, // it is hidden once it has climbed this far
  land: 1.5, // how long the landing takes
  landFrom: 5, // the height the landing starts from
};

const BRIGHT = 2.3; // glowing cubes are this much brighter than white, so they bloom
const SMOKE_PUFFS = 44; // how many smoke cubes can be in the air at once

/** A filled circle of cubes at height y (or a ring, if `inner` is given). `color` may be a function (x, z, distance) -> color. */
function disc(cubes, radius, y, color, inner = -1) {
  const reach = Math.ceil(radius);
  for (let x = -reach; x <= reach; x++)
    for (let z = -reach; z <= reach; z++) {
      const d = Math.hypot(x, z);
      if (d <= radius && d > inner) cubes.push([x, y, z, typeof color === "function" ? color(x, z, d) : color]);
    }
}

/** The rocket itself: [x, y, z, color] cubes. y = 0 is the ground; it is 21 cubes tall. */
function rocketCubes(C) {
  const solid = [];
  const glow = [];
  // Engine bell.
  disc(solid, 1.2, 1, C.dark);
  disc(solid, 1.5, 2, C.dark);
  // Body.
  for (let y = 3; y <= 14; y++) {
    disc(solid, 2.3, y, (x, z) => {
      if (y === 5) return C.dark; // band above the engine
      if (y === 12 || y === 13) return C.red; // stripe under the nose
      if (y === 14) return C.shade;
      return C.hull;
    });
  }
  // Porthole on the front (+z faces the viewer when the rocket is not turned).
  glow.push([0, 9, 3, C.window], [0, 10, 3, C.window]);
  solid.push([-1, 9, 3, C.dark], [1, 9, 3, C.dark], [-1, 10, 3, C.dark], [1, 10, 3, C.dark], [0, 8, 3, C.dark], [0, 11, 3, C.dark]);
  // Nose cone, narrowing to a point.
  disc(solid, 1.9, 15, C.red);
  disc(solid, 1.9, 16, C.red);
  disc(solid, 1.3, 17, C.red);
  disc(solid, 1.3, 18, C.red);
  disc(solid, 0.6, 19, C.red);
  solid.push([0, 20, 0, C.red]);
  // Four fins that it stands on.
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
    for (let i = 0; i < 3; i++) {
      const out = 3 + i; // how far from the middle
      for (let y = 0; y <= 6 - i * 2; y++) if (i < 2 || y <= 1) solid.push([dx * out, y, dz * out, C.red]);
    }
  });
  return { solid, glow };
}

/** The flame: a cone of glowing cubes hanging below y = 0. */
function flameCubes(C) {
  const cubes = [];
  for (let y = 0; y < 9; y++) {
    const radius = y < 2 ? 1.5 : y < 5 ? 1.2 : y < 7 ? 0.7 : 0.3;
    disc(cubes, radius, -y - 1, y < 2 ? C.flameHot : y < 5 ? C.flameMid : C.flameCool);
  }
  return cubes;
}

/**
 * makeRocket(options) -> { group, anchor, hit, height, launch, land, update }
 *
 * options:
 *   cube           size of one rocket cube in world units (the rocket is 21 cubes tall)
 *   pad            true = stand it on its own small round pad; false = no pad (the planet has one)
 *   reducedMotion  true = never animate (for visitors who ask their device for less motion)
 *   colors         override any of COLORS, e.g. { hull: "#ffe9b0" }
 *
 * returns:
 *   group    place this on the planet. Its +Y is "up"; y = 0 is the ground.
 *   anchor   the point the "Contact" marker floats over
 *   hit      an invisible box that catches clicks on the rocket
 *   height   the rocket's height in world units
 *   launch(delay) light the engine and take off (after `delay` seconds, default 0)
 *   land()        come back down
 *   update(dt, time)  call every frame
 */
export function makeRocket({ cube = 0.1, pad = true, reducedMotion = false, colors = {}, seed = 11 } = {}) {
  const C = { ...COLORS, ...colors };
  const rand = mulberry32(seed);
  const height = cube * 21;
  const group = new THREE.Group();

  // --- The pad (stays put).
  if (pad) {
    const cubes = [];
    disc(cubes, 6.2, -2, C.pad);
    disc(cubes, 6.2, -1, (x, z, d) => (d > 4.3 && d <= 5.3 ? C.padMark : d < 2.4 ? "#3a3738" : C.pad));
    group.add(voxelModel(cubes, { size: cube, seed, jitter: 0.05 }));
  }

  // --- The ship (moves): hull, porthole, flame and a soft glow under the engine.
  const ship = new THREE.Group();
  const model = rocketCubes(C);
  ship.add(voxelModel(model.solid, { size: cube, seed: seed + 1, jitter: 0.035 }));
  const glowMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(BRIGHT, BRIGHT, BRIGHT) });
  ship.add(voxelModel(model.glow, { size: cube, seed: seed + 2, jitter: 0, material: glowMaterial }));

  const flameMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(BRIGHT, BRIGHT, BRIGHT) });
  const flame = voxelModel(flameCubes(C), { size: cube, seed: seed + 3, jitter: 0.1, material: flameMaterial });
  flame.position.y = cube * 1.5; // tucked up into the engine bell
  flame.visible = false;
  flame.frustumCulled = false; // it is stretched every frame, so skip the "is it on screen" test
  ship.add(flame);

  const flameGlow = glowSprite(0xff9a3c, cube * 34, 0);
  flameGlow.position.y = -cube * 2;
  flameGlow.raycast = () => {}; // decorative: never catches clicks
  ship.add(flameGlow);
  group.add(ship);

  // --- Smoke: a pool of cubes that are reused. A puff grows, drifts and shrinks away.
  const smoke = new THREE.InstancedMesh(new THREE.BoxGeometry(cube, cube, cube), voxelMaterial({ color: C.smoke, transparent: true, opacity: 0.82 }), SMOKE_PUFFS);
  smoke.frustumCulled = false;
  smoke.visible = false;
  smoke.raycast = () => {};
  group.add(smoke);
  const puffs = Array.from({ length: SMOKE_PUFFS }, () => ({ age: 1, life: 1, size: 1, position: new THREE.Vector3(), velocity: new THREE.Vector3(), turn: 0 }));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _axis = new THREE.Vector3(0.3, 1, 0.2).normalize();
  let nextPuff = 0;
  let puffDebt = 0; // fractions of a puff still owed (so the rate is the same at any frame rate)

  /** Start one puff at the engine. `spread` = how hard it is thrown sideways. */
  function puff(spread, down) {
    const p = puffs[nextPuff];
    nextPuff = (nextPuff + 1) % SMOKE_PUFFS;
    const angle = rand() * Math.PI * 2;
    p.position.set(Math.cos(angle) * cube * 1.2, Math.max(ship.position.y, 0) + cube * (0.5 + rand()), Math.sin(angle) * cube * 1.2);
    p.velocity.set(Math.cos(angle) * spread * (0.5 + rand()), -down * rand() + cube * 2 * rand(), Math.sin(angle) * spread * (0.5 + rand()));
    p.age = 0;
    p.life = 0.9 + rand() * 0.9;
    p.size = 1.6 + rand() * 2.4;
    p.turn = rand() * 6;
  }

  function moveSmoke(dt) {
    let alive = 0;
    puffs.forEach((p, i) => {
      if (p.age < p.life) {
        p.age += dt;
        p.position.addScaledVector(p.velocity, dt);
        if (p.position.y < cube * 0.6) p.position.y = cube * 0.6; // it spreads along the ground, never through it
        p.velocity.multiplyScalar(1 - Math.min(1, dt * 1.6)); // slows down as it spreads
      }
      const k = Math.min(1, p.age / p.life); // 0 = just born, 1 = gone
      const size = k >= 1 ? 0 : p.size * Math.sin(Math.PI * Math.pow(k, 0.6));
      if (size > 0) alive++;
      _q.setFromAxisAngle(_axis, p.turn + p.age * 1.5);
      _m.compose(p.position, _q, _s.setScalar(size));
      smoke.setMatrixAt(i, _m);
    });
    smoke.instanceMatrix.needsUpdate = true;
    smoke.visible = alive > 0;
  }
  moveSmoke(0);

  // --- Marker anchor + click target (both stay at the pad while the rocket flies).
  const anchor = new THREE.Object3D();
  anchor.position.y = height + cube * 6;
  group.add(anchor);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(cube * 9, height, cube * 9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = height / 2;
  group.add(hit);

  // --- Flight. `mode` is one of: pad, ignite, climb, gone, land.
  let mode = "pad";
  let clock = 0; // seconds in the current mode
  let speed = 0; // climbing speed, world units per second
  let landFrom = 0;

  /** `delay` (seconds, optional): wait this long before the engine lights. */
  function launch(delay = 0) {
    if (reducedMotion || mode === "ignite" || mode === "climb" || mode === "gone") return;
    mode = "ignite";
    clock = -Math.max(0, Number(delay) || 0); // counts up to 0, then the engine lights
    speed = 0;
    ship.visible = true;
  }

  function land() {
    if (mode === "pad" || mode === "land") return;
    landFrom = mode === "gone" ? height * TIMING.landFrom : Math.min(ship.position.y, height * TIMING.landFrom);
    mode = "land";
    clock = 0;
    ship.visible = true;
  }

  function update(dt, time) {
    if (mode === "pad" && !smoke.visible) return; // nothing to animate
    clock += dt;
    let burn = 0; // 0 = engine off, 1 = full flame

    if (mode === "ignite" && clock < 0) {
      // Still waiting out the delay given to launch().
    } else if (mode === "ignite") {
      const k = Math.min(1, clock / TIMING.ignite);
      burn = 0.35 + 0.45 * k;
      ship.position.set(Math.sin(time * 61) * cube * 0.12 * k, 0, Math.cos(time * 53) * cube * 0.12 * k); // shaking on the pad
      puffDebt += dt * 34;
      if (k >= 1) mode = "climb";
    } else if (mode === "climb") {
      speed += height * TIMING.thrust * dt;
      ship.position.y += speed * dt;
      ship.position.x = Math.sin(time * 47) * cube * 0.05;
      burn = 1;
      if (ship.position.y < height * 2.5) puffDebt += dt * 30; // smoke only near the ground
      if (ship.position.y > height * TIMING.gone) {
        mode = "gone";
        ship.visible = false;
      }
    } else if (mode === "land") {
      const k = Math.min(1, clock / TIMING.land);
      const eased = 1 - Math.pow(1 - k, 3); // fast at first, gentle at the end
      ship.position.set(0, landFrom * (1 - eased), 0);
      burn = k < 1 ? 0.45 + 0.4 * (1 - k) : 0;
      if (k > 0.55 && k < 1) puffDebt += dt * 22;
      if (k >= 1) {
        mode = "pad";
        ship.position.set(0, 0, 0);
      }
    }

    // Smoke owed this frame.
    while (puffDebt >= 1) {
      puffDebt -= 1;
      puff(cube * 9, cube * 3);
    }
    moveSmoke(dt);

    // Flame: flickers, and is longer the harder the engine burns.
    const lit = burn > 0 && ship.visible;
    flame.visible = lit;
    if (lit) {
      const flicker = 0.85 + 0.2 * Math.sin(time * 37) + 0.12 * Math.sin(time * 23.7);
      flame.scale.set(1, (0.5 + burn * 1.1) * flicker, 1);
      flameMaterial.color.setScalar(BRIGHT * (0.9 + 0.3 * flicker));
    }
    flameGlow.material.opacity = lit ? burn * (0.5 + 0.2 * Math.sin(time * 29)) : 0;
  }

  return { group, anchor, hit, height, launch, land, update };
}

/**
 * The rocket as a small line drawing, for use in a contact page's heading.
 * Colors come from the CSS: it draws in the current text color.
 */
export const ROCKET_SVG = `<svg viewBox="0 0 48 60" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M24 4c7 7 9 16 9 26v10H15V30c0-10 2-19 9-26Z"/><circle cx="24" cy="24" r="4"/><path d="M15 32 7 42v6l8-5M33 32l8 10v6l-8-5"/><path d="M20 44c0 6 2 9 4 12 2-3 4-6 4-12"/></svg>`;
