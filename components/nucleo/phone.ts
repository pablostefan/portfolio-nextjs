// The phone both engines stage: its parts and how it is framed on each screen shape.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { lerp, type Mat, type Studio } from './studio';

/** Phone size in world units. */
export const PW = 3.3, PH = 6.6, PD = 0.4;

export interface PhoneMats {
  screen: Mat;
  frame: Mat;
  back: Mat;
}

/** Outline of a flat part with rounded corners, centred on the origin. */
export function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

/**
 * A slab whose corners stay round seen from the front. RoundedBoxGeometry caps the radius at half
 * the depth, so a thin box comes out almost square.
 */
export function slab(w: number, h: number, depth: number, radius: number) {
  const bevel = Math.min(0.06, depth / 3);
  const g = new THREE.ExtrudeGeometry(roundedRect(w, h, radius), {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 16,
  });
  return g.translate(0, 0, bevel - depth / 2);
}

/**
 * Layout by screen shape, not by device name:
 * - wide (landscape, aspect >= 0.9): text on the left, phone on the right third.
 * - stacked (portrait phones and tablets): phone in the top band, text below it.
 * The camera distance is solved so the phone keeps the same share of the screen everywhere.
 */
export function layout(aspect: number, height: number) {
  const stacked = aspect < 0.9;
  const tan = Math.tan(THREE.MathUtils.degToRad(16));
  // Phone height as a share of the viewport height.
  // Short phones get a smaller, higher phone so long copy never climbs into it.
  const short = stacked && height < 700;
  const share = stacked ? (short ? 0.3 : aspect < 0.6 ? 0.34 : 0.4) : 0.62;
  const camZ = PH / (share * 2 * tan);
  const visH = 2 * camZ * tan, visW = visH * aspect;
  return {
    stacked,
    camZ,
    // stacked: phone centre at 27% from the top (24.5% on short phones); wide: phone centre at ~72% from the left
    y: stacked ? visH * (0.5 - (short ? 0.245 : 0.27)) : 0,
    x: stacked ? 0 : Math.min(visW * 0.22, visW / 2 - PW * 0.75),
    spread: stacked ? Math.min(1, visW / 11) : 1,
    // Loose pieces stay off the copy: in the wide layout they scatter from the middle of the
    // screen to the right edge (relative to the phone centre); stacked, across the top band.
    // The copy ends at 63% of the width (17vw + 46vw), i.e. 0.13·visW right of centre.
    awayX: (u: number) => {
      if (stacked) return (u - 0.5) * visW * 0.9;
      const x = Math.min(visW * 0.22, visW / 2 - PW * 0.75);
      return lerp(0.13 * visW + 1.7 - x, visW / 2 + 1 - x, u);
    },
  };
}

/**
 * Body (frame, back, glass, buttons, camera) and the screen plane, both children of `group`.
 * A `paintedScreen` is a texture that draws its own corners and island.
 */
export function buildPhone({ mat, keep, small }: Studio, cfg: PhoneMats, { paintedScreen = false } = {}) {
  const geo = <G extends THREE.BufferGeometry>(g: G) => keep(g);
  const seg = small ? 4 : 6;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const frameM = mat(cfg.frame);
  const part = (w: number, h: number, d: number, r: number) => geo(slab(w, h, d, r));
  const rim3d = new THREE.Mesh(part(PW, PH, PD, 0.52), frameM);
  const back = new THREE.Mesh(part(PW - 0.1, PH - 0.1, 0.04, 0.46), mat(cfg.back));
  back.position.z = -PD / 2 - 0.005;
  const glass = new THREE.Mesh(part(PW - 0.08, PH - 0.08, 0.03, 0.47), mat({ color: '#050506', roughness: 0.05, clearcoat: 1 }));
  glass.position.z = PD / 2;
  const island = new THREE.Mesh(geo(new THREE.CapsuleGeometry(0.11, 0.5, 6, 20)), mat({ color: '#000000', roughness: 0.2 }));
  island.rotation.z = Math.PI / 2;
  island.position.set(0, PH / 2 - 0.38, PD / 2 + 0.03);
  island.scale.z = 0.3;
  body.add(rim3d, back, glass);
  if (!paintedScreen) body.add(island);
  const btnGeo = geo(new RoundedBoxGeometry(0.08, 1, 0.14, 3, 0.035));
  ([[0.9, 1.3, 1], [0.55, 1.6, -1], [0.55, 0.9, -1], [0.28, 2.35, -1]] as const).forEach(([h, y, side]) => {
    const b = new THREE.Mesh(btnGeo, frameM);
    b.scale.y = h;
    b.position.set(side * (PW / 2 + 0.02), y, 0);
    body.add(b);
  });
  body.add(cameraModule({ mat, geo }, cfg, seg));
  const screenM = mat(cfg.screen);
  const w = PW - 0.34, h = PH - 0.34;
  const screen = new THREE.Mesh(geo(paintedScreen ? new THREE.PlaneGeometry(w, h) : new THREE.ShapeGeometry(roundedRect(w, h, 0.35), 12)), screenM);
  screen.position.z = PD / 2 + 0.02;
  group.add(screen);
  return { group, body, screen, screenM };
}

interface Tools {
  mat: Studio['mat'];
  geo: <G extends THREE.BufferGeometry>(g: G) => G;
}

/** Camera module on the back. */
function cameraModule({ mat, geo }: Tools, cfg: PhoneMats, seg: number) {
  const camMod = new THREE.Group();
  camMod.add(new THREE.Mesh(geo(new RoundedBoxGeometry(1.45, 1.45, 0.1, seg, 0.34)), mat({ color: cfg.back.color, roughness: 0.5, clearcoat: 1 })));
  const ringM = mat({ color: '#9aa0a8', metalness: 1, roughness: 0.2 });
  const lensM = mat({ color: '#050608', roughness: 0, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 });
  const ringG = geo(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 32));
  const lensG = geo(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 32));
  [[-0.33, 0.33], [-0.33, -0.33], [0.33, 0]].forEach(([x, y]) => {
    const r = new THREE.Mesh(ringG, ringM); r.rotation.x = Math.PI / 2; r.position.set(x, y, 0.05);
    const l = new THREE.Mesh(lensG, lensM); l.rotation.x = Math.PI / 2; l.position.set(x, y, 0.06);
    camMod.add(r, l);
  });
  camMod.position.set(-PW / 2 + 0.95, PH / 2 - 0.95, -PD / 2 - 0.06);
  camMod.rotation.y = Math.PI;
  return camMod;
}
