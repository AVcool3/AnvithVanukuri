/* ==========================================================================
   js/planets/earth.js  —  EARTH  ("me + philosophy", the landing page)
   --------------------------------------------------------------------------
   The first thing a visitor sees: the name over a blocky Earth with one
   enormous tree growing out of India. The tree is an ashvattha (sacred fig):
   its lanterns are the books on the shelf, and clicking it opens Philosophy.
   A small cabin at the foot of the tree is "About me", and a lighthouse on
   the far coast of Australia is "Say hello".

   This file has two halves:
     the PLANET  (3D: sections 1-9)   and   the PANELS  (HTML: section 10).
   The matching styles are in css/planets/earth.css.

   Contents (search for the heading to jump):
     1. LOOK            -> every number you'd want to tweak, in one place
     2. THE MAP         -> the continents, drawn in letters (edit it like a picture)
     3. MAP HELPERS     -> reading the map, distance to the coast
     4. PLANET OBJECT   -> name, title, theme (what the engine reads)
     5. BUILD           -> puts the scene together + the per-frame update
     6. SURFACE         -> land, sea, ice, sea shimmer, city lights
     7. SKY THINGS      -> clouds, moon
     8. THE TREE        -> trunk, limbs, leaves, hanging roots, lanterns, falling leaves
     9. SMALL PROPS     -> sailing boats, cabin (with smoke), lighthouse (with beam)
    10. PANELS          -> Philosophy, About me, Say hello
   ========================================================================== */
import * as THREE from "three";
import {
  voxelSphere, voxelModel, voxelMaterial, fillBox, placeOnSurface, latLon,
  atmosphere, glowSprite, makeNoise, mulberry32, el, linkAttrs, SUN_DIR,
} from "../kit.js";
import { profile } from "../data.js";

/* ==========================================================================
   1. LOOK  —  the numbers to change
   All latitudes / longitudes here are REAL Earth coordinates
   (lat + = north, lon + = east), so you can look places up on a map.
   ========================================================================== */
const LOOK = {
  // How many cubes fit along the planet's radius. 24 = chunky, 34 = fine (and slower).
  voxels: 34,

  // Which spot on Earth faces the visitor when the page opens, and how far the
  // great tree leans from straight-up on screen (degrees, + = to the right).
  homeView: { lat: -19, lon: 51, treeLean: 7 },

  // Where things stand.
  tree: { lat: 21.5, lon: 78.5 }, // central India
  cabin: { lat: 10.6, lon: 77.4 }, // near the southern tip of India, in front of the tree
  lighthouse: { lat: -34.3, lon: 115.2 }, // Cape Leeuwin, the south-west corner of Australia

  // The tree. `treeCube` is the size of one tree cube in world units (the planet's radius
  // is 10) and `treeScale` stretches the whole shape: 1 = 26 cubes of trunk, 1.14 = 30.
  // Bigger numbers in either = a bigger tree. The shape itself is described in growTree().
  treeCube: 0.25,
  treeScale: 1.14,
  cabinCube: 0.1,
  lighthouseCube: 0.105,
  fallingLeaves: 64, // how many loose leaves drift down at once
  birds: 6, // white birds circling the crown of the tree

  // Little sailing boats: [lat, lon] of the patch of sea each one circles.
  boats: [[-7, 63], [-28, 79], [-34, 49], [8, 88], [30, -42], [-12, -150]],

  // Coastlines are wobbled by this many degrees so they don't look like a grid.
  coastWobble: 1.1,

  // Clouds: share of the sky they cover (0.25 = a quarter), how fast they drift
  // (radians per second), and how wide a clear patch to leave around the tree (degrees).
  cloudCover: 0.1,
  cloudSpeed: 0.014,
  cloudClearing: 36,
  // A second patch that starts out clear, so Africa reads at first glance: [lat, lon, degrees wide].
  cloudWindow: [2, 24, 30],

  // The moon: size, distance from Earth's center, seconds per orbit.
  moon: { radius: 1.2, distance: 16.5, period: 120 },

  // The whole planet rocks gently by this many degrees so it never looks frozen.
  swayDegrees: 2.2,

  // Lantern colors, one per book (the list repeats if there are more books than colors).
  lanternColors: ["#ffb347", "#ff7d4a", "#ff9c78", "#ff9fae", "#ffd76a", "#ffe6a0", "#fff0d2"],
};

// The engine always looks at a planet from this direction (see VIEW_DIR in js/core.js).
const VIEW_DIR = new THREE.Vector3(0, 0.2, 1).normalize();
const DEG = 180 / Math.PI;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

/* ==========================================================================
   2. THE MAP
   An unrolled map of the world, 2.5 degrees per letter. The top row is the
   North Pole, the left edge is longitude 180 W, the middle column is Greenwich.
   Change a letter and that patch of the planet changes:
     .  sea            f  temperate green      b  dark northern forest
     j  rainforest     s  savanna / dry grass  g  steppe / prairie
     d  sand desert    r  red desert           t  tundra
     i  ice            m  mountains            M  snow peaks
   ========================================================================== */
const MAP = [
  "................................................................................................................................................",
  "................................................................................................................................................",
  "................................................................................................................................................",
  ".....................................iiiiiiiiiiiiiiiiiiiiiiiiiii................................................................................",
  ".............................iiiii..iiiiiiiiiiiiiiiiiiiiiiiiiiii..............iiii..............................................................",
  "........................iiiiiiiiiiiiiiii.....iiiiiiiiiiiiiiiiiii.................................i..............iii.............................",
  "......................tt...............t.........iiiiiiiiiiiiiii..............................tt.........tttttttttttttt.........................",
  ".........t...............tttttt......tttttt.......iiiiiiiiiiiii..............................tt.....tttttttttttttttttttttttt.tttttttt...........",
  "......tttttttttttttttttttttttt...ttt.....ttttt.....iiiiiiiiiii................mmmtttttt............ttttttttttttttttttttttttttttttttttttttttttttt",
  "ttt...tttttttttttttttttttttttttttttttttt.tttttt....tiiiitt.....bbb...........mmbbbbbbbbb.bbbbbbmmttttttttttttttttttttttttttttttmtttttttttttttttt",
  "......tttttmmtttttttttttttttttttttttt......ttt......iiii.......bb...........mmbb.bbbbbbbbbbbbbbmmbbbbbbbbbbbbbbbttttttttttmmmmmmmmmmmttttttttttt",
  "......bbbbbmmMMMMmbbbbbbbbbbbbbbbb.......bbb.........tt...................mmbbb..bbbbbbbbbbbbbbmbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.b..bb...",
  ".......bbb.......MMmbbbbbbbbbbbbbb.......bbbbbb...........................bbbbb...bbbbbbbbbbbbbmbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb......bb.......",
  "...................MMmbbbbbbbbbbbbbbb....bbbbbbb......................f....f.f..ffffbbbbbbbbbbbmbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.......bmm.......",
  "....................mMmbbbbbbbbbbbbbbbb.bbbbbbbbb...................ffff...fffffffffbbbbbbbbbbbmbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb......bM........",
  ".....................bmMmbbbbbggggbbbbbbbbbbbbbbf.....................fffffffffffffgggggggggggggggggggggggggggmmmbbbbbbbbbbbbbbbb...............",
  "......................bbMMbbbbggggbbbbbbbbbbbb...f.....................ffffffffffffgggggggggggggggggggggggmmmmggbbbbbbbbbbbbbbbb................",
  "......................fmfmMmffggggfff..fffffffff.......................ffffMMmfffffggggggggg.gggggggggggggggggggggggggggfffffff.................",
  "......................fmffmMmfggggfff....fmm...........................ffff.f.fffff.....mgg..dddddggggddmmmmdddddddgggggfffff...ff..............",
  "......................fmffffMmggggfffffffmf.........................gggg...f.ff.ffgg.gg.ggM..dddddffmmmmdddddddddddfffffffff....f...............",
  ".......................fmfffmMggggffffffmf..........................gggg........f..gggmmmggg..ddddfffmmddddddddddddffff...f.....f...............",
  ".......................fmddddMdgggfffffmff...........................ggggmmm..........gggmmggfffffMMMmfmmmmfffffffffffff...f..mm................",
  ".........................ddddmdgggffffmff............................fmmmffff.........gggggmgdddddfffmMmmmmmmmmmffffffff........................",
  ".........................ddddddgggffffff............................mmfffffffff..fff..ffffffmdddddfffffmMmmmmmmmfffffffff.......................",
  "..........................dddmdggg.....f...........................dddddddddddddddddf.ddddd.dmmddddddsffmMMMMMmffffffffff.......................",
  "............................ddmff......f..........................ddddddddddddddddddfd.ddddd...ddddddsfffffjjjjfffffffff........................",
  ".............................dmff.................................ddddddddddddddddddfd.dddddddd....ddssssssjjjjffffffff.f.......................",
  "..............................fmf...f....f.......................dddddddddddddddddddddd.dddddddd....sssssss..jjjjjjj............................",
  "...............................fmf.ff.....ff.....................dddddddddddddddddddddd.ddddddd......sssss...jssssj.............................",
  ".................................mfjj............................sssssssssssssssssssssd..sddd........ssss.....ssssj.....j.......................",
  "....................................jjj..........................sssssssssssssssssssssmd.sd...........js.......sssjj............................",
  "......................................j...fff.....................ssssssssssssssssssssmmd.............js.......j.jj......j......................",
  ".......................................jjfmsssss...................ssssssssssssssssssssmdddd..........j.j......j.........j......................",
  ".........................................mmjjjjjj...................jjjjjjjssssssssssssmddd.............j.......j.....j.........................",
  ".........................................Mjjjjjjjjjj.......................jjjjjjjjjssssddd....................jj....jj.........................",
  "........................................jMjjjjjjjjjj........................jjjjjjjjssssss......................j...jjj.........................",
  "........................................mmjjjjjjjjjjj.......................jjjjjjjjs.sss.......................mj..jjj.j....j..................",
  "........................................mmjjjjjjjjjjjssss...................jjjjjjjjssss.........................m...j..j....jmmjj..............",
  "........................................jmjjjjjjjjjjjsssss...................sssssssssss..........................j............jjmj.............",
  "........................................jMjjjjjjjjjjjsssss...................sssssssssss...............................jjj......j.jj............",
  ".........................................mmjjjjjjjjjjssss....................sssssssssss........................................................",
  ".........................................fMmfffsssssssss.....................sssssssssss...j................................sss.................",
  "...........................................Mmffsssssjjjj.....................sssssssssss..sj..............................sssss.ss..............",
  "............................................Mffsssssjjjj.....................dddddsssss...sj.............................sssssssssm.............",
  "............................................Mffsssssjjjj......................ddddssss...ss...........................rrrrrrrrrrrfmf............",
  "............................................Mffsssssjj........................ddddssss....s...........................rrrrrrrrrrrffmf...........",
  "............................................Mfffffffj.........................ddddsss................................rrrrrrrrrrrrffmf...........",
  "...........................................gMgggggff..........................ddddsms.................................rrrrrrrrrrrffff...........",
  "...........................................mMgggggff...........................ggggm..................................ggggggggfffffff...........",
  "...........................................mmgggggf............................gggg...................................gggg....fffffmf...........",
  "...........................................Mmgggg...............................................................................fffm............",
  "...........................................Mgggg..................................................................................f...........f.",
  "...........................................Mgg....................................................................................f..........f..",
  "..........................................mMgg..............................................................................................m...",
  "..........................................mMg..............................................................................................f....",
  "..........................................mMg...................................................................................................",
  "..........................................mmg...................................................................................................",
  "...........................................tt...................................................................................................",
  "................................................................................................................................................",
  "................................................................................................................................................",
  "................................................................................................................................................",
  "................................................i...............................................................................................",
  "..............................................ii..............................................................iiiii.............................",
  "............................................iiii........................................iiiiiiiiiiiii..iiiiiiiiiiiiiiiiiiiiiiiiiiiiii...........",
  "...........................................iiii.....................iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii......",
  "...........................iiiiiiiiiiiiiiiiiiiii.................iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii.....",
  ".............iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii............iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii......",
  "iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
  "iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
  "iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
  "iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
  "iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
];
const MAP_ROWS = MAP.length;
const MAP_COLS = MAP[0].length;

// Colors for each letter: a few shades that get mixed so no area is flat.
const hex = (list) => list.map((c) => new THREE.Color(c));
const BIOME = {
  f: hex(["#4f9a3f", "#5fae47", "#74bb52"]),
  b: hex(["#28593f", "#2f6a47", "#3b7a4c"]),
  j: hex(["#17702f", "#1f8a3a", "#34a24a"]),
  s: hex(["#8a9a48", "#a3a556", "#bdb069"]),
  g: hex(["#a3b65a", "#b9c568", "#cdcf7c"]),
  d: hex(["#d8b067", "#e4c27a", "#efd393"]),
  r: hex(["#b6592c", "#c96f3a", "#dc8a4b"]),
  t: hex(["#8d9a80", "#a2ad92", "#dfe6e4"]),
  i: hex(["#d6e4f0", "#e9f1f7", "#f8fbfd"]),
  m: hex(["#77685a", "#8d7b66", "#a08c74"]),
  M: hex(["#e6ecf1", "#f3f6f9", "#ffffff"]),
};
// The sea, from the shallows by the coast out to deep water.
const SEA = hex(["#58d2c8", "#33a8d6", "#1f78c8", "#17509f", "#123a80"]);
const SEA_COLD = new THREE.Color("#3f6f9c");
const SEA_ICE = new THREE.Color("#eaf3f9");
const SAND = new THREE.Color("#ecdca4");
const ROCK = new THREE.Color("#6f6052");
const SOIL = new THREE.Color("#7a5a3c");

/* ==========================================================================
   3. MAP HELPERS
   ========================================================================== */

/** The map letter at a real latitude / longitude. */
function cellAt(lat, lon) {
  const row = clamp(Math.floor(((90 - lat) / 180) * MAP_ROWS), 0, MAP_ROWS - 1);
  const col = ((Math.floor(((lon + 180) / 360) * MAP_COLS) % MAP_COLS) + MAP_COLS) % MAP_COLS;
  return MAP[row][col];
}

/**
 * For every sea cell: how many cells away is the nearest land? (0 on land.)
 * Used to color the sea turquoise near coasts and navy far out.
 */
function coastDistance() {
  const dist = new Float32Array(MAP_ROWS * MAP_COLS).fill(-1);
  let frontier = [];
  for (let r = 0; r < MAP_ROWS; r++)
    for (let c = 0; c < MAP_COLS; c++)
      if (MAP[r][c] !== ".") { dist[r * MAP_COLS + c] = 0; frontier.push(r * MAP_COLS + c); }
  // Spread outward from the land one ring at a time.
  for (let step = 1; frontier.length; step++) {
    const next = [];
    frontier.forEach((index) => {
      const r = Math.floor(index / MAP_COLS), c = index % MAP_COLS;
      [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([rr, cc]) => {
        if (rr < 0 || rr >= MAP_ROWS) return;
        const i = rr * MAP_COLS + ((cc + MAP_COLS) % MAP_COLS);
        if (dist[i] < 0) { dist[i] = step; next.push(i); }
      });
    });
    frontier = next;
  }
  // Read it smoothly between cells.
  return (lat, lon) => {
    const fr = clamp(((90 - lat) / 180) * MAP_ROWS - 0.5, 0, MAP_ROWS - 1.001);
    const fc = ((lon + 180) / 360) * MAP_COLS - 0.5;
    const r0 = Math.floor(fr), c0 = Math.floor(fc);
    const tr = fr - r0, tc = fc - c0;
    const at = (r, c) => dist[r * MAP_COLS + (((c % MAP_COLS) + MAP_COLS) % MAP_COLS)];
    return (at(r0, c0) * (1 - tc) + at(r0, c0 + 1) * tc) * (1 - tr) + (at(r0 + 1, c0) * (1 - tc) + at(r0 + 1, c0 + 1) * tc) * tr;
  };
}

/** Turn `object` (already standing on the planet) so its front (+Z) faces `toward`. */
function faceToward(object, toward) {
  const x = new THREE.Vector3(1, 0, 0).applyQuaternion(object.quaternion);
  const z = new THREE.Vector3(0, 0, 1).applyQuaternion(object.quaternion);
  object.rotateY(Math.atan2(toward.dot(x), toward.dot(z)));
  return object;
}

/* Things the 3D scene and the panels share. The Philosophy panel tells the tree
   which book is being read, and the tree makes that lantern flare. */
const stage = {
  activeBook: -1, // index of the book under the pointer / in the middle of the panel
  treeAnchor: null, // the marker's 3D anchor
  treeAnchorHome: new THREE.Vector3(), // where the label floats on the landing view
  treeAnchorFocus: new THREE.Vector3(), // the middle of the tree (used while the panel is open)
};

/* ==========================================================================
   4. PLANET OBJECT  —  what js/core.js reads
   ========================================================================== */
export default {
  id: "earth",
  name: "Earth",
  role: "me + philosophy",
  title: profile.name,
  kicker: `${profile.location} · ${profile.program}`,
  tagline: profile.statement,
  // Caveat = the handwriting used for his answers; Tiro Devanagari = the Sanskrit verse.
  fonts: "https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Tiro+Devanagari+Sanskrit&display=swap",
  radius: 10,
  tilt: 0, // the globe is oriented by LOOK.homeView instead (see BUILD)
  autoRotate: 0, // Earth doesn't spin on its own: the tree should stay under the name
  // How far below center the planet sits (share of screen height). Phones get a bit less.
  get homeShift() {
    return window.innerWidth < 760 ? 0.14 : 0.15;
  },
  theme: {
    accent: "#f2b84b", // lantern gold: nav dot, marker dots, focus rings
    sky: "#dfe8ff", // a faintly cool tint over the stars
  },

  /* ========================================================================
     5. BUILD
     ======================================================================== */
  build(ctx) {
    const R = this.radius;
    const detail = ctx.detail;
    const noise = makeNoise(5);
    const uniforms = { uTime: { value: 0 } }; // shared clock for the shader effects

    const group = new THREE.Group(); // turns when the visitor drags
    const orbit = new THREE.Group(); // does not turn: atmosphere + moon

    // --- Orientation -------------------------------------------------------
    // Everything on the planet lives in `globe`, which is turned so that
    // LOOK.homeView faces the camera and the tree stands (almost) straight up.
    const globe = new THREE.Group();
    group.add(globe);
    const treeDir = latLon(LOOK.tree.lat, LOOK.tree.lon);
    {
      const facing = latLon(LOOK.homeView.lat, LOOK.homeView.lon);
      const east = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), facing).normalize();
      const north = new THREE.Vector3().crossVectors(facing, east);
      const from = new THREE.Matrix4().makeBasis(east, north, facing);
      const screenRight = new THREE.Vector3(1, 0, 0);
      const screenUp = new THREE.Vector3().crossVectors(VIEW_DIR, screenRight);
      const to = new THREE.Matrix4().makeBasis(screenRight, screenUp, VIEW_DIR);
      globe.quaternion.setFromRotationMatrix(to.multiply(from.transpose()));
      // Roll around the line of sight until the tree leans by `treeLean` degrees.
      const t = treeDir.clone().applyQuaternion(globe.quaternion);
      const leanNow = Math.atan2(t.dot(screenRight), t.dot(screenUp));
      const roll = new THREE.Quaternion().setFromAxisAngle(VIEW_DIR, leanNow - LOOK.homeView.treeLean / DEG);
      globe.quaternion.premultiply(roll);
    }
    const homeQuat = globe.quaternion.clone();
    const toLocal = homeQuat.clone().invert();
    // Handy directions, in the globe's own coordinates, as seen on the landing view.
    const towardViewer = VIEW_DIR.clone().applyQuaternion(toLocal);
    const sunLocal = SUN_DIR.clone().applyQuaternion(toLocal);

    // --- Surface -----------------------------------------------------------
    const cabinDir = latLon(LOOK.cabin.lat, LOOK.cabin.lon);
    const lighthouseDir = latLon(LOOK.lighthouse.lat, LOOK.lighthouse.lon);
    const surface = buildSurface({
      R, detail, noise, uniforms, treeDir, sunLocal,
      // Ground is kept flat (one cube above the sea) around things that stand on it.
      flatSites: [
        { dir: treeDir, degrees: 6.5 },
        { dir: cabinDir, degrees: 3 },
        { dir: lighthouseDir, degrees: 2.2, force: true },
      ],
    });
    globe.add(surface.mesh, surface.lights);
    const groundAt = (dir) => surface.mesh.userData.surfaceRadius(dir);

    // --- Sky things --------------------------------------------------------
    const clouds = buildClouds({ R, detail, treeDir });
    globe.add(clouds);
    orbit.add(atmosphere({ radius: R * 1.035, color: "#6fb4ff", intensity: 1.15, power: 2.3, thickness: 0.25 }));
    const moon = buildMoon(ctx);
    orbit.add(moon.pivot);

    // --- The tree ----------------------------------------------------------
    const tree = buildTree({ ctx, uniforms, groundRadius: groundAt(treeDir) });
    placeOnSurface(tree.group, treeDir, groundAt(treeDir) - tree.cube * 0.5);
    faceToward(tree.group, towardViewer); // the tree's open side looks at the visitor
    globe.add(tree.group);

    // --- Cabin + lighthouse --------------------------------------------------
    const cabin = buildCabin(ctx);
    placeOnSurface(cabin.group, cabinDir, groundAt(cabinDir) - LOOK.cabinCube * 0.5);
    faceToward(cabin.group, towardViewer);
    cabin.group.rotateY(-0.45); // a three-quarter view shows the roof and the lit window
    globe.add(cabin.group);

    const lighthouse = buildLighthouse(ctx);
    placeOnSurface(lighthouse.group, lighthouseDir, groundAt(lighthouseDir) - LOOK.lighthouseCube * 0.5);
    faceToward(lighthouse.group, towardViewer);
    globe.add(lighthouse.group);

    // --- Boats ---------------------------------------------------------------
    const boats = buildBoats(surface.mesh);
    globe.add(boats.group);

    // --- Hotspots ------------------------------------------------------------
    // The tree's label floats beside the canopy on the landing view; while the
    // panel is open the anchor moves to the middle of the tree so the camera
    // frames the whole thing (see renderPanel).
    const treeAnchor = new THREE.Object3D();
    tree.group.add(treeAnchor);
    stage.treeAnchor = treeAnchor;
    stage.treeAnchorHome.set(-tree.reach * 0.7, tree.height * 0.62, tree.reach * 0.35);
    stage.treeAnchorFocus.set(0, tree.height * (ctx.isMobile ? 0.8 : 0.5), 0); // phones: the sheet covers the bottom, so aim higher
    treeAnchor.position.copy(stage.treeAnchorHome);

    const cabinAnchor = new THREE.Object3D();
    cabinAnchor.position.set(0, cabin.height + 0.25, 0);
    cabin.group.add(cabinAnchor);

    const lighthouseAnchor = new THREE.Object3D();
    lighthouseAnchor.position.set(0, lighthouse.height + 0.3, 0);
    lighthouse.group.add(lighthouseAnchor);

    const phone = ctx.isMobile;
    const hotspots = [
      {
        id: "philosophy",
        // `hint` is an optional second line on the marker. Left out on purpose:
        // markers say what's inside, not what the scenery is called.
        label: "Philosophy",
        anchor: treeAnchor,
        object: tree.clickTarget,
        focusAngle: 58, // the tree stands tall on the horizon
        focusHeight: 1.0, // (the anchor is already in the middle of the tree)
        zoom: phone ? 0.72 : 0.58,
      },
      {
        id: "about",
        label: "About me",
        anchor: cabinAnchor,
        object: cabin.clickTarget,
        focusAngle: 50,
        focusHeight: 1.05,
        zoom: phone ? 0.36 : 0.34, // close in: the cabin is small
      },
      {
        id: "hello",
        label: "Say hello",
        anchor: lighthouseAnchor,
        object: lighthouse.clickTarget,
        focusAngle: 52,
        focusHeight: 1.08,
        zoom: phone ? 0.36 : 0.32,
      },
    ];

    // --- Every frame -----------------------------------------------------------
    const swayAxis = new THREE.Vector3(0, 1, 0);
    const swayQuat = new THREE.Quaternion();
    let swayAmount = 1;
    const still = ctx.reducedMotion;

    function update(dt, time, state) {
      // The clock that drives sea shimmer, leaf flutter and city-light twinkle.
      uniforms.uTime.value = still ? 0 : time;
      if (still) return;

      clouds.rotation.y += dt * LOOK.cloudSpeed;
      moon.update(time);

      // The rest only matters while you're actually at Earth.
      if (!state.active) return;

      // A slow rocking about Earth's own axis. It eases off while a panel is open.
      swayAmount += ((state.panelOpen ? 0 : 1) - swayAmount) * Math.min(1, dt * 1.5);
      swayQuat.setFromAxisAngle(swayAxis, (Math.sin(time * 0.13) * LOOK.swayDegrees * swayAmount) / DEG);
      globe.quaternion.copy(homeQuat).multiply(swayQuat);

      tree.update(dt, time, state.hotspot === "philosophy" ? stage.activeBook : -1);
      cabin.update(time);
      lighthouse.update(time);
      boats.update(time);
    }

    return { group, orbit, hotspots, update };
  },

  /* ========================================================================
     10. PANELS (dispatcher — the panels themselves are at the bottom of the file)
     ======================================================================== */
  renderPanel(hotspotId, body, ctx) {
    if (hotspotId === "philosophy") return philosophyPanel(body, ctx);
    if (hotspotId === "about") return aboutPanel(body, ctx);
    if (hotspotId === "hello") return helloPanel(body, ctx);
    return null;
  },
};

/* ==========================================================================
   6. SURFACE  —  land, sea, ice, shimmer, city lights
   ========================================================================== */
function buildSurface({ R, detail, noise, uniforms, treeDir, sunLocal, flatSites }) {
  const { noise3, fbm } = noise;
  const seaDistance = coastDistance();
  const sites = flatSites.map((s) => ({ ...s, cos: Math.cos(s.degrees / DEG) }));

  // Everything we need to know about one spot on the globe. (One shared object, reused.)
  const spot = { biome: ".", lat: 0, lon: 0, tone: 0, hill: 0 };
  function read(dir) {
    const lat = Math.asin(clamp(dir.y, -1, 1)) * DEG;
    const lon = Math.atan2(dir.x, dir.z) * DEG;
    // Wobble the lookup a little so coastlines aren't straight map-cell edges.
    const wx = noise3(dir.x * 11 + 3.1, dir.y * 11, dir.z * 11) * LOOK.coastWobble;
    const wy = noise3(dir.x * 11, dir.y * 11 + 7.7, dir.z * 11) * LOOK.coastWobble;
    spot.lat = lat;
    spot.lon = lon;
    spot.biome = cellAt(lat + wy, lon + wx / Math.max(0.35, Math.cos(lat / DEG)));
    spot.tone = noise3(dir.x * 6.5, dir.y * 6.5, dir.z * 6.5); // slow color variation, -1..1
    spot.hill = fbm(dir.x * 9 + 20, dir.y * 9, dir.z * 9, 3); // bumps, -1..1
    for (const site of sites) if (site.force && dir.dot(site.dir) > site.cos) spot.biome = spot.biome === "." ? "g" : spot.biome;
    return spot;
  }

  // Height in cubes above sea level: sea 0, plains 1, hills 2, mountains 2-4.
  function heightAt(dir) {
    const s = read(dir);
    if (s.biome === ".") return 0;
    for (const site of sites) if (dir.dot(site.dir) > site.cos) return 1;
    if (s.biome === "M") return s.hill > 0 ? 4 : 3;
    if (s.biome === "m") return s.hill > 0.1 ? 3 : 2;
    if (s.biome === "i") return s.hill > 0.1 ? 2 : 1;
    return s.hill > 0.34 ? 2 : 1;
  }

  const out = new THREE.Color();
  const waterFlags = []; // 1 for sea cubes, 0 for everything else (same order as the cubes)
  const shadowCos = Math.cos(15 / DEG);
  // The tree's shadow falls a little away from the sun.
  const shadowDir = treeDir.clone().multiplyScalar(1.0).addScaledVector(sunLocal, -0.1).normalize();

  function colorAt({ dir, depth, top }) {
    const s = read(dir);
    const mixAmount = s.tone * 0.5 + 0.5; // 0..1
    let water = 0;

    if (s.biome === ".") {
      // SEA: turquoise shallows -> navy depths, greyer toward the poles, pack ice at the top.
      const far = clamp((seaDistance(s.lat, s.lon) - 0.75) / 5.5 + s.tone * 0.08, 0, 0.999) * (SEA.length - 1);
      const i = Math.floor(far);
      out.copy(SEA[i]).lerp(SEA[i + 1], far - i);
      const cold = smooth(Math.abs(s.lat), 52, 72);
      out.lerp(SEA_COLD, cold * 0.75);
      water = 1;
      const iceLine = s.lat > 0 ? 77 + s.hill * 9 : 200;
      const floe = s.lat < -60 && seaDistance(s.lat, s.lon) < 1.6 && s.hill > 0.12;
      if (s.lat > iceLine || floe) { out.copy(SEA_ICE); water = 0; }
    } else if (!top) {
      // The sides of hills and mountains: rock up high, brown soil lower down.
      out.copy(s.biome === "m" || s.biome === "M" ? ROCK : s.biome === "i" ? BIOME.i[0] : SOIL);
    } else {
      const shades = BIOME[s.biome] || BIOME.f;
      const a = mixAmount * (shades.length - 1);
      const i = Math.min(shades.length - 2, Math.floor(a));
      out.copy(shades[i]).lerp(shades[i + 1], a - i);
      // Snow dusts the tundra and high mountains in patches.
      if (s.biome === "t" && s.hill < 0.05) out.copy(BIOME.t[0]).lerp(BIOME.t[1], mixAmount);
      if (s.biome === "m" && Math.abs(s.lat) > 44 && s.hill > 0.1) out.copy(BIOME.M[0]);
      if (s.biome === "b" && s.lat > 61 && s.hill > 0.22) out.copy(BIOME.t[2]);
      // A rim of sand where warm land meets the sea.
      const shore = seaDistance(s.lat, s.lon);
      if (shore > 0.3 && Math.abs(s.lat) < 38 && "dsgrfj".includes(s.biome)) out.lerp(SAND, s.biome === "j" || s.biome === "f" ? 0.45 : 0.75);
    }

    // A soft pool of shade under the great tree.
    const under = dir.dot(shadowDir);
    if (under > shadowCos) out.multiplyScalar(1 - 0.34 * smooth(under, shadowCos, Math.cos(5 / DEG)));

    waterFlags.push(water);
    return out;
  }

  // The sea is a little glossy and twinkles; land is matte. One material does both,
  // told apart by a per-cube "aWater" flag (see the shader edits below).
  const material = voxelMaterial({ roughness: 0.9 });
  material.customProgramCacheKey = () => "earth-surface";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSunDir = { value: SUN_DIR.clone() };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float aWater;
        uniform float uTime;
        varying float vWater; varying float vTwinkle; varying vec3 vSphereNormal;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vWater = aWater;
        #ifdef USE_INSTANCING
          vec3 cubeCenter = instanceMatrix[3].xyz;
        #else
          vec3 cubeCenter = position;
        #endif
        // The direction straight "up" from the planet at this cube (for the sun's glint).
        vSphereNormal = normalize(normalMatrix * normalize(cubeCenter));
        // Each cube gets its own rhythm so the sea twinkles instead of pulsing.
        float seed = fract(sin(dot(cubeCenter, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vTwinkle = sin(uTime * (0.45 + seed * 1.3) + seed * 6.2831);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 uSunDir;
        varying float vWater; varying float vTwinkle; varying vec3 vSphereNormal;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.rgb *= 1.0 + vWater * vTwinkle * 0.075;`) // 0.075 = how much sea cubes breathe
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec3 sunView = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
          vec3 eye = normalize(vViewPosition);
          vec3 up = normalize(vSphereNormal);
          // The sun's reflection on the water: a soft patch that sparkles cube by cube.
          float glint = pow(max(dot(reflect(-sunView, up), eye), 0.0), 12.0); // bigger number = smaller patch
          float sparkle = smoothstep(0.35, 1.0, vTwinkle);
          totalEmissiveRadiance += vWater * vec3(1.0, 0.92, 0.76) * glint * (0.05 + 0.4 * sparkle); // the two numbers = steady glow + sparkle
          // Now and then a whitecap, on the day side only.
          totalEmissiveRadiance += vWater * vec3(0.55, 0.75, 0.85) * smoothstep(0.965, 1.0, vTwinkle) * 0.22 * max(dot(up, sunView), 0.0);
        }`);
  };

  const mesh = voxelSphere({
    radius: R,
    voxels: Math.round(LOOK.voxels * detail),
    heightAt,
    minHeight: 0,
    maxHeight: 4,
    colorAt,
    jitter: 0.045,
    seed: 4,
    material,
  });
  mesh.geometry.setAttribute("aWater", new THREE.InstancedBufferAttribute(new Float32Array(waterFlags), 1));

  return { mesh, lights: buildCityLights(mesh, uniforms) };
}

/* City lights: tiny warm cubes that only show on the night side. --------------- */
const CITIES = [
  // India + neighbors
  [28.6, 77.2], [19, 72.8], [13, 77.6], [13.1, 80.3], [22.6, 88.4], [17.4, 78.5], [24.9, 67], [31.5, 74.3], [23.8, 90.4], [6.9, 79.9], [26.9, 80.9], [23, 72.6],
  // East + South-East Asia, Australia
  [13.8, 100.5], [1.4, 103.8], [-6.2, 106.8], [14.6, 121], [22.3, 114.2], [31.2, 121.5], [39.9, 116.4], [37.6, 127], [35.7, 139.7], [34.7, 135.5], [30.7, 104], [21, 105.8], [25, 121.5],
  [-33.9, 151.2], [-37.8, 145], [-32, 115.9], [-27.5, 153], [-34.9, 138.6], [-36.8, 174.8],
  // Middle East, Africa
  [25.2, 55.3], [24.7, 46.7], [35.7, 51.4], [41, 29], [30, 31.2], [6.5, 3.4], [-1.3, 36.8], [-26.2, 28], [-33.9, 18.4], [-4.3, 15.3], [9, 38.7], [33.6, -7.6], [-6.8, 39.3], [5.6, -0.2], [15.6, 32.5], [-8.8, 13.2], [-18.9, 47.5],
  // Europe + Russia
  [55.8, 37.6], [51.5, -0.1], [48.9, 2.35], [40.4, -3.7], [41.9, 12.5], [52.5, 13.4], [59.3, 18], [50.4, 30.5], [55, 83], [41.3, 69.3],
  // The Americas
  [40.7, -74], [41.9, -87.6], [43.7, -79.4], [34, -118.2], [37.8, -122.4], [47.6, -122.3], [29.8, -95.4], [25.8, -80.2], [33.7, -84.4], [39.7, -105], [19.4, -99.1],
  [4.7, -74.1], [-12, -77], [-23.5, -46.6], [-22.9, -43.2], [-34.6, -58.4], [-33.4, -70.7], [10.5, -66.9],
];

function buildCityLights(surfaceMesh, uniforms) {
  const size = surfaceMesh.userData.voxelSize * 0.42;
  const rand = mulberry32(31);
  const spots = [];
  CITIES.forEach(([lat, lon]) => {
    // Each city is a small cluster of 2-3 lights.
    const count = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      const dir = latLon(lat + (rand() - 0.5) * 2.4, lon + (rand() - 0.5) * 2.4);
      spots.push(dir.multiplyScalar(surfaceMesh.userData.surfaceRadius(dir) + size * 0.3));
    }
  });

  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uSunDir: { value: SUN_DIR.clone() } },
    vertexShader: `
      uniform vec3 uSunDir; uniform float uTime;
      varying float vGlow;
      void main() {
        vec3 center = instanceMatrix[3].xyz;
        // How far into the night this city is (0 in daylight, 1 well after dusk).
        vec3 upWorld = normalize(mat3(modelMatrix) * center);
        float night = smoothstep(0.12, -0.12, dot(upWorld, uSunDir));
        float seed = fract(sin(dot(center, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vGlow = night * (0.8 + 0.2 * sin(uTime * (1.0 + seed * 2.0) + seed * 40.0));
        // In daylight the cube shrinks to nothing, so it costs nothing to draw.
        vec4 local = instanceMatrix * vec4(position * night, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * local;
      }`,
    fragmentShader: `
      varying float vGlow;
      void main() {
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * 2.6 * vGlow, 1.0); // 2.6 = brightness (above 1 blooms)
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), material, spots.length);
  const m = new THREE.Matrix4();
  spots.forEach((p, i) => lights.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
  lights.instanceMatrix.needsUpdate = true;
  lights.frustumCulled = false;
  return lights;
}

/* ==========================================================================
   7. SKY THINGS  —  clouds and the moon
   ========================================================================== */

/** A thin shell of white cubes with most of them missing. It turns slowly on Earth's axis. */
function buildClouds({ R, detail, treeDir }) {
  const { fbm } = makeNoise(21);
  const clearing = Math.cos(LOOK.cloudClearing / DEG);
  const windowDir = latLon(LOOK.cloudWindow[0], LOOK.cloudWindow[1]);
  const windowCos = Math.cos(LOOK.cloudWindow[2] / DEG);
  // fbm is roughly bell-shaped around 0, so this threshold leaves about `cloudCover` of it.
  const threshold = 0.3 - LOOK.cloudCover * 0.75;
  const white = new THREE.Color("#ffffff"), grey = new THREE.Color("#d9e4f2");
  const out = new THREE.Color();
  const clouds = voxelSphere({
    radius: R * 1.075,
    voxels: Math.round(29 * detail),
    jitter: 0.02,
    seed: 9,
    material: voxelMaterial({ roughness: 1, emissive: "#8fa6c8", emissiveIntensity: 0.12 }),
    colorAt: ({ dir, top }) => {
      if (!top) return null;
      if (dir.dot(treeDir) > clearing) return null; // keep the sky open over the tree
      if (dir.dot(windowDir) > windowCos) return null; // ...and over Africa, to begin with
      // Stretched east-west so the clouds form streaks along the latitudes.
      const n = fbm(dir.x * 3.1 + 5, dir.y * 7.5, dir.z * 3.1, 4);
      const band = 0.07 * Math.cos(dir.y * 9.5); // a few belts where clouds gather
      if (n + band < threshold) return null;
      return out.copy(grey).lerp(white, clamp((n + band - threshold) * 6, 0, 1));
    },
  });
  return clouds;
}

/** A small grey moon on a tilted orbit. Returns { pivot, update(time) }. */
function buildMoon(ctx) {
  const { noise3 } = makeNoise(77);
  const phone = ctx.isMobile;
  const light = new THREE.Color("#c9c5bd"), dark = new THREE.Color("#8f8b86");
  const out = new THREE.Color();
  const moon = voxelSphere({
    radius: LOOK.moon.radius * (phone ? 0.85 : 1),
    voxels: 6,
    jitter: 0.05,
    seed: 2,
    heightAt: (d) => (noise3(d.x * 2.2, d.y * 2.2, d.z * 2.2) < -0.32 ? -1 : 0), // craters
    minHeight: -1,
    colorAt: ({ dir, height }) => out.copy(light).lerp(dark, clamp((height < 0 ? 0.7 : 0) + noise3(dir.x * 1.6 + 9, dir.y * 1.6, dir.z * 1.6) * 0.9 + 0.25, 0, 1)),
  });
  // pivot = the tilt of the orbit; arm = the thing that goes round.
  const pivot = new THREE.Group();
  pivot.rotation.set(0.1, 0, phone ? -0.5 : 0.34); // on wide screens the right-hand side of the orbit is the high side
  const arm = new THREE.Group();
  pivot.add(arm);
  moon.position.set(phone ? 13 : LOOK.moon.distance, 0, 0);
  arm.add(moon);
  const startAngle = phone ? -0.95 : 0.5; // where on its orbit the moon is when the page opens
  arm.rotation.y = startAngle;
  return {
    pivot,
    update(time) {
      arm.rotation.y = startAngle + (time / LOOK.moon.period) * Math.PI * 2;
      moon.rotation.y = time * 0.05;
    },
  };
}

/* ==========================================================================
   8. THE TREE
   An ashvattha / banyan: a fluted trunk on buttress roots, limbs that reach
   out and up, rounded clouds of leaves, thin roots hanging from the limbs
   (some reach the ground and become pillars), and one glowing lantern per book.

   growTree() decides which cubes exist, on a 3D grid measured in "tree cubes".
   +Y is up, +Z is the side that faces the visitor on the landing view.
   ========================================================================== */
const LEAF_COLORS = {
  deep: new THREE.Color("#164f2a"), // shaded undersides
  mid: new THREE.Color("#2f8a3c"),
  light: new THREE.Color("#72c248"), // sunlit tops
  lime: new THREE.Color("#b9e25c"),
  gold: new THREE.Color("#f2c84e"), // a few turning leaves
  copper: new THREE.Color("#e58d6c"), // young fig leaves come in coppery pink
};
const BARK = hex(["#4f3626", "#6a4934", "#805b40"]);
const ROOT_COLORS = hex(["#8a6c52", "#a58565", "#bb9c78"]);

function growTree({ k, rand, noise, groundAt }) {
  const WOOD = 0, ROOT = 1, LEAF = 2; // lower number wins when two things want the same cube
  const cells = new Map();
  const keyOf = (x, y, z) => x + 256 + (y + 256) * 512 + (z + 256) * 262144;
  const put = (x, y, z, kind, tag = 0) => {
    const key = keyOf(x, y, z);
    const old = cells.get(key);
    if (!old || kind < old.kind) cells.set(key, { x, y, z, kind, tag });
  };
  const kindAt = (x, y, z) => cells.get(keyOf(x, y, z))?.kind;
  const u = (n) => n * k; // sizes below are written for k = 1 and scaled for phones

  /** A rounded blob of cubes (a ball stretched to rx, ry, rz). `rough` makes its edge lumpy. */
  const blob = (cx, cy, cz, rx, ry, rz, kind, tag, rough = 0) => {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++)
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
        for (let z = Math.floor(cz - rz - 1); z <= Math.ceil(cz + rz + 1); z++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
          const limit = rough ? 1 + rough * noise.noise3(x * 0.21 + 50, y * 0.21, z * 0.21) : 1;
          if (d <= limit) put(x, y, z, kind, tag);
        }
  };

  // ---- Trunk: a fluted column that flares into buttress roots at the ground ----
  const TRUNK_H = u(17); // height where the upper limbs leave the trunk
  const LEADER = u(9); // the trunk carries on this much higher, into the crown
  const centerAt = (y) => [Math.sin(y * 0.13 / k) * u(0.9), Math.cos(y * 0.11 / k) * u(0.7) - u(1.1)];
  for (let y = Math.round(-u(5)); y <= TRUNK_H + LEADER; y++) {
    const t = y / TRUNK_H;
    const radius = y <= TRUNK_H ? THREE.MathUtils.lerp(u(3.5), u(2.4), clamp(t, 0, 1)) : THREE.MathUtils.lerp(u(2.4), u(0.9), (y - TRUNK_H) / LEADER);
    const [cx, cz] = centerAt(y);
    const above = Math.max(0, y) / k;
    const span = Math.ceil(radius + u(7));
    for (let x = -span; x <= span; x++)
      for (let z = -span; z <= span; z++) {
        const dx = x - cx, dz = z - cz;
        const angle = Math.atan2(dz, dx);
        const dist = Math.hypot(dx, dz);
        // Flutes: the trunk looks like several stems grown together.
        const flute = 1 + 0.17 * Math.sin(angle * 5 + y * 0.33 / k) + 0.08 * Math.sin(angle * 9 - y * 0.2 / k);
        // Buttresses: three big fins and three small ones, fading out with height.
        const big = u(4.6) * Math.exp(-above / 2.4) * Math.pow(Math.max(0, Math.cos(angle * 1.5 + 0.5)), 10);
        const small = u(2.4) * Math.exp(-above / 1.7) * Math.pow(Math.max(0, Math.cos(angle * 1.5 + 0.5 + Math.PI / 2)), 8);
        if (dist <= radius * flute + big + small) put(x, y, z, WOOD, 0);
      }
  }

  // ---- Limbs and leaf pads --------------------------------------------------------
  // The canopy is three tiers of flat "pads" of leaves, like a cloud-pruned bonsai:
  //   LOW   long limbs that sweep out wide (none on the side facing the visitor,
  //         so you can see in under the canopy to the trunk and the lanterns)
  //   MID   shorter limbs that climb higher, set between the low ones
  //   CROWN the top of the trunk
  // az = compass direction in degrees (90 = toward the visitor), len = reach,
  // y0 = height it leaves the trunk, rise = how much higher its tip ends up,
  // pad = half-width of its pad of leaves.
  const LOW = [
    { az: 8, len: 14, y0: 12, rise: 5.5, pad: 6.2, pillar: true },
    { az: 162, len: 13.5, y0: 13, rise: 5, pad: 6, pillar: true },
    { az: 204, len: 15, y0: 11.5, rise: 6.5, pad: 6.4, pillar: true },
    { az: 248, len: 13, y0: 13.5, rise: 5.5, pad: 5.8, pillar: false },
    { az: 292, len: 14.5, y0: 12, rise: 6, pad: 6.2, pillar: true },
    { az: 334, len: 12.5, y0: 13.5, rise: 5, pad: 5.6, pillar: false },
  ];
  const MID = [
    { az: 48, len: 8.5, y0: 17, rise: 6.5, pad: 5 },
    { az: 128, len: 8, y0: 17.5, rise: 7, pad: 4.8 },
    { az: 186, len: 9, y0: 16.5, rise: 6.5, pad: 5.2 },
    { az: 270, len: 9.5, y0: 17, rise: 7, pad: 5.4 },
    { az: 350, len: 8.5, y0: 17.5, rise: 6.5, pad: 5 },
  ];
  const pads = [null]; // pads[tag] = { y, thick } so each pad can be shaded top-to-bottom
  const drops = []; // places a root hangs down from: { x, y, z, toGround }

  /** One limb: a tube of wood from `start`, heading `az`, curving upward. Returns its tip. */
  const limb = (start, az, len, rise, r0, r1) => {
    const a = az / DEG;
    const steps = Math.ceil(len * 2.2);
    const bend = (rand() - 0.5) * 0.5;
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const turn = a + bend * t * t;
      const p = [
        start[0] + Math.cos(turn) * len * t,
        start[1] + (rise * Math.sin(t * Math.PI * 0.6)) / Math.sin(Math.PI * 0.6),
        start[2] + Math.sin(turn) * len * t,
      ];
      const r = THREE.MathUtils.lerp(r0, r1, t);
      blob(p[0], p[1], p[2], r, r, r, WOOD, 0);
      points.push(p);
    }
    return points;
  };
  /** A flat, lumpy pad of leaves centered on (x, y, z). */
  const pad = (x, y, z, wide, thick) => {
    pads.push({ y, thick, tint: rand() - 0.5 }); // tint: each pad leans a little bluer or yellower
    blob(x, y, z, wide, thick, wide, LEAF, pads.length - 1, 0.3);
  };

  LOW.forEach((spec) => {
    const [cx, cz] = centerAt(u(spec.y0));
    const points = limb([cx, u(spec.y0), cz], spec.az, u(spec.len), u(spec.rise), u(1.9), u(0.8));
    const tip = points[points.length - 1];
    pad(tip[0], tip[1] + u(1.4), tip[2], u(spec.pad), u(2.5));
    // A smaller pad on a side twig, so the outline isn't a perfect wheel.
    const side = spec.az + (rand() < 0.5 ? -1 : 1) * (38 + rand() * 14);
    const from = points[Math.round(points.length * 0.55)];
    const twig = limb(from, side, u(6.5), u(2.5), u(1), u(0.6));
    const end = twig[twig.length - 1];
    pad(end[0], end[1] + u(1.2), end[2], u(spec.pad * 0.66), u(2));
    // Roots: a pillar from far out on the limb, a loose strand nearer the trunk.
    const far = points[Math.round(points.length * 0.8)];
    if (spec.pillar) drops.push({ x: far[0], y: far[1], z: far[2], toGround: true });
    const near = points[Math.round(points.length * 0.5)];
    drops.push({ x: near[0], y: near[1], z: near[2], toGround: false });
  });
  MID.forEach((spec) => {
    const [cx, cz] = centerAt(u(spec.y0));
    const points = limb([cx, u(spec.y0), cz], spec.az, u(spec.len), u(spec.rise), u(1.5), u(0.7));
    const tip = points[points.length - 1];
    pad(tip[0], tip[1] + u(1.4), tip[2], u(spec.pad), u(2.4));
  });
  // The crown: one pad on top of the trunk and two smaller ones leaning off it.
  const [topX, topZ] = centerAt(TRUNK_H + LEADER);
  pad(topX, TRUNK_H + LEADER + u(1.8), topZ, u(5.6), u(2.8));
  pad(topX + u(3.8), TRUNK_H + LEADER - u(1.2), topZ - u(3.4), u(3.9), u(2));
  pad(topX - u(4.2), TRUNK_H + LEADER - u(1.6), topZ + u(1.5), u(3.7), u(2));

  // ---- Roots ---------------------------------------------------------------------
  // Pillar roots drop from the limbs all the way down; the others stop short and just hang.
  drops.forEach((d) => {
    const x0 = Math.round(d.x), z0 = Math.round(d.z);
    const ground = Math.floor(groundAt(x0, z0)) - Math.round(u(3)); // sink in a little: the ground is bumpy
    const bottom = d.toGround ? ground : Math.round(d.y - u(3 + rand() * 5));
    const phase = rand() * 6;
    for (let y = Math.round(d.y); y >= bottom; y--) {
      const wiggle = Math.round(Math.sin(y * 0.28 / k + phase) * 0.7);
      put(x0 + wiggle, y, z0, ROOT, d.toGround ? 1 : 2);
      // Pillars thicken where they meet the ground.
      if (d.toGround && y < ground + u(6)) { put(x0 + wiggle + 1, y, z0, ROOT, 1); put(x0 + wiggle, y, z0 + 1, ROOT, 1); }
    }
  });
  // Thin aerial roots hanging under the leaves, all around.
  const strands = Math.round(30 * k);
  for (let i = 0; i < strands; i++) {
    const a = rand() * Math.PI * 2, far = u(5 + rand() * 13);
    const x = Math.round(Math.cos(a) * far), z = Math.round(Math.sin(a) * far);
    // Find the underside of the canopy in this column.
    let y = Math.round(u(10));
    while (y < TRUNK_H + LEADER + u(8) && kindAt(x, y, z) === undefined) y++;
    if (kindAt(x, y, z) !== LEAF) continue;
    const length = Math.round(u(1.5 + rand() * 4.5));
    for (let j = 1; j <= length; j++) put(x, y - j, z, ROOT, 2);
  }
  // Surface roots snaking away from the buttresses along the ground.
  for (let i = 0; i < 6; i++) {
    let a = (i / 6) * Math.PI * 2 + 0.3 + rand() * 0.5;
    let x = Math.cos(a) * u(4), z = Math.sin(a) * u(4);
    for (let s = 0; s < u(8); s++) {
      a += (rand() - 0.5) * 0.7;
      x += Math.cos(a);
      z += Math.sin(a);
      const y = Math.round(groundAt(x, z));
      put(Math.round(x), y, Math.round(z), WOOD, 0);
      put(Math.round(x), y - 1, Math.round(z), WOOD, 0);
    }
  }

  // ---- Turn the grid into two lists of cubes (wood, leaves), keeping only the outside ----
  const wood = [], leaves = [];
  let leafLow = Infinity, leafHigh = -Infinity, reach = 0, top = 0;
  cells.forEach((c) => {
    if (c.kind === LEAF) { leafLow = Math.min(leafLow, c.y); leafHigh = Math.max(leafHigh, c.y); }
    reach = Math.max(reach, Math.hypot(c.x, c.z));
    top = Math.max(top, c.y);
  });
  const NEIGHBORS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const shade = new THREE.Color();
  cells.forEach((c) => {
    const around = NEIGHBORS.map(([dx, dy, dz]) => kindAt(c.x + dx, c.y + dy, c.z + dz));
    if (c.kind === LEAF) {
      if (!around.some((n) => n === undefined)) return; // buried inside the pad
      const padInfo = pads[c.tag];
      const local = clamp((c.y - padInfo.y) / padInfo.thick, -1, 1) * 0.5 + 0.5; // 0 = bottom of its pad, 1 = top
      const tier = (c.y - leafLow) / (leafHigh - leafLow); // 0 = lowest leaves on the tree, 1 = highest
      const n = noise.noise3(c.x * 0.19, c.y * 0.19, c.z * 0.19) * 0.5 + 0.5;
      const open = around[2] === undefined; // nothing above: this cube sees the sky
      const underside = around[3] === undefined && !open;
      if (open) shade.copy(LEAF_COLORS.mid).lerp(LEAF_COLORS.light, clamp(0.35 + n * 0.5 + tier * 0.3, 0, 1));
      else shade.copy(LEAF_COLORS.deep).lerp(LEAF_COLORS.mid, clamp(local * 0.9 + n * 0.35, 0, 1));
      if (underside) shade.copy(LEAF_COLORS.deep).multiplyScalar(0.72 + n * 0.2);
      shade.offsetHSL(padInfo.tint * 0.045, 0, padInfo.tint * 0.035);
      // A scatter of lime, gold and coppery leaves on the sunlit side.
      const roll = rand();
      if (open && roll < 0.04) shade.copy(LEAF_COLORS.gold);
      else if (open && roll < 0.065) shade.copy(LEAF_COLORS.copper);
      else if (open && roll < 0.2) shade.lerp(LEAF_COLORS.lime, 0.65);
      leaves.push([c.x, c.y, c.z, shade.getHex()]);
    } else {
      if (!around.some((n) => n === undefined || n === LEAF)) return;
      if (c.kind === ROOT) wood.push([c.x, c.y, c.z, ROOT_COLORS[c.tag === 1 ? 0 : 1 + Math.floor(rand() * 2)].getHex()]);
      else {
        // Bark: darker in the grooves, lighter on the ridges, darker again under the canopy.
        const n = noise.noise3(c.x * 0.4, c.y * 0.12, c.z * 0.4);
        const i = n < -0.15 ? 0 : n < 0.25 ? 1 : 2;
        shade.copy(BARK[i]);
        if (c.y > TRUNK_H * 0.75) shade.multiplyScalar(0.82);
        wood.push([c.x, c.y, c.z, shade.getHex()]);
      }
    }
  });

  /** The lowest leaf or branch cube above (x, z): where a lantern's thread is tied. */
  const undersideAt = (x, z) => {
    for (let y = Math.round(u(11)); y < top; y++) if (kindAt(x, y, z) !== undefined) return y;
    return null;
  };

  return { wood, leaves, reach, top, leafLow, trunkHeight: TRUNK_H, undersideAt };
}

function buildTree({ ctx, uniforms, groundRadius }) {
  // Phones get a slightly coarser tree: the same size, built from fewer, bigger cubes.
  const k = ctx.detail * LOOK.treeScale; // how many cubes a "1" in growTree() is
  const cube = (LOOK.treeCube / ctx.detail) * (ctx.isMobile ? 0.9 : 1); // (and 10% smaller, to clear the title)
  const rand = mulberry32(12);
  const noise = makeNoise(8);
  // The planet curves away under the tree: this is how far the ground has dropped
  // (in tree cubes) at a spot x, z cubes from the trunk.
  const Rc = groundRadius / cube;
  const groundAt = (x, z) => Math.sqrt(Math.max(1, Rc * Rc - x * x - z * z)) - Rc;

  const grown = growTree({ k, rand, noise, groundAt });
  const group = new THREE.Group();

  const wood = voxelModel(grown.wood, { size: cube, jitter: 0.07, seed: 3 });

  // Leaves flutter: each cube bobs a hair on its own rhythm (done on the graphics card).
  const leafMaterial = voxelMaterial({ roughness: 0.82 });
  leafMaterial.customProgramCacheKey = () => "earth-leaves";
  leafMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        uniform float uTime;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 leafAt = instanceMatrix[3].xyz;
          float gust = sin(uTime * 0.7 + leafAt.x * 0.9 + leafAt.z * 0.6);
          transformed.y += sin(uTime * 1.7 + leafAt.x * 2.3 + leafAt.z * 1.9) * ${(cube * 0.16).toFixed(4)} * (0.6 + 0.4 * gust);
          transformed.x += gust * ${(cube * 0.12).toFixed(4)};
        #endif`);
  };
  const leaves = voxelModel(grown.leaves, { size: cube, jitter: 0.06, seed: 5, material: leafMaterial });
  group.add(wood, leaves);

  const height = grown.top * cube;
  const reach = grown.reach * cube;

  // ---- Lanterns: one per book, hung under the canopy on threads ------------------
  const bookCount = clamp(profile.books.length, 1, 12);
  const lanterns = [];
  const threadMaterial = new THREE.MeshStandardMaterial({ color: "#2c2118", roughness: 1 });
  for (let i = 0; i < bookCount; i++) {
    const color = new THREE.Color(LOOK.lanternColors[i % LOOK.lanternColors.length]);
    // Spread around the trunk, favoring the side that faces the visitor (angles near 90).
    const angle = (90 + (i - (bookCount - 1) / 2) * (250 / bookCount) + (rand() - 0.5) * 10) / DEG;
    const far = (6.2 + ((i * 3) % 5) * 1.7) * k;
    let x = Math.round(Math.cos(angle) * far), z = Math.round(Math.sin(angle) * far);
    let tie = grown.undersideAt(x, z);
    for (let tries = 0; tie === null && tries < 6; tries++) { x = Math.round(x * 0.8); z = Math.round(z * 0.8); tie = grown.undersideAt(x, z); }
    if (tie === null) tie = grown.trunkHeight;
    const drop = (3.2 + ((i * 5) % 4) * 1.25) * LOOK.treeCube; // length of the thread

    const hanger = new THREE.Group(); // swings from the point where the thread is tied
    hanger.position.set(x * cube, (tie + 0.5) * cube, z * cube);
    const thread = new THREE.Mesh(new THREE.BoxGeometry(0.035, drop, 0.035), threadMaterial);
    thread.position.y = -drop / 2;
    // The paper lantern: a small glowing block with a dark cap and a tassel.
    const s = LOOK.treeCube * 0.62;
    const glowMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.9, roughness: 0.6 });
    const body = voxelModel(fillBox([], [0, 0, 0], [1, 2, 1], "#ffffff"), { size: s, jitter: 0, material: glowMaterial });
    body.position.set(-s / 2, -drop - s * 3, -s / 2);
    const cap = voxelModel([[0, 3, 0, "#3a2a1c"], [1, 3, 0, "#3a2a1c"], [0, 3, 1, "#3a2a1c"], [1, 3, 1, "#3a2a1c"], [0, -1, 0, "#c9973a"]], { size: s, jitter: 0 });
    cap.position.copy(body.position);
    const halo = glowSprite(color, 1.5, 0.5);
    halo.position.set(0, -drop - s * 1.5, 0);
    hanger.add(thread, body, cap, halo);
    group.add(hanger);
    lanterns.push({ hanger, glowMaterial, halo, phase: rand() * 6.28, boost: 0 });
  }

  // ---- A pool of warm light under the canopy, and fireflies drifting through it ------
  const warmth = glowSprite("#ffb35a", reach * 1.9, 0.2);
  warmth.position.y = grown.trunkHeight * cube * 0.8;
  group.add(warmth);

  const FLIES = Math.round(22 * ctx.detail);
  const flyHome = [];
  for (let i = 0; i < FLIES; i++) {
    const a = rand() * Math.PI * 2, far = (0.25 + rand() * 0.6) * reach;
    flyHome.push({ x: Math.cos(a) * far, y: (0.25 + rand() * 0.5) * grown.trunkHeight * cube + 0.6, z: Math.sin(a) * far, phase: rand() * 20, speed: 0.3 + rand() * 0.5 });
  }
  const flyPositions = new Float32Array(FLIES * 3);
  const flyGeometry = new THREE.BufferGeometry();
  flyGeometry.setAttribute("position", new THREE.BufferAttribute(flyPositions, 3));
  const flies = new THREE.Points(flyGeometry, new THREE.PointsMaterial({
    map: glowSprite().material.map, color: "#ffe9a3", size: 0.2, sizeAttenuation: true,
    transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  flies.frustumCulled = false;
  group.add(flies);
  const placeFlies = (time) => {
    for (let i = 0; i < FLIES; i++) {
      const f = flyHome[i], t = time * f.speed + f.phase;
      flyPositions[i * 3] = f.x + Math.sin(t) * 0.5 + Math.sin(t * 0.37) * 0.4;
      flyPositions[i * 3 + 1] = f.y + Math.sin(t * 1.3) * 0.35;
      flyPositions[i * 3 + 2] = f.z + Math.cos(t * 0.8) * 0.5;
    }
    flyGeometry.attributes.position.needsUpdate = true;
  };
  placeFlies(0);

  // ---- Falling leaves: a handful of loose cubes that drift down and start over -----
  const fallCount = Math.round(LOOK.fallingLeaves * k);
  const fallColors = [LEAF_COLORS.light, LEAF_COLORS.lime, LEAF_COLORS.gold, LEAF_COLORS.copper, LEAF_COLORS.mid];
  const falling = new THREE.InstancedMesh(new THREE.BoxGeometry(cube * 0.5, cube * 0.16, cube * 0.5), voxelMaterial({ roughness: 0.8 }), fallCount);
  const fall = [];
  for (let i = 0; i < fallCount; i++) {
    const a = rand() * Math.PI * 2, far = (3 + rand() * 0.8 * grown.reach) * cube * 0.95;
    fall.push({
      x: Math.cos(a) * far, z: Math.sin(a) * far,
      top: (grown.leafLow + 1 + rand() * 4) * cube, // starts just inside the underside of the canopy
      bottom: groundAt(Math.cos(a) * far / cube, Math.sin(a) * far / cube) * cube + 0.3,
      seconds: 9 + rand() * 9, offset: rand(), sway: 0.25 + rand() * 0.45, spin: 1 + rand() * 2,
    });
    falling.setColorAt(i, fallColors[i % fallColors.length]);
  }
  falling.instanceColor.needsUpdate = true;
  falling.frustumCulled = false;
  group.add(falling);
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler();
  const placeLeaves = (time) => {
    for (let i = 0; i < fallCount; i++) {
      const f = fall[i];
      const t = (time / f.seconds + f.offset) % 1; // 0 = just let go, 1 = landed
      p.set(f.x + Math.sin(t * 9 + i) * f.sway + t * 0.5, f.top + (f.bottom - f.top) * t, f.z + Math.cos(t * 7 + i * 2) * f.sway);
      q.setFromEuler(e.set(t * f.spin * 7, i + t * 3, Math.sin(t * 11 + i) * 1.2));
      sc.setScalar(Math.min(1, t * 12, (1 - t) * 8)); // grow in at the top, shrink away at the ground
      falling.setMatrixAt(i, m.compose(p, q, sc));
    }
    falling.instanceMatrix.needsUpdate = true;
  };
  placeLeaves(0);

  // ---- Birds: pairs of white wings circling the crown ---------------------------------
  const BIRDS = LOOK.birds;
  const birds = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.17, 0.035, 0.09),
    new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#aab4c8", emissiveIntensity: 0.35, roughness: 1 }),
    BIRDS * 2,
  );
  birds.frustumCulled = false;
  group.add(birds);
  const turn = new THREE.Quaternion(), flapTurn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const AXIS_Y = new THREE.Vector3(0, 1, 0), AXIS_Z = new THREE.Vector3(0, 0, 1);
  const placeBirds = (time) => {
    for (let i = 0; i < BIRDS; i++) {
      const a = time * 0.32 + i * 0.33 + Math.sin(i * 7.1) * 0.5; // where on the circle (they fly as a loose flock)
      const wide = reach * (0.62 + 0.12 * Math.sin(i * 3.3 + time * 0.2));
      const y = height + 0.5 + Math.sin(a * 2 + i) * 0.35;
      const flap = Math.sin(time * 8 + i * 2.1) * 0.6;
      turn.setFromAxisAngle(AXIS_Y, -a);
      for (let wing = 0; wing < 2; wing++) {
        const side = wing ? 1 : -1;
        p.set(Math.cos(a) * (wide + side * 0.08), y + Math.abs(flap) * 0.03, Math.sin(a) * (wide + side * 0.08));
        q.copy(turn).multiply(flapTurn.setFromAxisAngle(AXIS_Z, side * flap));
        birds.setMatrixAt(i * 2 + wing, m.compose(p, q, one));
      }
    }
    birds.instanceMatrix.needsUpdate = true;
  };
  placeBirds(0);

  // ---- An invisible, simple shape to click on (much cheaper than testing every cube) ----
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const clickTarget = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), invisible);
  crown.scale.set(reach * 0.86, (grown.top - grown.leafLow) * cube * 0.52, reach * 0.86);
  crown.position.y = (grown.top + grown.leafLow) * cube * 0.5;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.3, grown.trunkHeight * cube, 8), invisible);
  stem.position.y = grown.trunkHeight * cube * 0.5;
  clickTarget.add(crown, stem);
  group.add(clickTarget);

  // The first few seconds after the page opens: the tree swells up out of the ground
  // and the lanterns come on one after another.
  // (Skipped for reduced motion, and for the screenshot tool's ?still=1.)
  const skipIntro = ctx.reducedMotion || new URLSearchParams(window.location.search).has("still");
  let bornAt = null;
  const easeOutBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

  function update(dt, time, activeBook) {
    if (bornAt === null) bornAt = skipIntro ? time - 10 : time;
    const age = time - bornAt;
    if (age < 3) group.scale.setScalar(0.62 + 0.38 * easeOutBack(clamp(age / 2.2, 0, 1)));
    else if (group.scale.x !== 1) group.scale.setScalar(1);

    placeLeaves(time);
    placeFlies(time);
    placeBirds(time);
    warmth.material.opacity = 0.18 + 0.04 * Math.sin(time * 0.8);
    lanterns.forEach((lantern, i) => {
      // A slow pendulum swing and a breathing glow; the lantern for the book being read flares.
      lantern.hanger.rotation.z = Math.sin(time * 0.9 + lantern.phase) * 0.07;
      lantern.hanger.rotation.x = Math.cos(time * 0.7 + lantern.phase * 1.7) * 0.05;
      lantern.boost += ((i === activeBook ? 1 : 0) - lantern.boost) * Math.min(1, dt * 5);
      const breathe = 0.5 + 0.5 * Math.sin(time * 1.3 + lantern.phase);
      const lit = smooth(age, 1.1 + i * 0.22, 1.7 + i * 0.22); // 0 = not lit yet, 1 = fully on
      lantern.glowMaterial.emissiveIntensity = (1.7 + breathe * 0.5 + lantern.boost * 3.2) * lit; // above ~1.5 it blooms
      lantern.halo.material.opacity = (0.42 + breathe * 0.14 + lantern.boost * 0.4) * lit;
      lantern.halo.scale.setScalar(1.5 + breathe * 0.15 + lantern.boost * 1.4);
    });
  }

  return { group, cube, height, reach, clickTarget, update };
}

/* ==========================================================================
   9. SMALL PROPS  —  cabin and lighthouse
   Each is a list of cubes (see fillBox / voxelModel in js/kit.js).
   +Y is up, +Z is the front.
   ========================================================================== */
const invisibleMaterial = new THREE.MeshBasicMaterial({ visible: false });

/** Small sailing boats, each going round and round its own patch of sea. */
function buildBoats(surfaceMesh) {
  const size = 0.1;
  const group = new THREE.Group();
  // One boat. The bow points toward -Z. From the landing view the boats in the middle of
  // the globe are seen from straight above, so the sail is a fat wedge across the hull
  // and a white wake trails behind: both read from overhead.
  const cubes = [];
  fillBox(cubes, [-1, 0, -3], [1, 0, 3], "#6a4934"); // hull
  fillBox(cubes, [-1, 1, -3], [-1, 1, 3], "#805b40"); // sides
  fillBox(cubes, [1, 1, -3], [1, 1, 3], "#805b40");
  cubes.push([0, 0, -4, "#6a4934"], [0, 1, -4, "#805b40"], [0, 1, 3, "#805b40"]);
  fillBox(cubes, [0, 1, 0], [0, 9, 0], "#4f3626"); // mast
  for (let y = 3; y <= 8; y++) {
    const half = y < 5 ? 3 : y < 7 ? 2 : 1; // the sail narrows toward the top
    fillBox(cubes, [-half, y, -1], [half, y, -1], "#fbf6ea");
    if (y < 7) fillBox(cubes, [-half + 1, y, -2], [half - 1, y, -2], "#f0e6d0"); // its belly, full of wind
  }
  cubes.push([0, 10, 0, "#d9482f"]); // pennant
  // The wake: a widening V of foam on the water behind.
  for (let i = 1; i <= 6; i++) {
    cubes.push([-Math.ceil(i / 2), -1, 3 + i * 2, "#dff1f5"], [Math.ceil(i / 2), -1, 3 + i * 2, "#dff1f5"]);
    if (i < 4) cubes.push([0, -1, 4 + i * 2, "#c9e6ee"]);
  }

  const up = new THREE.Vector3(0, 1, 0);
  const boats = LOOK.boats.map(([lat, lon], i) => {
    const center = latLon(lat, lon);
    const pivot = new THREE.Group(); // points at the middle of the boat's circle
    pivot.quaternion.setFromUnitVectors(up, center);
    const round = new THREE.Group(); // turns, carrying the boat around
    pivot.add(round);
    const boat = voxelModel(cubes, { size, jitter: 0.03, seed: 20 + i });
    const lap = (3.2 + (i % 3) * 1.1) / DEG; // radius of the circle, in degrees
    const seaLevel = surfaceMesh.userData.surfaceRadius(center); // (the middle of the circle is open sea)
    placeOnSurface(boat, new THREE.Vector3(Math.sin(lap), Math.cos(lap), 0), seaLevel + size * 0.4);
    round.add(boat);
    group.add(pivot);
    return { round, boat, tilt: boat.rotation.z, phase: i * 2.4, speed: 0.05 + (i % 2) * 0.02 };
  });

  return {
    group,
    update(time) {
      boats.forEach((b) => {
        b.round.rotation.y = b.phase + time * b.speed;
        b.boat.rotation.x = Math.sin(time * 1.1 + b.phase) * 0.09; // pitching on the swell
      });
    },
  };
}

/** A log cabin with a lit window and smoke from the chimney. */
function buildCabin(ctx) {
  const size = LOOK.cabinCube;
  const group = new THREE.Group();
  const cubes = [];
  fillBox(cubes, [-5, -4, -4], [5, 0, 4], "#8b8378"); // stone footing (sunk into the ground)
  for (let y = 1; y <= 4; y++) fillBox(cubes, [-4, y, -3], [4, y, 3], y % 2 ? "#7b5233" : "#8a5e3b"); // log walls, striped
  for (let i = 0; i <= 4; i++) fillBox(cubes, [-5, 5 + i, -4 + i], [5, 5 + i, 4 - i], i % 2 ? "#9c3d2b" : "#b24a33"); // gabled roof
  fillBox(cubes, [-4, 5, -3], [-4, 7, 3], "#7b5233"); // gable ends
  fillBox(cubes, [4, 5, -3], [4, 7, 3], "#7b5233");
  fillBox(cubes, [-3, 1, 4], [-2, 3, 4], "#4a2f1d"); // door
  fillBox(cubes, [3, 6, -1], [3, 10, -1], "#6f675d"); // chimney
  fillBox(cubes, [-6, 1, 5], [-6, 1, 6], "#6a4934"); // a bit of fence
  fillBox(cubes, [-6, 1, 6], [6, 1, 6], "#6a4934");
  fillBox(cubes, [6, 1, 5], [6, 1, 6], "#6a4934");
  group.add(voxelModel(cubes, { size, jitter: 0.06, seed: 6 }));

  // The lit windows are their own little glowing meshes.
  const glow = new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#ffb347", emissiveIntensity: 2.6 });
  const panes = [];
  fillBox(panes, [1, 2, 4], [2, 3, 4], "#fff");
  fillBox(panes, [5, 2, -1], [5, 3, 0], "#fff");
  const windows = voxelModel(panes, { size, jitter: 0, material: glow });
  // Nudge them out so they sit just proud of the wall.
  windows.position.z = size * 0.08;
  windows.position.x = size * 0.08;
  group.add(windows);
  const warmth = glowSprite("#ffb347", 0.9, 0.45);
  warmth.position.set(1.5 * size, 3 * size, 5 * size);
  group.add(warmth);

  // Smoke: a few grey cubes that rise from the chimney, swell and fade away.
  const PUFFS = 7;
  const smoke = new THREE.InstancedMesh(
    new THREE.BoxGeometry(size * 1.3, size * 1.3, size * 1.3),
    new THREE.MeshStandardMaterial({ color: "#e9e4dc", roughness: 1, transparent: true, opacity: 0.8 }),
    PUFFS,
  );
  smoke.frustumCulled = false;
  group.add(smoke);
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const placeSmoke = (time) => {
    for (let i = 0; i < PUFFS; i++) {
      const t = (time * 0.16 + i / PUFFS) % 1; // 0 = leaving the chimney, 1 = gone
      p.set(3 * size + t * t * 0.5 + Math.sin(t * 6 + i) * 0.04, 11 * size + t * 1.5, -1 * size + Math.cos(t * 5 + i) * 0.04);
      s.setScalar(Math.sin(t * Math.PI) * (0.7 + t * 1.5));
      smoke.setMatrixAt(i, m.compose(p, q, s));
    }
    smoke.instanceMatrix.needsUpdate = true;
  };
  placeSmoke(0);

  const clickTarget = new THREE.Mesh(new THREE.BoxGeometry(size * 16, size * 14, size * 14), invisibleMaterial);
  clickTarget.position.y = size * 5;
  group.add(clickTarget);

  return { group, height: size * 10, clickTarget, update: placeSmoke };
}

/** A striped lighthouse on a rock, with a lamp and two sweeping beams. */
function buildLighthouse(ctx) {
  const size = LOOK.lighthouseCube;
  const group = new THREE.Group();
  const cubes = [];
  const disc = (y, radius, color) => {
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) <= radius) cubes.push([x, y, z, color]);
  };
  for (let y = -4; y <= 1; y++) disc(y, 4.2 - Math.max(0, y) * 0.5, y % 2 ? "#77706a" : "#8a837b"); // rock base
  const TOWER = 15; // tower height in cubes
  for (let y = 2; y <= TOWER; y++) {
    const t = (y - 2) / (TOWER - 2);
    disc(y, 2.6 - t * 1.0, Math.floor((y - 2) / 3) % 2 ? "#c8402f" : "#f4f1ea"); // red and white bands
  }
  disc(TOWER + 1, 2.5, "#2e2a28"); // gallery
  disc(TOWER + 4, 1.9, "#b8372a"); // roof
  disc(TOWER + 5, 1.0, "#b8372a");
  fillBox(cubes, [0, 2, 3], [0, 3, 3], "#3a2a1c"); // door
  group.add(voxelModel(cubes, { size, jitter: 0.04, seed: 7 }));

  // The lamp room glows.
  const lampCubes = [];
  for (let y = TOWER + 2; y <= TOWER + 3; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) lampCubes.push([x, y, z, "#fff"]);
  const lamp = voxelModel(lampCubes, { size, jitter: 0, material: new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: "#ffd980", emissiveIntensity: 3 }) });
  group.add(lamp);
  const lampY = (TOWER + 3) * size;
  const halo = glowSprite("#ffe2a0", 1.5, 0.75);
  halo.position.y = lampY;
  group.add(halo);

  // The beam: two see-through wedges of light, back to back, turning around the lamp.
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 32;
  const g = canvas.getContext("2d");
  const along = g.createLinearGradient(0, 0, 128, 0);
  along.addColorStop(0, "rgba(255,255,255,0.95)");
  along.addColorStop(0.35, "rgba(255,255,255,0.35)");
  along.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = along;
  g.fillRect(0, 0, 128, 32);
  const across = g.createLinearGradient(0, 0, 0, 32); // soften the top and bottom edges
  across.addColorStop(0, "rgba(0,0,0,1)");
  across.addColorStop(0.5, "rgba(0,0,0,0)");
  across.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = across;
  g.fillRect(0, 0, 128, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const beamMaterial = new THREE.MeshBasicMaterial({ map: texture, color: "#ffe9b0", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const BEAM = 3.6; // length of the beam in world units
  const wedge = new THREE.BufferGeometry();
  // A flat triangle-ish strip: narrow at the lamp, wide at the far end.
  wedge.setAttribute("position", new THREE.Float32BufferAttribute([0, -0.05, 0, BEAM, -0.42, 0, BEAM, 0.42, 0, 0, 0.05, 0], 3));
  wedge.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  wedge.setIndex([0, 1, 2, 0, 2, 3]);
  const beams = new THREE.Group();
  beams.position.y = lampY;
  [0, Math.PI].forEach((turn) => {
    // Each beam is two crossed sheets so it reads as a volume from any angle.
    [0, Math.PI / 2].forEach((twist) => {
      const sheet = new THREE.Mesh(wedge, beamMaterial);
      sheet.rotation.set(twist, turn, 0, "YXZ");
      beams.add(sheet);
    });
  });
  beams.rotation.z = 0.06; // tipped a touch so the beams clear the ground
  beams.rotation.y = 0.8; // where the beam rests when motion is turned off (radians)
  group.add(beams);

  const clickTarget = new THREE.Mesh(new THREE.CylinderGeometry(size * 5, size * 5, size * 22, 8), invisibleMaterial);
  clickTarget.position.y = size * 10;
  group.add(clickTarget);

  return {
    group,
    height: (TOWER + 6) * size,
    clickTarget,
    update(time) {
      beams.rotation.y = time * 0.55; // 0.55 = sweep speed
      halo.material.opacity = 0.6 + 0.2 * Math.sin(time * 2.2);
    },
  };
}

/* ==========================================================================
   10. PANELS
   Each function fills `body` (the scrolling part of the panel) with HTML.
   All the words about Anvith come from js/data.js; only headings, labels and
   notes about the tree are written here.
   The class names are styled in css/planets/earth.css.
   ========================================================================== */

// A sacred-fig (peepal) leaf: heart-shaped with a long drip tip. Used as an ornament.
const LEAF_SVG = `<svg viewBox="0 0 64 100" aria-hidden="true" focusable="false"><path class="leaf-shape" d="M32 12C21 0 2 10 6 33c3 17 18 28 24 40 1.2 6 1.7 14 2 24 .3-10 .8-18 2-24 6-12 21-23 24-40C62 10 43 0 32 12Z"/><path class="leaf-veins" d="M32 3v84M32 30c-6-6-12-8-19-8M32 30c6-6 12-8 19-8M32 44c-5-5-11-7-18-6M32 44c5-5 11-7 18-6M32 57c-3-3-7-5-11-5M32 57c3-3 7-5 11-5"/></svg>`;

// A little lighthouse for the postcard's stamp.
const STAMP_SVG = `<svg viewBox="0 0 48 60" aria-hidden="true" focusable="false"><path class="stamp-sea" d="M0 50c6-4 10 4 16 0s10 4 16 0 10 4 16 0v10H0Z"/><path class="stamp-tower" d="M19 50l2.5-28h5L29 50Z"/><path class="stamp-band" d="M20.2 36h7.6l.5 6h-8.6Z"/><path class="stamp-lamp" d="M20 16h8v6h-8Z"/><path class="stamp-roof" d="M19 16l5-6 5 6Z"/><path class="stamp-beam" d="M28 18l18-6v10ZM20 18L2 12v10Z"/></svg>`;

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const countWord = (n) => WORDS[n] || String(n);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const tagList = (tags, className) => (tags && tags.length ? el("ul", { className }, tags.map((tag) => el("li", {}, tag))) : null);
const leafMark = (className) => el("span", { className, html: LEAF_SVG, attrs: { "aria-hidden": "true" } });

/* ---- Philosophy: the tree's own book -------------------------------------------
   Laid out the way the Gita describes the ashvattha: roots above (the questions),
   leaves below (the books), strung on one cord like a palm-leaf manuscript.      */
function philosophyPanel(body, ctx) {
  const { books, readings, about } = ctx.profile;

  // While this panel is open the camera frames the middle of the tree.
  stage.treeAnchor?.position.copy(stage.treeAnchorFocus);

  const questions = readings.map((reading, i) =>
    el("li", { className: "lb-question" },
      el("span", { className: "lb-question-no", attrs: { "aria-hidden": "true" } }, ROMAN[i] || String(i + 1)),
      el("h4", { className: "lb-question-text" }, reading.question),
      reading.take && el("p", { className: "lb-answer" }, el("span", { className: "lb-answer-label" }, "my answer"), el("span", { className: "lb-answer-text" }, reading.take)),
      el("p", { className: "lb-source" },
        el("cite", {}, reading.title),
        el("span", { className: "lb-source-meta" }, reading.meta),
        reading.url && el("a", { className: "lb-link", href: reading.url, ...linkAttrs(reading.url) }, "read it", el("span", { attrs: { "aria-hidden": "true" } }, " ↗")),
      ),
      tagList(reading.tags, "lb-tags"),
    ),
  );

  const leaves = books.map((book, i) =>
    el("li", { className: "lb-leaf", style: `--glow: ${LOOK.lanternColors[i % LOOK.lanternColors.length]}`, dataset: { book: String(i) } },
      el("span", { className: "lb-leaf-hole", attrs: { "aria-hidden": "true" } }),
      el("div", { className: "lb-leaf-side" },
        el("span", { className: "lb-leaf-fruit", attrs: { "aria-hidden": "true" } }),
        el("span", { className: "lb-leaf-no" }, ROMAN[i] || String(i + 1)),
      ),
      el("div", { className: "lb-leaf-main" },
        el("p", { className: "lb-leaf-theme" }, book.theme),
        el("h4", { className: "lb-leaf-title" }, book.title),
        el("p", { className: "lb-leaf-by" }, book.by),
        // Optional one-line description: add `idea: "..."` to a book in js/data.js to show it.
        book.idea && el("p", { className: "lb-leaf-idea" }, book.idea),
        book.take && el("p", { className: "lb-answer" }, el("span", { className: "lb-answer-label" }, "my note"), el("span", { className: "lb-answer-text" }, book.take)),
      ),
    ),
  );

  const leavesList = el("ol", { className: "lb-cord" }, leaves);

  body.append(
    el("article", { className: "leafbook" },
      el("header", { className: "lb-head" },
        leafMark("lb-ornament"),
        el("p", { className: "lb-kicker" }, "Earth"),
        el("h2", { className: "lb-title" }, "Philosophy"),
        el("p", { className: "lb-sub" }, `${capital(countWord(readings.length))} questions at the root, ${countWord(books.length)} books in the leaves.`),
      ),

      // The verse the tree comes from. A fact about the text, not a quote from Anvith.
      el("figure", { className: "lb-verse" },
        el("p", { className: "lb-verse-deva", lang: "sa" }, "ऊर्ध्वमूलमधःशाखमश्वत्थं प्राहुरव्ययम् ।", el("br"), "छन्दांसि यस्य पर्णानि यस्तं वेद स वेदवित् ॥"),
        el("p", { className: "lb-verse-english" }, "They speak of an imperishable ashvattha tree, its roots above and its branches below, whose leaves are the hymns. Whoever knows it knows the Vedas."),
        el("figcaption", {}, "Bhagavad Gita 15.1 · the ashvattha is the sacred fig"),
      ),

      el("p", { className: "lb-lede" }, about[1]),

      el("section", { className: "lb-section lb-roots" },
        el("h3", { className: "lb-heading" }, el("span", {}, "The roots"), el("small", {}, `${countWord(readings.length)} questions`)),
        el("ol", { className: "lb-questions" }, questions),
      ),

      el("section", { className: "lb-section lb-leaves" },
        el("h3", { className: "lb-heading" }, el("span", {}, "The leaves"), el("small", {}, `${countWord(books.length)} books`)),
        el("p", { className: "lb-note" }, "Each lantern on the tree is one of these. Rest on a book and its lantern brightens."),
        leavesList,
      ),

      el("footer", { className: "lb-foot" }, leafMark("lb-ornament lb-ornament--small")),
    ),
  );

  // Tell the tree which book is being read, so its lantern can flare.
  // With a mouse: the book under the pointer. On touch screens: the book nearest
  // the middle of the panel as you scroll.
  const items = [...leavesList.children];
  const setActive = (index) => {
    stage.activeBook = index;
    items.forEach((item, i) => item.classList.toggle("is-lit", i === index));
  };
  items.forEach((item, i) => {
    item.addEventListener("pointerenter", () => setActive(i));
    item.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") setActive(-1); });
  });
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!window.matchMedia("(hover: none)").matches) return;
      const box = body.getBoundingClientRect();
      const middle = box.top + box.height * 0.45;
      let best = -1, bestGap = box.height * 0.3;
      items.forEach((item, i) => {
        const r = item.getBoundingClientRect();
        const gap = Math.abs((r.top + r.bottom) / 2 - middle);
        if (gap < bestGap) { best = i; bestGap = gap; }
      });
      setActive(best);
    });
  };
  body.addEventListener("scroll", onScroll, { passive: true });

  // Cleanup when the panel closes.
  return () => {
    body.removeEventListener("scroll", onScroll);
    stage.activeBook = -1;
    stage.treeAnchor?.position.copy(stage.treeAnchorHome);
  };
}

/* ---- About me: field notes from the cabin ------------------------------------------ */
function aboutPanel(body, ctx) {
  const p = ctx.profile;
  const roles = p.experiences.filter((x) => (x.planets || []).includes("earth"));
  // The three other planets, one line each. (What lives where is decided in js/data.js.)
  const elsewhere = [
    { id: "mars", name: "Mars", line: "tech: the things I've built" },
    { id: "jupiter", name: "Jupiter", line: "finance: funds, pitches and quant research" },
    { id: "venus", name: "Venus", line: "research: the papers" },
  ];

  body.append(
    el("article", { className: "fieldnotes" },
      el("header", { className: "fn-head" },
        el("p", { className: "fn-kicker" }, "Earth"),
        el("h2", { className: "fn-title" }, "About me"),
        el("p", { className: "fn-where" }, `${p.location} · ${p.program}`),
      ),

      el("div", { className: "fn-letter" },
        p.about.map((text, i) => el("p", { className: i === 0 ? "fn-para fn-para--first" : "fn-para" }, text)),
        p.marginNote && el("aside", { className: "fn-margin" }, leafMark("fn-margin-leaf"), el("p", {}, p.marginNote)),
      ),

      roles.length > 0 &&
        el("section", { className: "fn-section" },
          el("h3", { className: "fn-heading" }, "On Earth"),
          roles.map((role) =>
            el("div", { className: "fn-role" },
              el("p", { className: "fn-role-when" }, role.period),
              el("h4", { className: "fn-role-title" }, role.role, el("span", {}, role.organization)),
              el("p", { className: "fn-role-where" }, role.location),
              el("ul", { className: "fn-role-notes" }, role.notes.map((note) => el("li", {}, note))),
            ),
          ),
        ),

      el("section", { className: "fn-section" },
        el("h3", { className: "fn-heading" }, "Also around"),
        el("ul", { className: "fn-stamps" }, p.activities.map((activity) => el("li", {}, activity))),
      ),

      el("section", { className: "fn-section" },
        el("h3", { className: "fn-heading" }, "Coursework"),
        el("ol", { className: "fn-courses" },
          p.courses.map((course) =>
            el("li", { className: "fn-course" },
              el("h4", {}, course.title),
              el("p", {}, course.note),
              tagList(course.tags, "fn-tags"),
            ),
          ),
        ),
      ),

      el("section", { className: "fn-section fn-elsewhere" },
        el("h3", { className: "fn-heading" }, "Elsewhere in the system"),
        el("div", { className: "fn-signs" },
          elsewhere.map((place) =>
            el("button", { type: "button", className: "fn-sign", dataset: { to: place.id }, onclick: () => ctx.travelTo(place.id) },
              el("strong", {}, place.name),
              el("span", {}, place.line),
              el("i", { attrs: { "aria-hidden": "true" } }, "→"),
            ),
          ),
        ),
      ),
    ),
  );
  return null;
}

/* ---- Say hello: a postcard from the lighthouse -------------------------------------- */
function helloPanel(body, ctx) {
  const p = ctx.profile;
  // The plain version's address comes from the link in the top bar, so there is one place to change it.
  const plainHref = document.getElementById("plain-link")?.getAttribute("href") || "classic.html";

  body.append(
    el("article", { className: "postcard" },
      el("header", { className: "pc-head" },
        el("p", { className: "pc-kicker" }, "Earth"),
        el("h2", { className: "pc-title" }, "Say hello"),
      ),
      el("div", { className: "pc-card" },
        el("div", { className: "pc-stamp", html: STAMP_SVG, attrs: { "aria-hidden": "true" } }),
        el("div", { className: "pc-postmark", attrs: { "aria-hidden": "true" } }, el("span", {}, "Earth"), el("span", {}, "third from the sun")),
        el("p", { className: "pc-to" }, "to:"),
        el("p", { className: "pc-name" }, p.name),
        el("ul", { className: "pc-lines" },
          p.socials.map((social) =>
            el("li", {},
              el("a", { href: social.url, ...linkAttrs(social.url) },
                el("span", { className: "pc-label" }, social.label),
                el("span", { className: "pc-handle" }, social.handle),
                el("span", { className: "pc-arrow", attrs: { "aria-hidden": "true" } }, "↗"),
              ),
            ),
          ),
        ),
      ),
      el("p", { className: "pc-plain" }, "Prefer paper? ", el("a", { href: plainHref }, "Read the plain version"), " of this site."),
    ),
  );
  return null;
}
