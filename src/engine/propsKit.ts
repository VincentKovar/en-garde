import * as THREE from 'three';
import { PartBatch, lathe, trim } from './armorKit';

/** Shared set-dressing props for the arenas: barrels, crates, rope, lanterns and live flames. */

export function addBarrel(
  batch: PartBatch,
  wood: THREE.Material,
  iron: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  scale = 1,
): void {
  const s = scale;
  batch.add(lathe([[0.3 * s, 0], [0.36 * s, 0.2 * s], [0.38 * s, 0.45 * s], [0.36 * s, 0.7 * s], [0.3 * s, 0.9 * s]], 16), wood, {
    pos: [x, y, z],
    rot: [0, rotY, 0],
  });
  for (const h of [0.12, 0.3, 0.6, 0.78]) {
    const r = (h < 0.2 || h > 0.7 ? 0.335 : 0.372) * s;
    batch.add(new THREE.TorusGeometry(r, 0.014 * s, 4, 18), iron, {
      pos: [x, y + h * s, z],
      rot: [Math.PI / 2, 0, 0],
      order: 'XYZ',
    });
  }
  batch.add(new THREE.CircleGeometry(0.3 * s, 16), wood, {
    pos: [x, y + 0.9 * s, z],
    rot: [-Math.PI / 2, 0, 0],
    order: 'XYZ',
  });
}

export function addCrate(
  batch: PartBatch,
  wood: THREE.Material,
  band: THREE.Material,
  x: number,
  y: number,
  z: number,
  size: number,
  rotY = 0,
): void {
  batch.add(new THREE.BoxGeometry(size, size, size), wood, { pos: [x, y + size / 2, z], rot: [0, rotY, 0] });
  for (const dy of [0.04, size - 0.04]) {
    batch.add(new THREE.BoxGeometry(size + 0.02, 0.06, size + 0.02), band, { pos: [x, y + dy, z], rot: [0, rotY, 0] });
  }
}

/** A flat coil of rope lying on the deck or ground. */
export function addRopeCoil(batch: PartBatch, rope: THREE.Material, x: number, y: number, z: number, r = 0.32): void {
  for (let i = 0; i < 4; i++) {
    batch.add(new THREE.TorusGeometry(r - i * 0.05, 0.028, 5, 20), rope, {
      pos: [x, y + 0.028 + (i % 2) * 0.012, z],
      rot: [Math.PI / 2, 0, 0],
      order: 'XYZ',
    });
  }
}

/** Iron-framed lantern body (glass panes glow). Bottom-centered at (x, y, z). Returns the glass center. */
export function addLantern(
  batch: PartBatch,
  iron: THREE.Material,
  glass: THREE.Material,
  x: number,
  y: number,
  z: number,
  s = 1,
): THREE.Vector3 {
  batch.add(new THREE.CylinderGeometry(0.12 * s, 0.14 * s, 0.05 * s, 8), iron, { pos: [x, y + 0.025 * s, z] });
  batch.add(new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 0.26 * s, 8), glass, { pos: [x, y + 0.18 * s, z] });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    batch.add(new THREE.BoxGeometry(0.018 * s, 0.28 * s, 0.018 * s), iron, {
      pos: [x + Math.sin(a) * 0.1 * s, y + 0.18 * s, z + Math.cos(a) * 0.1 * s],
    });
  }
  batch.add(new THREE.ConeGeometry(0.15 * s, 0.14 * s, 8), iron, { pos: [x, y + 0.38 * s, z] });
  batch.add(new THREE.TorusGeometry(0.04 * s, 0.01 * s, 5, 10), iron, { pos: [x, y + 0.48 * s, z] });
  return new THREE.Vector3(x, y + 0.18 * s, z);
}

/** A rope or chain hanging between points. */
export function addLine(batch: PartBatch, mat: THREE.Material, pts: Array<[number, number, number]>, r = 0.015): void {
  batch.add(trim(pts, r, false, 4), mat);
}

/** A sagging line between two points (rigging, washing lines). */
export function sagLine(
  a: [number, number, number],
  b: [number, number, number],
  sag: number,
  n = 6,
): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]);
  }
  return pts;
}

export interface Flame {
  object: THREE.Object3D;
  update: (elapsed: number, accent: number) => void;
  dispose: () => void;
}

/** A flickering flame (two additive cones) with an optional warm point light. */
export function createFlame(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  o: { scale?: number; light?: { intensity: number; distance: number }; seed?: number; color?: number } = {},
): Flame {
  const s = o.scale ?? 1;
  const seed = o.seed ?? 0;
  const outerMat = new THREE.MeshBasicMaterial({
    color: o.color ?? 0xffa040,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff1c0,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerGeo = new THREE.ConeGeometry(0.11 * s, 0.42 * s, 10, 1, true);
  const coreGeo = new THREE.ConeGeometry(0.055 * s, 0.22 * s, 8, 1, true);
  const flame = new THREE.Mesh(outerGeo, outerMat);
  flame.position.copy(pos).add(new THREE.Vector3(0, 0.19 * s, 0));
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = -0.07 * s;
  flame.add(core);
  parent.add(flame);
  let light: THREE.PointLight | null = null;
  if (o.light) {
    light = new THREE.PointLight(o.color ?? 0xff9a3c, o.light.intensity, o.light.distance, 1.7);
    light.position.copy(pos).add(new THREE.Vector3(0, 0.35 * s, 0));
    parent.add(light);
  }
  const base = o.light?.intensity ?? 0;
  return {
    object: flame,
    update: (elapsed, accent) => {
      const flick = 0.85 + Math.sin(elapsed * 11 + seed * 3) * 0.08 + Math.sin(elapsed * 23.7 + seed) * 0.07;
      flame.scale.set(1, flick, 1);
      if (light) light.intensity = base * accent * (0.8 + flick * 0.25);
    },
    dispose: () => {
      outerMat.dispose();
      coreMat.dispose();
      outerGeo.dispose();
      coreGeo.dispose();
    },
  };
}

/** Points drifting in a box: dust, snow or embers. */
export function createParticles(
  parent: THREE.Object3D,
  o: {
    count: number;
    min: [number, number, number];
    max: [number, number, number];
    color: number;
    size: number;
    opacity: number;
    /** Units per second downward (snow) or upward (embers, negative). */
    fall?: number;
    drift?: number;
    additive?: boolean;
  },
): { update: (elapsed: number, dt: number) => void; dispose: () => void } {
  const n = o.count;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  const span = [o.max[0] - o.min[0], o.max[1] - o.min[1], o.max[2] - o.min[2]];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = o.min[k] + Math.random() * span[k];
    seed[i] = Math.random() * 100;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // Soft round dot, so particles read as flakes and sparks rather than squares
  const dotCanvas = document.createElement('canvas');
  dotCanvas.width = 32;
  dotCanvas.height = 32;
  const dg = dotCanvas.getContext('2d')!;
  const grad = dg.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  dg.fillStyle = grad;
  dg.fillRect(0, 0, 32, 32);
  const dot = new THREE.CanvasTexture(dotCanvas);
  const mat = new THREE.PointsMaterial({
    map: dot,
    alphaTest: 0.02,
    color: o.color,
    size: o.size * 1.6,
    transparent: true,
    opacity: o.opacity,
    depthWrite: false,
    blending: o.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  if (n > 0) parent.add(pts);
  const fall = o.fall ?? 0;
  const drift = o.drift ?? 0.2;
  return {
    update: (elapsed, dt) => {
      if (n === 0) return;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        pos[j] += Math.sin(elapsed * 0.6 + seed[i]) * drift * dt;
        pos[j + 2] += Math.cos(elapsed * 0.5 + seed[i] * 1.3) * drift * dt;
        pos[j + 1] -= fall * dt * (0.7 + (seed[i] % 1) * 0.6);
        if (pos[j + 1] < o.min[1]) pos[j + 1] = o.max[1];
        if (pos[j + 1] > o.max[1]) pos[j + 1] = o.min[1];
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
      dot.dispose();
    },
  };
}
