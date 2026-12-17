// STUB — replaced by the real Earth.
import * as THREE from "three";
import { voxelSphere, makeNoise, latLon, placeOnSurface, voxelModel, fillBox, atmosphere, el } from "../kit.js";

export default {
  id: "earth",
  name: "Earth",
  role: "me + philosophy",
  title: "Earth",
  kicker: "stub",
  tagline: "placeholder planet",
  fonts: null,
  radius: 10,
  tilt: 12,
  theme: { accent: "#5fae6a", sky: "#ffffff" },

  build(ctx) {
    const { fbm } = makeNoise(5);
    const group = new THREE.Group();
    const planet = voxelSphere({
      radius: this.radius,
      voxels: Math.round(20 * ctx.detail),
      maxHeight: 2,
      heightAt: (d) => Math.max(0, fbm(d.x * 2, d.y * 2, d.z * 2, 4) * 5),
      colorAt: ({ height }) => (height > 0.4 ? "#5fae6a" : "#22364f"),
    });
    group.add(planet);
    const cubes = fillBox([], [0, 0, 0], [0, 5, 0], "#7a5230");
    fillBox(cubes, [-2, 5, -2], [2, 8, 2], "#3f8a4a");
    const tree = voxelModel(cubes, { size: planet.userData.voxelSize * 0.6 });
    const dir = latLon(40, 10);
    placeOnSurface(tree, dir, planet.userData.surfaceRadius(dir));
    group.add(tree);
    const anchor = new THREE.Object3D();
    anchor.position.copy(dir).multiplyScalar(planet.userData.surfaceRadius(dir) + this.radius * 0.28);
    group.add(anchor);
    const orbit = new THREE.Group();
    orbit.add(atmosphere({ radius: this.radius * 1.05, color: "#5fae6a" }));
    return { group, orbit, hotspots: [{ id: "demo", label: "Demo", hint: "stub", anchor, object: tree }] };
  },

  renderPanel(id, body) {
    body.append(el("h2", {}, "Earth demo panel"), el("p", {}, "Stub content. ".repeat(60)));
  },
};
