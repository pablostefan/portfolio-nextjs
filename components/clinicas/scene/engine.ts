// The /clinicas 3D scene: one phone and four cards that change with each chapter of the page.
import * as THREE from 'three';
import { createFrameClock, createScrollSpring, scrollState } from '@/components/nucleo/scroll';
import { buildPhone, layout, PD, PH, roundedRect, type PhoneMats } from '@/components/nucleo/phone';
import { studioLight } from '@/components/nucleo/light';
import { clamp, createStudio, follow, lerp, ss, type StudioConfig, type Studio } from '@/components/nucleo/studio';
import { dock, slotY, turnAngle } from './dock';
import { CARD, drawCard, drawScreen, readPalette, type Palette, type SceneState } from './cards';

export type ClinicsSceneConfig = StudioConfig & PhoneMats;

const W = 3.1, H = (W * CARD.h) / CARD.w, DEPTH = 0.22;
/** Where each card floats in the first chapter: x, y, z, turn y, turn z. */
// Tilted each its own way, under the screen's title and well clear of the glass, so none cuts through it.
const LOOSE = [
  [-0.4, 1.17, 1.9, 0.55, 0.19], [0.9, -0.18, 1.4, -0.55, -0.18],
  [-0.3, -1.5, 2.2, 0.45, -0.15], [0.8, -2.85, 1.6, -0.4, 0.07],
];
/** Every card leans its top towards the viewer, so the block's lit edge shows. */
const LEAN = 0.26;
/** A docked card is this much smaller, to fit the screen with room to lean to its sender's side. */
const DOCKED = 0.85, SIDE = 0.12;
/** Just above the painted screen, and how far off it a card rises to change what it says. */
const GLASS = PD / 2 + 0.03, RISE = 1.2;
/** Stacked screens are small: the phone grows as the messages land, so they can be read. */
const ZOOM = 1.28;
/** Clear pixels between the first phone and the label under it. */
const LABEL_GAP = 24;
/** Phone turn in each chapter. */
const TURN = [-0.3, -0.2, 0.22, -0.24, 0.12];

function texture({ keep }: Studio, canvas: HTMLCanvasElement) {
  const t = keep(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Painted faces keep the page's exact colours: no light or tone mapping on them. */
function face({ keep }: Studio, map: THREE.Texture) {
  return keep(new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false }));
}

function buildCards(studio: Studio, states: SceneState[], palette: Palette, edge: THREE.Material) {
  const body = studio.keep(new THREE.ExtrudeGeometry(roundedRect(W - 0.04, H - 0.04, 0.17), { depth: DEPTH, bevelEnabled: false, curveSegments: 8 }));
  body.translate(0, 0, -DEPTH / 2);
  const plane = studio.keep(new THREE.PlaneGeometry(W, H));
  return LOOSE.map((loose, i) => {
    const group = new THREE.Group();
    // A state with fewer cards keeps the last words on the ones that are leaving.
    let last = states[0].cards[i];
    const copy = states.map((state) => (last = state.cards[i] ?? last));
    const maps = copy.map((c) => texture(studio, drawCard(c, palette)));
    const front = new THREE.Mesh(plane, face(studio, maps[0]));
    front.position.z = DEPTH / 2 + 0.004;
    const block = new THREE.Mesh(body, edge);
    // After the screen, whose see-through layers would otherwise leave square corners around it.
    front.renderOrder = 2;
    group.add(block, front);
    return { group, block, front, maps, copy, loose, leaves: !states[states.length - 1].cards[i], i };
  });
}

type Card = ReturnType<typeof buildCards>[number];

interface Place {
  phone: THREE.Object3D;
  stacked: boolean;
  s: number;
  t: number;
}

const floating = new THREE.Vector3(), looseTurn = new THREE.Quaternion(), flip = new THREE.Quaternion();
const euler = new THREE.Euler(), X = new THREE.Vector3(1, 0, 0);

/** Puts one card where the scroll says: a block in the air, a flat message once on the glass. */
function placeCard({ group, block, front, maps, copy, loose, leaves, i }: Card, { phone, stacked, s, t }: Place) {
  const at = Math.min(maps.length - 2, Math.floor(s));
  const { from, gather, turn, lift } = dock({ s, i, changes: copy[at] !== copy[at + 1], chapters: maps.length });
  const map = maps[turn < 0.5 ? from : from + 1];
  if (front.material.map !== map) front.material.map = map;

  // Its place on the screen follows the phone's own turn and size.
  const side = lerp(copy[from].side ?? 0, copy[from + 1].side ?? 0, turn);
  group.position.set(side * SIDE, slotY(i), GLASS + (DEPTH / 2) * lift + lift * RISE);
  group.position.multiplyScalar(phone.scale.x).applyQuaternion(phone.quaternion).add(phone.position);

  const [lx, ly, lz, ry, rz] = loose;
  const bob = Math.sin(t * 0.8 + i * 1.7) * 0.19;
  // Stacked, the text sits below the phone: the loose cards stay above it.
  floating.set(lx * (stacked ? 0.6 : 1), (stacked ? 1 - i * 1.05 : ly) + bob, lz);
  group.position.lerp(floating, 1 - gather);

  looseTurn.setFromEuler(euler.set(LEAN, ry, rz));
  group.quaternion.copy(phone.quaternion).slerp(looseTurn, 1 - gather);
  group.quaternion.multiply(flip.setFromAxisAngle(X, turnAngle(turn)));

  // Smaller while loose on stacked screens, so the four fit between the clock and the copy.
  group.scale.setScalar(lerp(stacked ? 0.95 : 1.05, DOCKED * phone.scale.x, gather));
  block.visible = lift > 0.01;
  block.scale.z = Math.max(0.01, lift);
  front.position.z = (DEPTH / 2) * lift + 0.004;
  front.material.opacity = leaves ? 1 - ss(3.15, 3.6, s) : 1;
  group.visible = front.material.opacity > 0.01;
}

/** An empty screen under the written one, which fades out, changes and fades back in. */
function buildScreens(studio: Studio, states: SceneState[], palette: Palette, screen: THREE.Mesh) {
  const paintScreen = (state: SceneState) => texture(studio, drawScreen(state, palette));
  const maps = states.map(paintScreen);
  const written = face(studio, maps[0]);
  written.depthWrite = false;
  screen.material = face(studio, paintScreen({ title: '', subtitle: '', cards: [] }));
  const over = new THREE.Mesh(screen.geometry, written);
  over.position.z = 0.003;
  over.renderOrder = 1;
  screen.add(over);
  return (from: number, k: number) => {
    written.map = maps[k < 0.5 ? from : from + 1];
    written.opacity = Math.abs(1 - 2 * k);
  };
}

/** Stacked screens: how much of its size the first phone keeps to end above the first chapter's label. */
function fitAboveCopy(top: number, bottom: number) {
  const label = document.querySelector('[data-chapter] .lbl');
  if (!label) return 1;
  const free = label.getBoundingClientRect().top + scrollY - LABEL_GAP - top;
  return clamp(free / (bottom - top), 0.6, 1);
}

export function startClinicsEngine(canvas: HTMLCanvasElement, cfg: ClinicsSceneConfig, states: SceneState[]) {
  const studio = createStudio(canvas, cfg, studioLight(cfg.rim));
  const { renderer, scene, cam, mouse } = studio;
  scene.environmentIntensity = cfg.envIntensity * 1.1;
  // From behind and above, where the leaning blocks mirror it: this is what lights their top edge.
  const back = new THREE.DirectionalLight(0xffffff, 5);
  back.position.set(0, 5, -8.7);
  scene.add(back);
  const palette = readPalette();
  const world = new THREE.Group();
  scene.add(world);
  const phone = buildPhone(studio, cfg, { paintedScreen: true });
  world.add(phone.group);

  const showScreen = buildScreens(studio, states, palette, phone.screen);
  const edge = studio.mat(cfg.frame);
  const cards = buildCards(studio, states, palette, edge);
  cards.forEach((c) => world.add(c.group));

  let needsDraw = true, lift = 0, base = 1, fit = 1, L = layout(1.6, 900);
  studio.watchSize((width, height) => {
    L = layout(width / height, height);
    // The hero copy is long: on short phones the scene shrinks and moves up to stay clear of it.
    const short = L.stacked && height < 700;
    base = short ? 0.88 : 1;
    lift = short ? 0.45 : 0;
    const unit = height / (2 * L.camZ * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    const middle = height / 2 - (L.y + lift) * unit, half = (PH / 2) * base * unit;
    fit = L.stacked ? fitAboveCopy(middle - half, middle + half) : 1;
    needsDraw = true;
  });

  const tick = createFrameClock(), follower = createScrollSpring();
  let raf = 0, disposed = false;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const { dt, elapsed } = tick(now);
    const s = clamp(follower(dt), 0, states.length - 1);
    if ((scrollState.covered || document.hidden) && !needsDraw) return;
    needsDraw = false;
    const reduced = scrollState.reduced;
    const t = reduced ? 0 : elapsed;
    mouse.x = lerp(mouse.x, mouse.tx, follow(2.5, dt));
    mouse.y = lerp(mouse.y, mouse.ty, follow(2.5, dt));

    const from = Math.min(states.length - 2, Math.floor(s)), k = ss(0.1, 0.9, s - from);
    showScreen(from, ss(0.3, 0.7, s - from));

    // Only the first chapter's copy is that tall: from the second on the phone has its full size.
    const kept = lerp(fit, 1, ss(0.1, 0.8, s));
    world.scale.setScalar(base * kept);
    world.position.set(L.x, L.y + lift + (PH / 2) * base * (1 - kept), 0);
    phone.group.rotation.set(
      0.04 + mouse.y * 0.14,
      lerp(TURN[from], TURN[from + 1], k) + Math.sin(t * 0.3) * 0.05 + mouse.x * 0.26,
      lerp(0.05, 0, ss(0, 1, s)),
    );
    // It grows downwards from its top edge, and shrinks back for the last chapter's longer copy.
    const zoom = L.stacked ? lerp(1, ZOOM, ss(0.1, 0.8, s) * (1 - ss(3.2, 3.9, s))) : 1;
    phone.group.scale.setScalar(zoom);
    phone.group.position.y = (-PH / 2) * (zoom - 1);
    cards.forEach((card) => placeCard(card, { phone: phone.group, stacked: L.stacked, s, t }));

    scene.environmentRotation.y = t * 0.16 + s * 0.9;
    const intro = reduced ? 1 : 1 - Math.pow(1 - clamp(elapsed / 1.8), 3);
    cam.position.set(mouse.x * -1.2, mouse.y * 0.8 + 0.3, L.camZ * (1 + (1 - intro) * 0.4));
    cam.lookAt(L.stacked ? 0 : 0.4, 0, 0);
    renderer.render(scene, cam);
  }
  const begin = () => { if (!disposed) raf = requestAnimationFrame(frame); };
  if (renderer.extensions.has('KHR_parallel_shader_compile')) renderer.compileAsync(scene, cam).then(begin, begin);
  else begin();

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    studio.dispose();
  };
}
