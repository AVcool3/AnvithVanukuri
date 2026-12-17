/* ==========================================================================
   js/kit.js  —  THE SHARED TOOLKIT
   --------------------------------------------------------------------------
   Small building blocks every planet uses, so each planet file can focus on
   what makes it different. Nothing in here knows about any specific planet.

   Contents (search for the name to jump):
     SUN_DIR            direction the sunlight comes from (same for every planet)
     mulberry32()       seeded random numbers (same seed -> same planet every load)
     makeNoise()        smooth 3D noise + fbm (for continents, storms, dunes)
     latLon()           latitude/longitude in degrees -> a direction vector
     voxelSphere()      the blocky planet builder
     voxelModel()       small blocky props (trees, rovers, towers) from a list of cubes
     fillBox()          helper for writing those cube lists
     placeOnSurface()   stand an object on a planet, pointing "up" away from the center
     atmosphere()       soft glow around a planet's edge
     glowSprite()       a round soft light (suns, lamps, embers)
     el()               createElement helper for building panel HTML
     ease               easing curves for animation
   ========================================================================== */
import * as THREE from "three";

/** Direction pointing FROM a planet TOWARD the sun. Light comes from upper-left-front. */
export const SUN_DIR = new THREE.Vector3(-0.62, 0.42, 0.66).normalize();

/* --------------------------------------------------------------------------
   Random + noise
   -------------------------------------------------------------------------- */

/** Seeded random generator: const rand = mulberry32(7); rand() -> 0..1 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * makeNoise(seed) -> { noise3(x,y,z), fbm(x,y,z,octaves,lacunarity,gain) }
 * Classic Perlin noise. Both return roughly -1..1.
 * fbm = several layers of noise added together (big shapes + small detail).
 */
export function makeNoise(seed = 1) {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  const grad = (hash, x, y, z) => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  };

  function noise3(x, y, z) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z;
    const B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u),
           lerp(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u),
           lerp(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v),
      w,
    );
  }

  function fbm(x, y, z, octaves = 4, lacunarity = 2, gain = 0.5) {
    let sum = 0, amp = 1, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise3(x * freq, y * freq, z * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  }

  return { noise3, fbm };
}

/* --------------------------------------------------------------------------
   Geometry helpers
   -------------------------------------------------------------------------- */

/**
 * latLon(latDeg, lonDeg) -> unit direction vector.
 * lat  +90 = north pole (+Y),  -90 = south pole.
 * lon    0 = the side facing the camera when the planet first appears (+Z),
 *       +90 = the right-hand edge (+X).
 */
export function latLon(latDeg, lonDeg) {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  return new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Stand `object` on a planet: moves it `distance` from the center along `dir`
 * and rotates it so its +Y axis points away from the center.
 * `spinDeg` turns it around that up axis (which way it "faces").
 */
export function placeOnSurface(object, dir, distance, spinDeg = 0) {
  const d = dir.clone().normalize();
  object.position.copy(d).multiplyScalar(distance);
  object.quaternion.setFromUnitVectors(UP, d);
  if (spinDeg) object.rotateY(THREE.MathUtils.degToRad(spinDeg));
  return object;
}

/** The default look for every cube: matte, flat-shaded, tinted per cube. */
export function voxelMaterial(options = {}) {
  return new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0, flatShading: true, ...options });
}

const _color = new THREE.Color();
const _matrix = new THREE.Matrix4();

/**
 * voxelSphere(options) -> THREE.InstancedMesh  (a planet made of cubes)
 *
 * The planet is carved out of a 3D grid of cubes, Minecraft-style. Only the
 * outer shell is kept, so a planet is ~10-25k cubes drawn in a single call.
 *
 * options:
 *   radius     world-space radius of the "sea level" sphere
 *   voxels     how many cubes fit along that radius (detail). 20 = chunky, 34 = fine.
 *   heightAt   (dir) -> terrain height in cubes, relative to sea level.
 *              Positive = mountains, negative = basins. `dir` is a unit vector.
 *   minHeight / maxHeight   the lowest/highest value heightAt can return (keeps the grid tight)
 *   colorAt    (info) -> color (THREE.Color | hex number | css string) or null to leave a hole.
 *              info = { dir, height, depth, d, x, y, z, top }
 *                height  what heightAt returned for this column
 *                depth   how many cubes below the surface this cube is (0 = top)
 *                top     true if this cube is the top of its column
 *   jitter     random brightness variation per cube (0.05 = subtle, 0 = flat)
 *   seed       seed for that variation
 *   material   optional custom material (defaults to voxelMaterial())
 *
 * The returned mesh has:
 *   mesh.userData.voxelSize              size of one cube in world units
 *   mesh.userData.surfaceRadius(dir)     world distance from center to the ground at `dir`
 *                                        (use it with placeOnSurface)
 */
export function voxelSphere({
  radius,
  voxels = 24,
  heightAt = () => 0,
  minHeight = 0,
  maxHeight = 0,
  colorAt = () => 0xffffff,
  jitter = 0.05,
  seed = 1,
  material,
}) {
  const size = radius / voxels;
  const half = Math.ceil(voxels + maxHeight + 1);
  const N = half * 2 + 1;
  const solid = new Uint8Array(N * N * N);
  const heights = new Float32Array(N * N * N);
  const index = (i, j, k) => (i * N + j) * N + k;
  const dir = new THREE.Vector3();

  // Cubes deeper than this are always solid; cubes farther than `outer` are always air.
  const inner = voxels + minHeight - 1;
  const outer = voxels + maxHeight + 0.5;

  // Pass 1: decide which cubes are solid.
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        const x = i - half, y = j - half, z = k - half;
        const d = Math.sqrt(x * x + y * y + z * z);
        if (d > outer) continue;
        if (d < inner) { solid[index(i, j, k)] = 1; continue; }
        dir.set(x, y, z).divideScalar(d || 1);
        const h = heightAt(dir);
        heights[index(i, j, k)] = h;
        if (d <= voxels + h) solid[index(i, j, k)] = 1;
      }
    }
  }

  // Pass 2: keep only cubes that touch air (the visible shell) and color them.
  const rand = mulberry32(seed);
  const positions = [];
  const colors = [];
  const isSolid = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < N && j < N && k < N && solid[index(i, j, k)] === 1;

  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        if (!solid[index(i, j, k)]) continue;
        const exposed =
          !isSolid(i + 1, j, k) || !isSolid(i - 1, j, k) ||
          !isSolid(i, j + 1, k) || !isSolid(i, j - 1, k) ||
          !isSolid(i, j, k + 1) || !isSolid(i, j, k - 1);
        if (!exposed) continue;

        const x = i - half, y = j - half, z = k - half;
        const d = Math.sqrt(x * x + y * y + z * z) || 1;
        dir.set(x / d, y / d, z / d);
        const height = heights[index(i, j, k)];
        const depth = Math.max(0, voxels + height - d);
        const result = colorAt({ dir, height, depth, d, x, y, z, top: depth < 1 });
        if (result == null) continue;

        _color.set(result);
        if (jitter) _color.multiplyScalar(1 + (rand() - 0.5) * 2 * jitter);
        positions.push(x * size, y * size, z * size);
        colors.push(_color.r, _color.g, _color.b);
      }
    }
  }

  const count = positions.length / 3;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), material || voxelMaterial(), count);
  for (let n = 0; n < count; n++) {
    _matrix.makeTranslation(positions[n * 3], positions[n * 3 + 1], positions[n * 3 + 2]);
    mesh.setMatrixAt(n, _matrix);
    mesh.setColorAt(n, _color.setRGB(colors[n * 3], colors[n * 3 + 1], colors[n * 3 + 2]));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  mesh.userData.voxelSize = size;
  mesh.userData.surfaceRadius = (d) => (voxels + heightAt(d) + 0.5) * size;
  return mesh;
}

/**
 * fillBox(list, [x0,y0,z0], [x1,y1,z1], color)
 * Pushes one cube per grid cell in the box (inclusive) onto `list`.
 * Handy for writing props: a trunk is one tall thin box, a canopy a few fat ones.
 */
export function fillBox(list, [x0, y0, z0], [x1, y1, z1], color) {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) list.push([x, y, z, color]);
  return list;
}

/**
 * voxelModel(cubes, options) -> THREE.InstancedMesh
 * cubes   = [[x, y, z, color], ...] in whole grid units. y is "up"; y = 0 sits on the ground.
 * options = { size, jitter, seed, material }
 *   size  world size of one cube (match the planet: planet.userData.voxelSize, or smaller for fine props)
 */
export function voxelModel(cubes, { size = 1, jitter = 0.04, seed = 1, material } = {}) {
  const rand = mulberry32(seed);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), material || voxelMaterial(), cubes.length);
  cubes.forEach(([x, y, z, color], n) => {
    _matrix.makeTranslation(x * size, (y + 0.5) * size, z * size);
    mesh.setMatrixAt(n, _matrix);
    _color.set(color);
    if (jitter) _color.multiplyScalar(1 + (rand() - 0.5) * 2 * jitter);
    mesh.setColorAt(n, _color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/* --------------------------------------------------------------------------
   Glow
   -------------------------------------------------------------------------- */

/**
 * atmosphere({ radius, color, intensity, power, thickness }) -> THREE.Group
 * Two see-through shells: a halo outside the planet's edge and a thin haze over
 * its lit face. Add it to the group you return as `orbit` (it should not spin).
 *   radius     the planet's radius (use the highest terrain)
 *   color      glow color
 *   intensity  overall strength (1 = normal)
 *   power      how tightly the halo hugs the edge (higher = thinner)
 *   thickness  how far the halo reaches, as a fraction of the radius
 */
export function atmosphere({ radius, color = 0x6fb3ff, intensity = 1, power = 2.4, thickness = 0.22 }) {
  const group = new THREE.Group();
  const uniforms = () => ({
    uColor: { value: new THREE.Color(color) },
    uIntensity: { value: intensity },
    uPower: { value: power },
    uSun: { value: SUN_DIR.clone() },
    uEdge: { value: Math.sqrt(1 - 1 / ((1 + thickness) * (1 + thickness))) },
  });
  const vertexShader = `
    varying vec3 vNormalView; varying vec3 vView; varying vec3 vNormalWorld;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vNormalView = normalize(normalMatrix * normal);
      vNormalWorld = normalize(mat3(modelMatrix) * normal);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`;

  // Halo: drawn on the inside of a bigger sphere, brightest right at the planet's edge.
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(radius * (1 + thickness), 48, 32),
    new THREE.ShaderMaterial({
      uniforms: uniforms(),
      vertexShader,
      fragmentShader: `
        uniform vec3 uColor; uniform float uIntensity; uniform float uPower; uniform vec3 uSun; uniform float uEdge;
        varying vec3 vNormalView; varying vec3 vView; varying vec3 vNormalWorld;
        void main() {
          float facing = abs(dot(normalize(vNormalView), normalize(vView)));
          float glow = pow(clamp(facing / uEdge, 0.0, 1.0), uPower);
          float lit = clamp(dot(normalize(vNormalWorld), uSun) * 0.6 + 0.55, 0.12, 1.0);
          gl_FragColor = vec4(uColor * glow * lit * uIntensity, glow * lit * uIntensity);
        }`,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );

  // Haze: a thin veil over the planet itself, strongest toward the rim.
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.015, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: uniforms(),
      vertexShader,
      fragmentShader: `
        uniform vec3 uColor; uniform float uIntensity; uniform vec3 uSun;
        varying vec3 vNormalView; varying vec3 vView; varying vec3 vNormalWorld;
        void main() {
          float rim = pow(1.0 - clamp(dot(normalize(vNormalView), normalize(vView)), 0.0, 1.0), 2.6);
          float lit = clamp(dot(normalize(vNormalWorld), uSun) * 0.7 + 0.5, 0.0, 1.0);
          float a = rim * lit * 0.55 * uIntensity;
          gl_FragColor = vec4(uColor * a, a);
        }`,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );

  group.add(halo, haze);
  group.userData = { halo, haze };
  return group;
}

let _glowTexture = null;
/** A soft round gradient texture (shared). */
export function glowTexture() {
  if (_glowTexture) return _glowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  _glowTexture = new THREE.CanvasTexture(c);
  _glowTexture.colorSpace = THREE.SRGBColorSpace;
  return _glowTexture;
}

/** glowSprite(color, size, opacity) -> a soft ball of light that always faces the camera. */
export function glowSprite(color = 0xffffff, size = 1, opacity = 1) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color,
      opacity,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

/* --------------------------------------------------------------------------
   DOM + animation helpers
   -------------------------------------------------------------------------- */

/**
 * el(tag, props, ...children) — createElement that reads a bit like JSX.
 *   el("p", { className: "note" }, "text", el("b", {}, "bold"))
 * Children can be strings, nodes, arrays, or null/false (ignored).
 * Special props: `attrs` (setAttribute for each), `dataset`, `style` (object or string),
 * and `html` (innerHTML — only use with text you wrote yourself).
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(props || {}).forEach(([key, value]) => {
    if (value == null || value === false) return;
    if (key === "attrs") Object.entries(value).forEach(([k, v]) => node.setAttribute(k, v));
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key === "style" && typeof value === "object") Object.assign(node.style, value);
    else if (key === "html") node.innerHTML = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  });
  children.flat(Infinity).forEach((child) => {
    if (child == null || child === false) return;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  });
  return node;
}

/** Links to other sites open in a new tab; mailto: and same-site links don't. */
export function linkAttrs(url) {
  return /^https?:/.test(url) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

/** Easing curves: pass 0..1, get 0..1 back with a nicer shape. */
export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};
