// Soft contact shadows of the pieces on the phone screen. Hides how they are faked: one draw call, no shadow map.
import * as THREE from 'three';

const vertexShader = `
attribute vec2 size;
attribute vec4 spot; // x, y, height above the screen, strength
varying vec2 vP; varying vec2 vHalf; varying vec2 vSpot;
void main() {
  vHalf = size * 0.5; vSpot = spot.zw;
  vP = position.xy * (size + 0.9);
  vec2 slide = vec2(-0.35, -0.55) * (0.08 + spot.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP + spot.xy + slide, 0.0, 1.0);
}`;
const fragmentShader = `
varying vec2 vP; varying vec2 vHalf; varying vec2 vSpot;
void main() {
  vec2 q = abs(vP) - vHalf + 0.14;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.14;
  gl_FragColor = vec4(0.0, 0.0, 0.0, vSpot.y * (1.0 - smoothstep(-0.06, 0.12 + vSpot.x, d)));
}`;

export function contactShadows(sizes: [number, number][]) {
  const plane = new THREE.PlaneGeometry();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute('position', plane.attributes.position);
  geometry.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(sizes.flat()), 2));
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(sizes.length * 4), 4);
  geometry.setAttribute('spot', spot);
  geometry.instanceCount = sizes.length;
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; // the vertex shader places the instances
  return {
    mesh,
    place: (i: number, x: number, y: number, height: number, strength: number) => { spot.setXYZW(i, x, y, height, strength); spot.needsUpdate = true; },
    dispose: () => { geometry.dispose(); material.dispose(); },
  };
}
