import * as THREE from 'three';
import {
  BUR,
  HEAD,
  NECK,
  bodyGeometry,
  bodyRingGeometry,
  burGeometry,
  couplingGeometry,
  headFaceGeometry,
  headFrame,
  headGeometry,
  neckGeometry,
  neckPoint,
  rotorGeometry,
} from './turbine-geometry';

/**
 * The home page's pinned 3D stage. One scroll-driven timeline (p = 0 → 1 across the tall
 * section) moves the turbine through four beats:
 *   hero      — assembled, turning slowly beside the headline
 *   anatomy   — centred, it comes apart and each part is labelled
 *   assembly  — it closes up again, the rotor spinning up
 *   outro     — back beside the closing line
 * The page reads the same beats from data attributes, so copy and motion stay in step.
 */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const ACCENT = 0x0aa6d6;
const MM = 0.155; // world units per millimetre

/** A dark studio of glowing panels: what the polished steel reflects. */
function studio(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x15191c);
  const panel = (w: number, h: number, color: THREE.ColorRepresentation, k: number, pos: [number, number, number]) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  panel(22, 7, 0xffffff, 8, [0, 15, 7]); // overhead softbox
  panel(16, 10, 0xffffff, 3, [-6, 3, 16]); // broad front fill, behind the camera
  // Tall strips either side of the camera: the upright body mirrors them as long highlights.
  panel(2.6, 30, 0xffffff, 7, [-10, 0, 11]);
  panel(2.2, 30, 0xeaf6ff, 4.5, [11, 0, 9]);
  panel(3, 24, 0xd8e6ff, 3.2, [-15, 1, 3]); // cool strip, left
  panel(3, 22, ACCENT, 5, [15, 2, -5]); // brand-cyan strip, right
  panel(18, 2.5, 0xffffff, 2.2, [0, -5, -15]); // back rim
  panel(30, 30, 0x1a1f22, 0.6, [0, -16, 0]); // faint floor bounce
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035, 0.1, 100, { size: 512 }).texture;
  pmrem.dispose();
  return tex;
}

function dustSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Callout = {
  el: HTMLElement;
  marker: THREE.Object3D;
  r: number;
  side: 1 | -1;
  at: number;
  dot: SVGCircleElement;
  line: SVGPathElement;
};

export function mountTurbineStage(stage: HTMLElement) {
  const canvas = stage.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const pin = stage.querySelector<HTMLElement>('[data-pin]')!;
  const svg = stage.querySelector<SVGSVGElement>('[data-lines]')!;
  const beats = [...stage.querySelectorAll<HTMLElement>('[data-beat]')];
  const bar = stage.querySelector<HTMLElement>('[data-progress]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    stage.classList.add('no-webgl');
    return;
  }
  const small = Math.min(innerWidth, innerHeight) < 700;
  const q = small ? 0.85 : 1.3; // geometry detail
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0b0d0e, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(6, 10, 10);
  const rim = new THREE.DirectionalLight(ACCENT, 4.2);
  rim.position.set(9, 3, -10);
  const fill = new THREE.DirectionalLight(0x9cc3ff, 0.9);
  fill.position.set(-10, 2, 5);
  scene.add(key, rim, fill);

  // Materials: mirror-polished and satin stainless, an anodised cyan ring, a champagne rotor,
  // dark ceramic bearing balls, a gritty diamond bur.
  const polished = () => new THREE.MeshPhysicalMaterial({ color: 0xe1e5e8, metalness: 1, roughness: 0.18, envMapIntensity: 1.35 });
  const bodySteel = polished();
  const headSteel = polished();
  const neckSteel = polished();
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 1, roughness: 0.32, envMapIntensity: 1.15 });
  const anodised = new THREE.MeshPhysicalMaterial({ color: 0x0b9fd2, metalness: 0.85, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  const burRing = anodised.clone();
  const champagne = new THREE.MeshPhysicalMaterial({ color: 0xd2bd8f, metalness: 1, roughness: 0.22, envMapIntensity: 1.2 });
  const rotorSteel = polished();
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0x1b1f22, metalness: 0.2, roughness: 0.18, clearcoat: 1, envMapIntensity: 0.8 });
  const shank = polished();
  const diamond = new THREE.MeshPhysicalMaterial({ color: 0xc8ccd0, metalness: 1, roughness: 0.52, envMapIntensity: 1.1 });
  const port = new THREE.MeshBasicMaterial({ color: 0x07090a });
  const ledMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xd9f4ff, emissiveIntensity: 2.4, roughness: 0.1, metalness: 0 });

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);

  // Build: body (fixed), coupling (slides down), tête = neck + head (lifts out of the body),
  // and inside the head the rotor cartridge (out of the back) and the bur (out of the front).
  const assembly = new THREE.Group();
  assembly.scale.setScalar(MM);

  const body = new THREE.Group();
  body.add(mesh(bodyGeometry(q), bodySteel), mesh(bodyRingGeometry(q), anodised));

  const coupling = new THREE.Group();
  coupling.add(mesh(couplingGeometry(q), satin));

  const tete = new THREE.Group();
  tete.position.y = 6;
  tete.add(mesh(neckGeometry(q), neckSteel));
  const seat = headFrame();
  const head = new THREE.Group();
  head.position.copy(seat.position);
  head.rotation.z = seat.angle;
  const face = headFaceGeometry();
  head.add(mesh(headGeometry(q), headSteel), mesh(face.ports, port), mesh(face.led, ledMat));
  tete.add(head);

  const r = rotorGeometry(q);
  const rotor = new THREE.Group();
  rotor.add(mesh(r.steel, rotorSteel), mesh(r.balls, ceramic), mesh(r.wheel, champagne));
  const b = burGeometry(q);
  const bur = new THREE.Group();
  bur.add(mesh(b.shank, shank), mesh(b.ring, burRing), mesh(b.work, diamond));
  head.add(rotor, bur);

  assembly.add(body, coupling, tete);
  const inner = new THREE.Group();
  inner.add(assembly);
  const rig = new THREE.Group();
  rig.add(inner);
  scene.add(rig);

  // Each part: where it sits, which way and how far it travels when the turbine comes apart (in its
  // parent's frame, millimetres), how late it starts, what it is called, and boxes for picking
  // (much cheaper to hit-test than the real meshes).
  type Part = {
    o: THREE.Object3D;
    seat: THREE.Vector3;
    dir: THREE.Vector3;
    open: number;
    lag: number;
    name: string;
    note: string;
    callout: string;
    mats: THREE.MeshPhysicalMaterial[];
    boxes: { parent: THREE.Object3D; min: [number, number, number]; max: [number, number, number] }[];
    glow: number;
  };
  const up = new THREE.Vector3(0, 1, 0);
  const parts: Part[] = [
    {
      o: bur,
      seat: new THREE.Vector3(),
      dir: new THREE.Vector3(1, 0, 0),
      open: 17,
      lag: 0.3,
      name: 'Fraise diamantée',
      note: 'Tige FG, pour la turbine',
      callout: 'bur',
      mats: [shank, burRing, diamond],
      boxes: [{ parent: bur, min: [HEAD.half, -1.3, -1.3], max: [BUR.end, 1.3, 1.3] }],
      glow: 0,
    },
    {
      o: rotor,
      seat: new THREE.Vector3(),
      dir: new THREE.Vector3(-1, 0, 0),
      open: 19,
      lag: 0.3,
      name: 'Rotor',
      note: 'Un rotor puissant, une bonne efficacité de coupe',
      callout: 'rotor',
      mats: [rotorSteel, champagne],
      boxes: [{ parent: rotor, min: [-7, -4.9, -4.9], max: [5.9, 4.9, 4.9] }],
      glow: 0,
    },
    {
      o: tete,
      seat: tete.position.clone(),
      dir: up,
      open: 12,
      lag: 0,
      name: 'Tête miniature',
      note: 'Profilée, avec éclairage LED',
      callout: 'head',
      mats: [headSteel, neckSteel],
      boxes: [
        { parent: head, min: [-HEAD.half, -HEAD.radius, -HEAD.radius], max: [HEAD.half, HEAD.radius, HEAD.radius] },
        { parent: tete, min: [-6.2, 0, -4.4], max: [4.4, NECK.length - 2, 4.4] },
      ],
      glow: 0,
    },
    {
      o: body,
      seat: new THREE.Vector3(),
      dir: up,
      open: 0,
      lag: 0,
      name: 'Corps',
      note: 'Pièce à main à grande vitesse',
      callout: 'body',
      mats: [bodySteel, anodised],
      boxes: [{ parent: body, min: [-5.8, -44, -5.8], max: [5.8, 6.5, 5.8] }],
      glow: 0,
    },
    {
      o: coupling,
      seat: new THREE.Vector3(),
      dir: new THREE.Vector3(0, -1, 0),
      open: 12,
      lag: 0.08,
      name: 'Raccord 4 trous',
      note: 'Pour cordons à raccord quatre trous',
      callout: 'coupling',
      mats: [satin],
      boxes: [{ parent: coupling, min: [-5.2, -63.6, -5.2], max: [5.2, -43.1, 5.2] }],
      glow: 0,
    },
  ];

  const pickables: THREE.Mesh[] = [];
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const place = (part: Part, apart: number) => {
    const t = clamp((apart - part.lag) / (1 - part.lag));
    part.o.position.copy(part.seat).addScaledVector(part.dir, part.open * easeInOut(t));
  };

  // Height of the turbine, closed and open, and how far the open one's middle sits above the
  // closed one's (measured once, before the picking boxes are added).
  const box = new THREE.Box3();
  const measure = (apart: number) => {
    parts.forEach((part) => place(part, apart));
    assembly.updateMatrixWorld(true);
    box.setFromObject(assembly);
    return { h: box.max.y - box.min.y, mid: (box.max.y + box.min.y) / 2, bottom: box.min.y };
  };
  const shut = measure(0);
  const wide = measure(1);
  const SPAN = { closed: shut.h, open: wide.h, rise: wide.mid - shut.mid };
  assembly.position.y = -shut.mid;

  for (const part of parts) {
    for (const bx of part.boxes) {
      const size = bx.max.map((v, i) => v - bx.min[i]) as [number, number, number];
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), hidden);
      m.position.set(...(bx.min.map((v, i) => v + size[i] / 2) as [number, number, number]));
      m.userData.part = part;
      bx.parent.add(m);
      pickables.push(m);
    }
    for (const mat of part.mats) mat.emissive = new THREE.Color(ACCENT);
  }
  ledMat.emissive = new THREE.Color(0xd9f4ff);

  // Dust in the light.
  const N = small ? 260 : 520;
  const dustPos = new Float32Array(N * 3);
  const dustSpeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 70;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 46;
    dustPos[i * 3 + 2] = -30 + Math.random() * 40;
    dustSpeed[i] = 0.15 + Math.random() * 0.45;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ size: 0.22, map: dustSprite(), color: 0xaee6f7, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  scene.add(dust);

  // Callouts: label elements tied to a point on a part (a marker object), with a leader line.
  const NS = 'http://www.w3.org/2000/svg';
  const marker = (parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const m = new THREE.Object3D();
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const neckMid = neckPoint(11);
  const anchors: Record<string, { marker: THREE.Object3D; r: number }> = {
    bur: { marker: marker(bur, 12, 0), r: 0 },
    rotor: { marker: marker(rotor, 0, 0), r: 0 },
    led: { marker: marker(head, HEAD.half + 0.1, -3.45), r: 0 },
    head: { marker: marker(tete, neckMid.x, neckMid.y), r: 3.7 },
    body: { marker: marker(body, 0, -24), r: 5.5 },
    coupling: { marker: marker(coupling, 0, -53), r: 5.0 },
  };
  const footMarker = marker(coupling, 0, -63.6);
  const callouts: Callout[] = [...stage.querySelectorAll<HTMLElement>('[data-callout]')].map((el) => {
    const a = anchors[el.dataset.callout!];
    const line = document.createElementNS(NS, 'path');
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', '4');
    svg.append(line, dot);
    return { el, ...a, side: el.dataset.side === 'left' ? -1 : 1, at: Number(el.dataset.at), dot, line };
  });

  let W = 0;
  let H = 0;
  let compact = false;
  let titleBottom = 0;
  const title = stage.querySelector<HTMLElement>('.beat--title');
  const resize = () => {
    const rect = pin.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    compact = W < 820;
    stage.classList.toggle('is-compact', compact);
    titleBottom = title ? title.offsetTop + title.offsetHeight : H * 0.2;
  };
  resize();
  new ResizeObserver(resize).observe(pin);

  // Drag to turn the turbine (with inertia), click or tap a part to open it and name the part.
  const user = { yaw: 0, pitch: 0, vel: 0, open: 0, openTo: 0, idle: 0 };
  let selected: Part | null = null;
  let hovered: Part | null = null;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const partAt = (x: number, y: number) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? (hit.object.userData.part as Part) : null;
  };
  const drag = { on: false, id: 0, x: 0, y: 0, t: 0, moved: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    Object.assign(drag, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 });
    user.vel = 0;
    canvas.setPointerCapture(e.pointerId);
    stage.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag.on) {
      if (e.pointerType === 'mouse') {
        hovered = partAt(e.clientX, e.clientY);
        canvas.style.cursor = hovered ? 'pointer' : '';
      }
      return;
    }
    const now = performance.now();
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const dt = Math.max(1, now - drag.t) / 1000;
    user.yaw += dx * 0.011;
    user.pitch = clamp(user.pitch + dy * 0.006, -0.5, 0.5);
    user.vel = lerp(user.vel, (dx * 0.011) / dt, 0.5);
    drag.moved += Math.abs(dx) + Math.abs(dy);
    Object.assign(drag, { x: e.clientX, y: e.clientY, t: now });
    user.idle = 0;
  });
  const release = (e: PointerEvent, cancelled = false) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false;
    stage.classList.remove('is-grabbing');
    if (performance.now() - drag.t > 80) user.vel = 0; // held still before letting go: no fling
    if (cancelled || drag.moved > 6) return;
    // A click: open on a part (or switch part), close on the same part or on empty space.
    const hit = partAt(e.clientX, e.clientY);
    if (hit && hit !== selected) {
      selected = hit;
      user.openTo = 1;
    } else {
      selected = null;
      user.openTo = 0;
    }
    stage.classList.toggle('has-selection', !!selected);
  };
  canvas.addEventListener('pointerup', (e) => release(e));
  canvas.addEventListener('pointercancel', (e) => release(e, true));
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    canvas.style.cursor = '';
  });

  // A label that follows the chosen (or hovered) part outside the guided anatomy beat.
  const tip = document.createElement('div');
  tip.className = 'part-tip';
  tip.innerHTML = '<strong></strong><span></span>';
  pin.append(tip);
  const hint = stage.querySelector<HTMLElement>('[data-hint]');
  let tipFor: Part | null = null;

  // Pointer parallax.
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      look.tx = (e.clientX / innerWidth - 0.5) * 2;
      look.ty = (e.clientY / innerHeight - 0.5) * 2;
    },
    { passive: true },
  );

  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) loop();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => !document.hidden && loop());

  const clock = new THREE.Clock();
  const t0 = performance.now();
  let spin = 0;
  let whirl = 0;
  let raf = 0;
  const tmp = new THREE.Vector3();
  const beatState = new Map<HTMLElement, string>();
  const centreOf = (part: Part) => {
    const m = pickables.find((k) => k.userData.part === part)!;
    return m.getWorldPosition(tmp);
  };

  function progress() {
    const rect = stage.getBoundingClientRect();
    const total = rect.height - innerHeight;
    return total > 0 ? clamp(-rect.top / total) : 0;
  }

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = (performance.now() - t0) / 1000;
    const p = progress();
    // The opening: parts fly in and settle, the camera eases in.
    const intro = reduced ? 1 : easeInOut(clamp((performance.now() - t0 - 250) / 2200));

    // Beats.
    const toCentre = smooth(0.1, 0.28, p);
    const opened = easeInOut(smooth(0.28, 0.5, p)) * (1 - easeInOut(smooth(0.76, 0.9, p)));
    const back = smooth(0.86, 0.97, p);
    // Leaving the hero (before the outro) closes anything the visitor opened.
    if (p > 0.16 && p < 0.9) user.openTo = 0;
    user.open += (user.openTo - user.open) * (1 - Math.pow(0.0015, dt));
    const handOpen = easeInOut(clamp(user.open));
    const apart = Math.max(opened, 1 - intro, handOpen);
    parts.forEach((part) => place(part, apart));

    // Assembly: as the parts close the rotor spins up, then winds down in the outro.
    const closing = smooth(0.74, 0.9, p) * (1 - smooth(0.93, 1, p));
    whirl += dt * (reduced ? 0 : 0.6 + 26 * closing);
    rotor.rotation.x = whirl;
    bur.rotation.x = whirl;

    // Framing. Hero and outro: the closed turbine fills ~70% of the height, right of the copy.
    // Anatomy: the open turbine fits the space under the title, its middle in the middle of it.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // On phones the labels sit at the bottom, one at a time: keep that strip free too.
    const capH = compact ? 190 : 0;
    const room = Math.max(0.4, (H - titleBottom - 40 - capH) / H); // share of the height under the title
    const distHero = SPAN.closed / (compact ? 0.42 : 0.72) / (2 * tan);
    const distOpen = SPAN.open / (room * 0.88) / (2 * tan);
    const distHand = SPAN.open / (compact ? 0.7 : 0.84) / (2 * tan); // opened by hand, in place
    const dist = lerp(lerp(lerp(distHero, distHero * 1.1, toCentre), distHand, handOpen * (1 - opened)), distOpen, opened) + (1 - intro) * 18;
    const halfW = tan * dist * camera.aspect;
    const halfH = tan * dist;
    const side = compact ? 0 : halfW * (W < 1280 ? 0.5 : 0.44);
    const centred = toCentre * (1 - back);
    // Screen offset of the free space's middle, in world units at the turbine's depth.
    const below = ((titleBottom + 40 + H - capH) / 2 / H - 0.5) * 2 * halfH;
    rig.position.x = lerp(side, 0, centred);
    // While the caption sits under it (assembly), the turbine rises a little to stay clear of it.
    const caption = smooth(0.72, 0.8, p) * (1 - smooth(0.88, 0.95, p));
    rig.position.y = lerp((compact ? halfH * 0.26 : 0) - SPAN.rise * handOpen, -below - SPAN.rise, opened) + caption * halfH * 0.12;
    rig.rotation.z = lerp(-0.3, 0, centred);
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);

    // Turning: the idle spin pauses while the visitor holds or has just let go; a fling coasts.
    // While labelled, the turbine settles side-on (bur to the right) so every label reads.
    user.idle += dt;
    const auto = drag.on ? 0 : smooth(1.2, 3, user.idle);
    if (!reduced) spin += dt * (0.34 - 0.2 * Math.max(opened, handOpen)) * auto;
    if (!drag.on) {
      user.yaw += user.vel * dt;
      user.vel *= Math.pow(0.04, dt);
      user.pitch *= Math.pow(0.2, dt * auto);
    }
    look.x += (look.tx - look.x) * 0.05;
    look.y += (look.ty - look.y) * 0.05;
    const free = spin + p * Math.PI * 1.5;
    const pose = -0.38 + 0.1 * Math.sin(time * 0.45);
    const present = easeInOut(smooth(0.22, 0.4, p)) * (1 - easeInOut(smooth(0.74, 0.86, p)));
    assembly.rotation.y = free + wrap(pose - free) * present + look.x * 0.2 * auto + user.yaw;
    inner.rotation.x = look.y * 0.08 * auto + user.pitch;

    // The chosen part glows faintly cyan; a hovered one a little less.
    for (const part of parts) {
      const want = part === selected ? 1 : part === hovered ? 0.55 : 0;
      part.glow += (want - part.glow) * (1 - Math.pow(0.002, dt));
      for (const mat of part.mats) mat.emissiveIntensity = part.glow * 0.2;
    }

    const pos = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      let y = pos.getY(i) + dustSpeed[i] * dt * (reduced ? 0 : 1);
      if (y > 23) y = -23;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    dust.rotation.y = p * 0.4;

    renderer.render(scene, camera);

    // Copy beats: each fades on its own window, read from data-beat="in,out".
    for (const el of beats) {
      const [a, bOut] = el.dataset.beat!.split(',').map(Number);
      const o = smooth(a, a + 0.06, p) * (1 - smooth(bOut - 0.06, bOut, p));
      const k = o.toFixed(3);
      if (beatState.get(el) === k) continue;
      beatState.set(el, k);
      el.style.opacity = k;
      el.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    }

    // Callouts follow their parts on screen.
    let active = -1;
    callouts.forEach((c, i) => {
      if (p >= c.at) active = i;
    });
    const placed: { c: Callout; x: number; y: number; top: number; h: number; shown: number }[] = [];
    for (const [i, c] of callouts.entries()) {
      c.el.classList.toggle('is-focus', !!selected && selected.callout === c.el.dataset.callout);
      const o = smooth(c.at, c.at + 0.05, p) * (1 - smooth(0.74, 0.79, p));
      const shown = compact ? (i === active ? o : 0) : o;
      c.el.style.opacity = shown.toFixed(3);
      c.el.style.visibility = shown < 0.01 ? 'hidden' : 'visible';
      if (compact || shown < 0.01) {
        c.line.style.opacity = c.dot.style.opacity = '0';
        if (compact) c.el.style.transform = '';
        continue;
      }
      c.marker.getWorldPosition(tmp);
      tmp.x += c.side * c.r * MM;
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W;
      const y = (-tmp.y * 0.5 + 0.5) * H;
      const h = c.el.offsetHeight;
      placed.push({ c, x, y, top: y - h / 2, h, shown });
    }
    for (const sideOf of [-1, 1]) {
      const col = placed.filter((k) => k.c.side === sideOf).sort((a, bb) => a.y - bb.y);
      if (col[0]) col[0].top = Math.max(col[0].top, titleBottom + 16);
      for (let k = 1; k < col.length; k++) col[k].top = Math.max(col[k].top, col[k - 1].top + col[k - 1].h + 14);
      // If the column now runs off the bottom, slide it back up.
      const last = col[col.length - 1];
      const over = last ? last.top + last.h - (H - 16) : 0;
      if (over > 0) col.forEach((k) => (k.top -= over));
    }
    const reach = Math.min(150, W * 0.11);
    for (const { c, x, y, top, h, shown } of placed) {
      const w = c.el.offsetWidth;
      // Labels sit in a column clear of the turbine: past the dot, and past the column edge.
      const lx = c.side > 0 ? Math.max(x + reach, W * 0.62) : Math.min(x - reach, W * 0.38);
      const ly = top + h / 2;
      const left = clamp(c.side > 0 ? lx + 12 : lx - 12 - w, 16, W - w - 16);
      c.el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      // Out level from the dot, then an elbow to the label.
      const drawn = smooth(c.at, c.at + 0.035, p);
      const ex = lerp(x, lx, 0.45);
      const end = { x: lerp(x, lx, drawn), y: lerp(y, ly, smooth(0.45, 1, drawn)) };
      c.line.setAttribute('d', `M${x},${y} L${lerp(x, ex, Math.min(1, drawn / 0.45))},${y} L${end.x},${end.y}`);
      c.dot.setAttribute('cx', String(x));
      c.dot.setAttribute('cy', String(y));
      c.line.style.opacity = c.dot.style.opacity = shown.toFixed(3);
    }
    // Part label: shown for the chosen (else hovered) part while the guided labels are away.
    const guided = smooth(0.38, 0.42, p) * (1 - smooth(0.74, 0.79, p));
    const focus = guided < 0.5 ? (selected ?? hovered) : null;
    if (focus && focus !== tipFor) {
      tip.querySelector('strong')!.textContent = focus.name;
      tip.querySelector('span')!.textContent = focus.note;
    }
    tipFor = focus ?? tipFor;
    tip.classList.toggle('is-on', !!focus);
    if (tipFor) {
      centreOf(tipFor).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W;
      const y = (-tmp.y * 0.5 + 0.5) * H;
      const tw = tip.offsetWidth;
      const left = x + 90 + tw > W - 16 ? x - 90 - tw : x + 90;
      tip.style.transform = `translate3d(${clamp(left, 16, W - tw - 16)}px, ${clamp(y - tip.offsetHeight / 2, 90, H - tip.offsetHeight - 16)}px, 0)`;
    }
    // The "drag / click" hint sits under the turbine in the hero.
    if (hint) {
      footMarker.getWorldPosition(tmp);
      tmp.project(camera);
      hint.style.left = `${clamp((tmp.x * 0.5 + 0.5) * W, 140, W - 140)}px`;
      hint.style.top = `${clamp((-tmp.y * 0.5 + 0.5) * H + 22, 0, H - 60)}px`;
      hint.classList.toggle('is-used', user.yaw !== 0 || !!selected);
    }
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (!visible || document.hidden) return;
      frame();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  // For automated captures (the before/after video): where each part sits on screen right now.
  (window as unknown as { __stage?: unknown }).__stage = {
    parts: () => {
      camera.updateMatrixWorld();
      return parts.map((part) => {
        centreOf(part).project(camera);
        return { name: part.name, x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H };
      });
    },
  };
  stage.classList.add('is-ready');
  loop();
}
