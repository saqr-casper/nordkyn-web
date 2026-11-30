import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * A high-speed dental turbine (LED, 4-hole coupling), built from numbers rather than a model file.
 * Units are millimetres. The handpiece stands on its body axis (Y): coupling at the bottom, the grip,
 * then the neck bending back to the head, whose axis (the bur's) is the head's local X.
 * Lathe profiles run round the solid anticlockwise (out along the bottom, up the outside, in across
 * the top), which keeps every face pointing out.
 */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const fract = (x: number) => x - Math.floor(x);
const tri = (x: number) => 1 - Math.abs(2 * fract(x) - 1);

function weld(g: THREE.BufferGeometry) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
}

/** A smooth lathe through the points (spline), welded at the seam. */
function lathe(points: [number, number][], segments: number, detail = 6) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(points.length * detail).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  return weld(new THREE.LatheGeometry(pts, segments));
}

/** A lathe through exact corners, for machined edges. */
function latheSharp(points: [number, number][], segments: number) {
  return weld(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments));
}

/** A surface of revolution whose radius also varies with the angle (knurls, ribs), seam shared. */
function revolved(r: (a: number, y: number) => number, y0: number, y1: number, segU: number, segV: number) {
  const pos = new Float32Array(segU * (segV + 1) * 3);
  let k = 0;
  for (let j = 0; j <= segV; j++) {
    const y = y0 + ((y1 - y0) * j) / segV;
    for (let i = 0; i < segU; i++) {
      const a = (i / segU) * Math.PI * 2;
      const rr = r(a, y);
      pos[k++] = Math.sin(a) * rr;
      pos[k++] = y;
      pos[k++] = Math.cos(a) * rr;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * segU + i;
      const b = j * segU + ((i + 1) % segU);
      idx.push(a, b, a + segU, b, b + segU, a + segU);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Lathes are built round Y; this lays one along X (+Y becomes +X). */
const alongX = (g: THREE.BufferGeometry) => g.rotateZ(-Math.PI / 2);

const merge = (gs: THREE.BufferGeometry[]) => {
  const clean = gs.map((g) => {
    const c = g.index ? g : mergeVertices(g);
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal') c.deleteAttribute(k);
    return c;
  });
  return mergeGeometries(clean)!;
};

// ---------------------------------------------------------------------------------------------
// The body: back shoulder, a long grip of fine rings, the taper toward the neck.

const bodyRadius = (y: number) => 5.05 + 0.47 * smooth(-43, -38.5, y) - 0.95 * smooth(-12, 5.2, y);

export function bodyGeometry(q: number) {
  const pts: [number, number][] = [
    [0, -44],
    [4.1, -44],
    [4.7, -43.75],
    [5.0, -43.3],
  ];
  for (let y = -43; y <= 5.2; ) {
    let r = bodyRadius(y);
    if (y > -35.2 && y < -12.8) {
      // Rings cut into the grip, fading in and out at the ends of the band.
      const t = fract((y + 35.2) / 0.9);
      const groove = smooth(0.18, 0.34, t) * (1 - smooth(0.62, 0.78, t));
      r -= 0.17 * groove * smooth(-35.2, -34.6, y) * (1 - smooth(-13.4, -12.8, y));
    }
    pts.push([r, y]);
    y += y > -35.6 && y < -12.4 ? 0.045 : 0.5;
  }
  pts.push([4.5, 5.8], [4.42, 6.25], [4.2, 6.5], [0, 6.55]);
  return latheSharp(pts, Math.round(112 * q));
}

/** The anodised ring near the back of the grip. */
export function bodyRingGeometry(q: number) {
  return latheSharp(
    [
      [5.3, -37.9],
      [5.6, -37.75],
      [5.62, -36.65],
      [5.3, -36.5],
    ],
    Math.round(112 * q),
  );
}

// ---------------------------------------------------------------------------------------------
// The coupling: back face with four tubes, a knurled grip band, the spigot into the body.

export function couplingGeometry(q: number) {
  const shell = latheSharp(
    [
      [0, -58],
      [4.25, -58],
      [4.7, -57.75],
      [4.88, -57.25],
      [4.8, -56.7],
      [4.8, -49.3],
      [4.98, -49.1],
      [4.98, -46.2],
      [4.8, -45.75],
      [4.45, -45.55],
      [4.42, -43.4],
      [4.2, -43.1],
      [0, -43.1],
    ],
    Math.round(96 * q),
  );
  // Diamond knurl: two helical grooves crossing, standing proud of the shell.
  const knurl = revolved(
    (a, y) => {
      const u = a / (Math.PI * 2);
      const h = Math.pow(tri(u * 40 + y / 0.62) * tri(u * 40 - y / 0.62), 0.8);
      return 4.78 + 0.26 * h * smooth(-56.6, -56.1, y) * (1 - smooth(-49.9, -49.4, y));
    },
    -56.6,
    -49.4,
    Math.round(400 * q),
    Math.round(110 * q),
  );
  // Midwest 4-hole: two large tubes (drive air, exhaust), two small ones (spray air, water).
  const tubes = [
    [-1.75, -0.55, 1.05],
    [1.75, -0.55, 1.05],
    [-1.25, 2.05, 0.6],
    [1.25, 2.05, 0.6],
  ].map(([x, z, r]) => {
    const t = latheSharp(
      [
        [0, -63.6],
        [r * 0.7, -63.6],
        [r, -63.35],
        [r, -57.5],
        [0, -57.5],
      ],
      Math.round(28 * q),
    );
    return t.translate(x, 0, z);
  });
  return merge([shell, knurl, ...tubes]);
}

// ---------------------------------------------------------------------------------------------
// The neck: a tapered tube that leaves the body straight and bends back by NECK.angle.

export const NECK = { length: 24, angle: THREE.MathUtils.degToRad(18), into: 3.35 };
const bend = (h: number) => NECK.angle * smooth(3, 17, h);

/** Point on the neck's centre line at height h (neck frame, origin at the body's top). */
export function neckPoint(h: number) {
  let x = 0;
  let y = 0;
  const n = 120;
  const dh = h / n;
  for (let i = 0; i < n; i++) {
    const a = bend((i + 0.5) * dh);
    x -= Math.sin(a) * dh;
    y += Math.cos(a) * dh;
  }
  return new THREE.Vector3(x, y, 0);
}

/** Where the head's centre sits, and its tilt, in the neck's frame. */
export function headFrame() {
  const end = neckPoint(NECK.length);
  const a = NECK.angle;
  return { position: end.add(new THREE.Vector3(-Math.sin(a) * NECK.into, Math.cos(a) * NECK.into, 0)), angle: a };
}

export function neckGeometry(q: number) {
  const L = NECK.length;
  const g = lathe(
    [
      [0, -0.6],
      [4.12, -0.6],
      [4.3, -0.2],
      [4.28, 2.5],
      [3.95, 8],
      [3.45, 15],
      [3.12, 21],
      [3.05, L],
      [0, L + 0.01],
    ],
    Math.round(72 * q),
    10,
  );
  // Bend it: each ring follows the centre line and turns with it.
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const cache = new Map<number, THREE.Vector3>();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const h = Math.max(0, y);
    const key = Math.round(h * 200);
    let c = cache.get(key);
    if (!c) cache.set(key, (c = neckPoint(h)));
    const a = bend(h);
    const below = Math.min(0, y); // the short spigot under the body line stays straight
    p.setXYZ(i, c.x + x * Math.cos(a), c.y + below + x * Math.sin(a), z);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------------------------
// The head (axis along its local X; +X is the bur side), its LED window and spray ports.

export const HEAD = { radius: 6.15, half: 6.3 };

export function headGeometry(q: number) {
  return alongX(
    lathe(
      [
        [0, -6.3],
        [4.7, -6.3],
        [5.65, -6.12],
        [6.1, -5.45],
        [6.15, -4],
        [6.15, 4],
        [6.1, 5.45],
        [5.65, 6.12],
        [4.7, 6.3],
        [1.7, 6.3],
        [1.15, 6.12],
        [0, 6.08],
      ],
      Math.round(96 * q),
      8,
    ),
  );
}

/** Small discs set into the bur face: the LED window, and the three spray ports around the bur. */
export function headFaceGeometry() {
  const disc = (r: number, ang: number, dist: number) => {
    const g = new THREE.CircleGeometry(r, 28);
    g.rotateY(Math.PI / 2);
    g.translate(HEAD.half + 0.05, Math.sin(ang) * dist, Math.cos(ang) * dist);
    return g;
  };
  const led = disc(0.72, -Math.PI / 2, 3.45);
  const ports = merge([disc(0.34, Math.PI / 2, 3.2), disc(0.34, Math.PI / 2 + 2.1, 3.2), disc(0.34, Math.PI / 2 - 2.1, 3.2)]);
  return { led, ports };
}

// ---------------------------------------------------------------------------------------------
// The rotor cartridge: push-button cap, two bearings, the turbine wheel, the spindle.

export function rotorGeometry(q: number) {
  const seg = Math.round(64 * q);
  const cap = latheSharp(
    [
      [0, -6.95],
      [3.3, -6.9],
      [4.3, -6.75],
      [4.7, -6.5],
      [4.76, -6.2],
      [4.76, -5.8],
      [0, -5.8],
    ],
    Math.round(96 * q),
  );
  const spindle = latheSharp(
    [
      [0, -5.8],
      [1.12, -5.8],
      [1.12, 5.6],
      [0.95, 5.85],
      [0, 5.85],
    ],
    seg,
  );
  const bearing = (y: number) =>
    merge([
      latheSharp(
        [
          [2.4, y - 0.75],
          [2.95, y - 0.75],
          [2.95, y + 0.75],
          [2.4, y + 0.75],
          [2.4, y - 0.75],
        ],
        seg,
      ),
      latheSharp(
        [
          [1.12, y - 0.75],
          [1.62, y - 0.75],
          [1.62, y + 0.75],
          [1.12, y + 0.75],
        ],
        seg,
      ),
    ]);
  const steel = merge([cap, spindle, bearing(-4.1), bearing(4.1)]);
  // Bearing balls (ceramic, dark).
  const balls: THREE.BufferGeometry[] = [];
  for (const y of [-4.1, 4.1]) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      balls.push(new THREE.SphereGeometry(0.42, 12, 8).translate(Math.sin(a) * 2.01, y, Math.cos(a) * 2.01));
    }
  }
  // The turbine wheel: a hub and cupped blades, pitched like a fan.
  const hub = latheSharp(
    [
      [1.1, -1.5],
      [2.3, -1.5],
      [2.3, 1.5],
      [1.1, 1.5],
    ],
    seg,
  );
  const blades: THREE.BufferGeometry[] = [hub];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const b = new THREE.BoxGeometry(0.34, 2.7, 2.45, 1, 1, 1);
    // Pitch each blade about its own radial line (the Z axis here), then set it round the hub.
    b.translate(0, 0, 3.45).rotateZ(0.42).rotateY((i / n) * Math.PI * 2);
    blades.push(b);
  }
  const ring = latheSharp(
    [
      [4.55, -1.45],
      [4.8, -1.45],
      [4.8, 1.45],
      [4.55, 1.45],
      [4.55, -1.45],
    ],
    seg,
  );
  blades.push(ring);
  return {
    steel: alongX(steel),
    balls: alongX(merge(balls)),
    wheel: alongX(merge(blades)),
  };
}

// ---------------------------------------------------------------------------------------------
// The bur: FG shank, grit ring, diamond-coated working end. Starts inside the rotor.

export const BUR = { start: -4, end: 15.2, workFrom: 8.5 };

export function burGeometry(q: number) {
  const seg = Math.round(40 * q);
  const shank = latheSharp(
    [
      [0, BUR.start],
      [0.72, BUR.start],
      [0.8, BUR.start + 0.1],
      [0.8, 6.95],
      [0, 6.95],
    ],
    seg,
  );
  const ring = latheSharp(
    [
      [0, 6.95],
      [0.82, 6.95],
      [0.82, 7.6],
      [0, 7.6],
    ],
    seg,
  );
  // Neck, then a slightly tapered cylinder with a rounded tip, its surface gritty.
  const work = lathe(
    [
      [0, 7.6],
      [0.8, 7.6],
      [0.5, 8.0],
      [0.5, 8.3],
      [0.92, 8.6],
      [0.9, 11],
      [0.82, 13.6],
      [0.66, 14.7],
      [0.34, 15.12],
      [0, BUR.end],
    ],
    Math.round(56 * q),
    10,
  );
  const p = work.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < BUR.workFrom) continue;
    const x = p.getX(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-3) continue;
    const a = Math.atan2(z, x);
    const grit = 0.045 * (Math.sin(a * 23 + y * 17.3) * Math.sin(a * 31 - y * 23.1) + Math.sin(y * 41 + a * 7));
    const k = (r + grit * smooth(BUR.workFrom, BUR.workFrom + 0.3, y)) / r;
    p.setXYZ(i, x * k, y, z * k);
  }
  work.computeVertexNormals();
  return { shank: alongX(shank), ring: alongX(ring), work: alongX(work) };
}
