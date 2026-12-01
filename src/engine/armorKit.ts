import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Small toolkit for building detailed armor and props out of turned (lathe) plates,
 * curved trims, rivets and extruded emblems. Parts are collected per material and merged
 * into one mesh per material per body part, so a richly detailed figure stays cheap to draw.
 */

export type Vec3 = [number, number, number];

export interface Placement {
  pos?: Vec3;
  rot?: Vec3;
  scale?: Vec3 | number;
  /** Rotation order. Default 'YXZ': tilt first (X), then turn to face a direction (Y). */
  order?: THREE.EulerOrder;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

function placementMatrix(pl: Placement): THREE.Matrix4 {
  const [px, py, pz] = pl.pos ?? [0, 0, 0];
  const [rx, ry, rz] = pl.rot ?? [0, 0, 0];
  const sc = pl.scale ?? 1;
  const [sx, sy, sz] = typeof sc === 'number' ? [sc, sc, sc] : sc;
  _p.set(px, py, pz);
  _q.setFromEuler(_e.set(rx, ry, rz, pl.order ?? 'YXZ'));
  _s.set(sx, sy, sz);
  return _m.compose(_p, _q, _s);
}

/** Collects geometry per material, then merges into a few meshes on one parent group. */
export class PartBatch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, mat: THREE.Material, pl: Placement = {}): void {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()) as THREE.BufferGeometry;
    geo.dispose();
    g.clearGroups();
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    g.applyMatrix4(placementMatrix(pl));
    const list = this.parts.get(mat) ?? [];
    list.push(g);
    this.parts.set(mat, list);
  }

  /** Merge everything collected so far into `parent` and reset. */
  flush(parent: THREE.Object3D, castShadow = true): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    this.parts.forEach((geos, mat) => {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      meshes.push(mesh);
    });
    this.parts.clear();
    return meshes;
  }
}

/** A turned shape from [radius, height] pairs, revolved around the Y axis (phi 0 faces +Z). */
export function lathe(
  profile: Array<[number, number]>,
  segments = 28,
  phiStart = 0,
  phiLength = Math.PI * 2,
): THREE.BufferGeometry {
  // Lathe faces point outward only when the profile runs bottom to top.
  const ordered = profile[0][1] > profile[profile.length - 1][1] ? [...profile].reverse() : profile;
  return new THREE.LatheGeometry(
    ordered.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
    phiStart,
    phiLength,
  );
}

/** A plate sector of a lathe centered on a facing angle (0 = front, PI/2 = enemy's left / screen right). */
export function latheSector(
  profile: Array<[number, number]>,
  centerPhi: number,
  width: number,
  segments = 14,
): THREE.BufferGeometry {
  return lathe(profile, segments, centerPhi - width / 2, width);
}

/** A thin round trim (piping, ridges, edges) along a smooth curve. */
export function trim(points: Vec3[], radius: number, closed = false, radial = 6): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    closed,
    'centripetal',
  );
  return new THREE.TubeGeometry(curve, Math.max(12, points.length * 8), radius, radial, closed);
}

/** Points around an ellipse at height y (used for collar and band trims). */
export function ellipsePoints(
  rx: number,
  rz: number,
  y: number,
  count = 24,
  phiStart = 0,
  phiLength = Math.PI * 2,
): Vec3[] {
  const pts: Vec3[] = [];
  const full = Math.abs(phiLength - Math.PI * 2) < 1e-6;
  const n = full ? count : count + 1;
  for (let i = 0; i < n; i++) {
    const a = phiStart + (phiLength * i) / count;
    pts.push([Math.sin(a) * rx, y, Math.cos(a) * rz]);
  }
  return pts;
}

/** Shared small dome geometry for rivets. */
export function rivetGeo(r = 0.008): THREE.BufferGeometry {
  return new THREE.SphereGeometry(r, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.5);
}

/** Add rivets around an ellipse, each one facing outward. */
export function addRivetRing(
  batch: PartBatch,
  mat: THREE.Material,
  rx: number,
  rz: number,
  y: number,
  count: number,
  r = 0.008,
  phiStart = 0,
  phiLength = Math.PI * 2,
): void {
  const full = Math.abs(phiLength - Math.PI * 2) < 1e-6;
  for (let i = 0; i < count; i++) {
    const t = full ? i / count : count === 1 ? 0.5 : i / (count - 1);
    const a = phiStart + phiLength * t;
    // Dome points along +Y; tip it to face outward (around the ellipse normal).
    batch.add(rivetGeo(r), mat, {
      pos: [Math.sin(a) * rx, y, Math.cos(a) * rz],
      rot: [Math.PI / 2, a, 0],
    });
  }
}

/** Heater (knight's) shield outline, centered, about 1 unit tall before scaling. */
export function heaterShieldShape(w = 0.5, h = 0.6): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, h / 2);
  s.lineTo(w / 2, h / 2);
  s.lineTo(w / 2, h * 0.05);
  s.quadraticCurveTo(w / 2, -h * 0.32, 0, -h / 2);
  s.quadraticCurveTo(-w / 2, -h * 0.32, -w / 2, h * 0.05);
  s.closePath();
  return s;
}

/** A cross with flared (patty) arms. */
export function crossPattyShape(size = 0.3, waist = 0.18): THREE.Shape {
  const a = size / 2;
  const n = (a * waist) / 0.5;
  const s = new THREE.Shape();
  s.moveTo(-n, n);
  s.lineTo(-a * 0.45, a);
  s.lineTo(a * 0.45, a);
  s.lineTo(n, n);
  s.lineTo(a, a * 0.45);
  s.lineTo(a, -a * 0.45);
  s.lineTo(n, -n);
  s.lineTo(a * 0.45, -a);
  s.lineTo(-a * 0.45, -a);
  s.lineTo(-n, -n);
  s.lineTo(-a, -a * 0.45);
  s.lineTo(-a, a * 0.45);
  s.closePath();
  return s;
}

export function extrude(shape: THREE.Shape, depth: number, bevel = 0): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 10,
  });
}
