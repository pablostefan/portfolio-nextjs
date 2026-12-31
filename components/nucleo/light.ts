// The photo studio reflected by the home scene. Hides which panels exist and how bright each one is.
import * as THREE from 'three';

// Panels stay above eye level: one level with the camera washed the whole phone screen grey as the set turned.
// [x, y, z, width, height, brightness]: a big softbox above, two side strips, a front fill and a dark floor.
const PANELS = [[0, 9, 3, 11, 7, 9], [-9, 7.5, 3, 1.8, 7, 14], [9, 7.5, 1, 2.6, 7, 9], [2, 7, 11, 8, 3, 4], [0, -6, 0, 26, 26, 0.03]];

/** Dark room with soft panels; `accent` tints one low panel behind the set. */
export function studioLight(accent: string) {
  const room = new THREE.Scene();
  const panel = new THREE.PlaneGeometry();
  const add = ([x, y, z, w, h, power]: number[], color = '#ffffff') => {
    const m = new THREE.Mesh(panel, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.scale.set(w, h, 1);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(0.3), side: THREE.BackSide })));
  PANELS.forEach((p) => add(p));
  add([-5, -5, -8, 4, 1.2, 5], accent);
  return room;
}
