import * as THREE from 'three';
import { PartBatch, extrude, trim } from './armorKit';
import { addBarrel, addCrate, addLantern, addLine, createFlame, sagLine, type Flame } from './propsKit';
import { createWoodPlankTexture } from './textures';

/**
 * Extra set dressing for the Lantern Ward Alley: half-timbered upper stories with braces,
 * jetty brackets, mullioned windows with shutters and flower boxes, arched doors and lit shop
 * windows, chimneys, painted hanging signs (a tavern and a fencing master), iron wall lanterns
 * with live flames, a center gutter and rain puddles, a washing line across the alley, barrels
 * and a handcart, a carved arch at the end of the street and a moon over the rooftops.
 * The far end of the alley stays dark, so the duelist's silhouette reads against it.
 */

/** The four townhouses, matching environments.ts. Local +Z faces the alley. */
const HOUSES = [
  { x: -6.2, z: -2.0, rotY: Math.PI * 0.5 },
  { x: -6.2, z: -8.5, rotY: Math.PI * 0.5 },
  { x: 6.2, z: -2.0, rotY: -Math.PI * 0.5 },
  { x: 6.2, z: -8.5, rotY: -Math.PI * 0.5 },
];

function signTexture(kind: 'tavern' | 'fencing'): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = kind === 'tavern' ? '#2f4a3a' : '#5a2430';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d0a24c';
  g.lineWidth = 8;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#e3c27a';
  g.strokeStyle = '#e3c27a';
  if (kind === 'tavern') {
    // Foaming tankard
    g.fillRect(w / 2 - 34, h / 2 - 28, 56, 70);
    g.lineWidth = 9;
    g.beginPath();
    g.arc(w / 2 + 26, h / 2 + 6, 20, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    g.fillStyle = '#f4efe2';
    for (const [dx, r] of [[-24, 14], [-4, 17], [16, 13]]) {
      g.beginPath();
      g.arc(w / 2 + dx, h / 2 - 32, r, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Crossed rapiers over a fencing mask
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(w / 2 - s * 70, h / 2 + 50);
      g.lineTo(w / 2 + s * 70, h / 2 - 50);
      g.stroke();
      g.beginPath();
      g.arc(w / 2 - s * 56, h / 2 + 40, 12, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#1b1416';
    g.beginPath();
    g.ellipse(w / 2, h / 2, 24, 30, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#8b8d91';
    g.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(w / 2 + i * 6, h / 2 - 26);
      g.lineTo(w / 2 + i * 6, h / 2 + 26);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function archShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}

export interface StreetDetailsInput {
  group: THREE.Group;
  plasterMat: THREE.MeshStandardMaterial;
  timberMat: THREE.MeshStandardMaterial;
  windowGlowMat: THREE.MeshBasicMaterial;
  archMat: THREE.MeshStandardMaterial;
  lanternLights: THREE.PointLight[];
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  getAccentScale: () => number;
}

export function addStreetDetails(inp: StreetDetailsInput): { update: (elapsed: number, dt: number) => void; dispose: () => void } {
  const { group, timberMat, windowGlowMat, archMat } = inp;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const batch = new PartBatch();
  const flushInto = (parent: THREE.Object3D, castShadow = false) => {
    batch.flush(parent, castShadow).forEach((m) => track(m.geometry));
  };

  const woodTex = createWoodPlankTexture('#5c3d24', '#24170d', 1, 1, inp.maxAnisotropy);
  track(woodTex.map);
  track(woodTex.bumpMap);
  const wood = track(new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.03, roughness: 0.82 }));
  const iron = track(new THREE.MeshStandardMaterial({ color: 0x1f1f22, metalness: 0.7, roughness: 0.5 }));
  const stone = track(new THREE.MeshStandardMaterial({ color: 0x6a645c, roughness: 0.9 }));
  const dark = track(new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 1 }));
  const shutterMat = track(new THREE.MeshStandardMaterial({ color: 0x2c4a52, roughness: 0.8 }));
  const leaf = track(new THREE.MeshStandardMaterial({ color: 0x2f5a2a, roughness: 0.9 }));
  const bloom = track(new THREE.MeshStandardMaterial({ color: 0xb0303a, roughness: 0.8 }));
  const glass = track(new THREE.MeshBasicMaterial({ color: 0xffc46a }));
  const rope = track(new THREE.MeshStandardMaterial({ color: 0x6b5d48, roughness: 0.95 }));

  // ---------- TOWNHOUSE FACADES ----------
  const signs: Array<{ pivot: THREE.Object3D; seed: number }> = [];
  HOUSES.forEach((hp, hi) => {
    const house = new THREE.Group();
    house.position.set(hp.x, 0, hp.z);
    house.rotation.y = hp.rotY;
    group.add(house);
    const UF = 2.42; // upper facade front (local z)
    const LF = 1.92; // lower facade front

    // Half-timbering on the upper story: posts, rails and braces
    for (const x of [-2.85, -1.45, 1.45, 2.85]) {
      batch.add(new THREE.BoxGeometry(0.18, 3.1, 0.08), timberMat, { pos: [x, 4.95, UF + 0.03] });
    }
    for (const x of [-0.72, 0.72]) {
      batch.add(new THREE.BoxGeometry(0.14, 3.1, 0.08), timberMat, { pos: [x, 4.95, UF + 0.03] });
    }
    for (const y of [4.05, 5.6, 6.42]) {
      batch.add(new THREE.BoxGeometry(5.8, 0.14, 0.08), timberMat, { pos: [0, y, UF + 0.035] });
    }
    for (const [x0, s] of [[-2.15, 1], [2.15, -1]] as Array<[number, number]>) {
      batch.add(new THREE.BoxGeometry(0.12, 1.7, 0.07), timberMat, { pos: [x0, 4.82, UF + 0.04], rot: [0, 0, s * 0.62] });
      batch.add(new THREE.BoxGeometry(0.12, 1.0, 0.07), timberMat, { pos: [x0, 6.0, UF + 0.04], rot: [0, 0, -s * 0.85] });
    }
    // Jetty brackets under the overhang
    for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) {
      batch.add(new THREE.BoxGeometry(0.12, 0.12, 0.62), timberMat, { pos: [x, 3.05, LF + 0.22], rot: [0.72, 0, 0] });
    }
    // Mullioned window with frame, open shutters and a flower box
    batch.add(new THREE.BoxGeometry(1.3, 0.1, 0.12), timberMat, { pos: [0, 5.5, UF + 0.07] });
    batch.add(new THREE.BoxGeometry(1.3, 0.1, 0.16), timberMat, { pos: [0, 4.12, UF + 0.09] });
    batch.add(new THREE.BoxGeometry(0.05, 1.3, 0.06), iron, { pos: [0, 4.8, UF + 0.08] });
    batch.add(new THREE.BoxGeometry(1.1, 0.05, 0.06), iron, { pos: [0, 4.85, UF + 0.08] });
    for (const s of [-1, 1]) {
      batch.add(new THREE.BoxGeometry(0.58, 1.3, 0.05), shutterMat, {
        pos: [s * 0.92, 4.8, UF + 0.22],
        rot: [0, s * -0.75, 0],
      });
    }
    batch.add(new THREE.BoxGeometry(1.25, 0.2, 0.25), wood, { pos: [0, 4.0, UF + 0.2] });
    for (let k = 0; k < 6; k++) {
      const x = -0.5 + k * 0.2;
      batch.add(new THREE.SphereGeometry(0.1, 7, 5), leaf, { pos: [x, 4.17, UF + 0.22], scale: [1, 0.8, 1] });
      if (k % 2 === 0) batch.add(new THREE.SphereGeometry(0.045, 6, 4), bloom, { pos: [x + 0.05, 4.26, UF + 0.3] });
    }
    // Ground floor: arched door, lit shop window, stone plinth
    const doorX = hi % 2 === 0 ? -1.5 : 1.5;
    const shopX = -doorX * 0.85;
    batch.add(extrude(archShape(1.0, 2.1), 0.06), dark, { pos: [doorX, 0, LF + 0.01] });
    const doorFrame = archShape(1.28, 2.3);
    doorFrame.holes.push(archShape(1.0, 2.1) as unknown as THREE.Path);
    batch.add(extrude(doorFrame, 0.12), stone, { pos: [doorX, 0, LF] });
    for (const y of [0.5, 1.5]) {
      batch.add(new THREE.BoxGeometry(0.55, 0.05, 0.03), iron, { pos: [doorX - 0.2, y, LF + 0.08] });
    }
    batch.add(new THREE.BoxGeometry(1.4, 1.0, 0.04), windowGlowMat, { pos: [shopX, 1.55, LF + 0.02] });
    batch.add(new THREE.BoxGeometry(1.55, 1.15, 0.06), timberMat, { pos: [shopX, 1.55, LF + 0.005] });
    for (let k = -1; k <= 1; k++) {
      batch.add(new THREE.BoxGeometry(0.04, 1.0, 0.06), timberMat, { pos: [shopX + k * 0.46, 1.55, LF + 0.05] });
    }
    batch.add(new THREE.BoxGeometry(1.4, 0.04, 0.06), timberMat, { pos: [shopX, 1.55, LF + 0.05] });
    batch.add(new THREE.BoxGeometry(5.62, 0.45, 0.1), stone, { pos: [0, 0.22, LF + 0.03] });
    // Chimney
    batch.add(new THREE.BoxGeometry(0.6, 2.2, 0.6), stone, { pos: [1.5, 8.4, -0.6] });
    batch.add(new THREE.BoxGeometry(0.75, 0.15, 0.75), stone, { pos: [1.5, 9.55, -0.6] });
    flushInto(house, !inp.isSoftwareGl);

    // Hanging signs on two of the houses, swinging on iron brackets
    if (hi === 0 || hi === 3) {
      const bracket = new THREE.Group();
      bracket.position.set(hi === 0 ? 2.2 : -2.2, 3.75, UF);
      house.add(bracket);
      batch.add(new THREE.BoxGeometry(0.05, 0.05, 1.1), iron, { pos: [0, 0, 0.55] });
      batch.add(trim([[0, -0.5, 0.02], [0, -0.25, 0.4], [0, 0, 0.8]], 0.02), iron);
      flushInto(bracket);
      const tex = track(signTexture(hi === 0 ? 'tavern' : 'fencing'));
      const signMat = track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
      const pivot = new THREE.Group();
      pivot.position.set(0, -0.02, 0.85);
      bracket.add(pivot);
      const sign = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.5, 0.8)), [
        signMat,
        signMat,
        wood,
        wood,
        wood,
        wood,
      ]);
      sign.position.y = -0.33;
      pivot.add(sign);
      signs.push({ pivot, seed: hi });
    }
  });

  // ---------- WALL LANTERNS at the existing warm lights ----------
  const flames: Flame[] = [];
  inp.lanternLights.forEach((light, i) => {
    const side = light.position.x < 0 ? -1 : 1;
    const lx = side * 3.45;
    const lz = light.position.z;
    batch.add(new THREE.BoxGeometry(0.42, 0.05, 0.05), iron, { pos: [lx + side * 0.2, 3.95, lz] });
    batch.add(trim([[lx + side * 0.38, 3.6, lz], [lx + side * 0.2, 3.75, lz], [lx + side * 0.02, 3.92, lz]], 0.018), iron);
    const glassCenter = addLantern(batch, iron, glass, lx, 3.2, lz, 1.2);
    light.position.copy(glassCenter).add(new THREE.Vector3(-side * 0.25, 0, 0));
    flames.push(createFlame(group, glassCenter.clone().add(new THREE.Vector3(0, -0.15, 0)), { scale: 0.42, seed: i * 2 }));
  });

  // ---------- STREET: gutter, puddles, props, washing line ----------
  batch.add(new THREE.BoxGeometry(0.55, 0.02, 30), dark, { pos: [0, 0.005, -6] });
  const puddleMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.05, metalness: 0.8, transparent: true, opacity: 0.85 }),
  );
  for (const [x, z, r] of [[-2.4, -3.6, 0.7], [1.9, -9.5, 0.9], [2.8, 1.2, 0.5], [-1.1, -12.0, 0.8]] as Array<[number, number, number]>) {
    batch.add(new THREE.CircleGeometry(r, 20), puddleMat, { pos: [x, 0.012, z], rot: [-Math.PI / 2, 0, 0], scale: [1.4, 1, 1], order: 'XYZ' });
  }
  addBarrel(batch, wood, iron, -3.6, 0, -5.4, 0.3);
  addBarrel(batch, wood, iron, -3.25, 0, -6.1, 1.3, 0.85);
  addCrate(batch, wood, iron, 3.55, 0, -10.2, 0.75, 0.2);
  addCrate(batch, wood, iron, 3.45, 0.75, -10.15, 0.5, -0.3);
  // Handcart leaning by the right-hand houses
  batch.add(new THREE.BoxGeometry(1.0, 0.35, 1.5), wood, { pos: [3.4, 0.62, -7.3], rot: [0, 0.15, 0] });
  for (const dz of [-0.35]) {
    batch.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), wood, {
      pos: [2.85, 0.42, -7.3 + dz],
      rot: [0, 0, Math.PI / 2],
      order: 'XYZ',
    });
    batch.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), wood, {
      pos: [3.95, 0.42, -7.3 + dz],
      rot: [0, 0, Math.PI / 2],
      order: 'XYZ',
    });
  }
  batch.add(new THREE.BoxGeometry(0.06, 0.06, 1.5), wood, { pos: [3.15, 0.55, -6.0], rot: [0.35, 0.15, 0] });
  batch.add(new THREE.BoxGeometry(0.06, 0.06, 1.5), wood, { pos: [3.7, 0.55, -6.0], rot: [0.35, 0.15, 0] });

  // Washing line strung between the upper stories
  const lineA: [number, number, number] = [-3.78, 6.0, -6.6];
  const lineB: [number, number, number] = [3.78, 6.0, -6.6];
  const linePts = sagLine(lineA, lineB, 0.45, 12);
  addLine(batch, rope, linePts, 0.012);
  flushInto(group, false);

  const clothes: THREE.Mesh[] = [];
  const clothColors = [0xe6dcc8, 0x7a2f2f, 0xd9cfb4, 0x3d5566, 0xe6dcc8];
  clothColors.forEach((col, i) => {
    const t = 0.18 + i * 0.16;
    const idx = Math.round(t * 12);
    const p = linePts[idx];
    const w = 0.45 + (i % 2) * 0.2;
    const h = 0.55 + ((i * 3) % 4) * 0.08;
    const geo = track(new THREE.PlaneGeometry(w, h, 2, 3));
    geo.translate(0, -h / 2, 0);
    const mat = track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, side: THREE.DoubleSide }));
    const m = new THREE.Mesh(geo, mat);
    m.position.set(p[0], p[1] - 0.01, p[2]);
    group.add(m);
    clothes.push(m);
  });

  // ---------- CARVED ARCH at the end of the alley (kept dark inside) ----------
  const surround = archShape(5.2, 6.3);
  surround.holes.push(archShape(3.4, 5.2) as unknown as THREE.Path);
  batch.add(extrude(surround, 0.5, 0.04), archMat, { pos: [0, 0, -14.3] });
  batch.add(extrude(archShape(3.4, 5.2), 0.05), dark, { pos: [0, 0, -14.6] });
  batch.add(new THREE.BoxGeometry(0.6, 0.85, 0.65), stone, { pos: [0, 6.15, -14.05] });
  flushInto(group, false);

  // ---------- MOON over the rooftops, off to one side ----------
  const moonMat = track(new THREE.MeshBasicMaterial({ color: 0xf2ecd8, fog: false }));
  const moon = new THREE.Mesh(track(new THREE.CircleGeometry(2.2, 32)), moonMat);
  moon.position.set(14, 22, -60);
  moon.lookAt(0, 1.5, 0);
  group.add(moon);
  const haloMat = track(
    new THREE.MeshBasicMaterial({ color: 0xbfc8e8, transparent: true, opacity: 0.12, fog: false, depthWrite: false }),
  );
  const halo = new THREE.Mesh(track(new THREE.CircleGeometry(4.2, 32)), haloMat);
  halo.position.copy(moon.position).add(new THREE.Vector3(0, 0, -0.1));
  halo.lookAt(0, 1.5, 0);
  group.add(halo);

  const update = (elapsed: number) => {
    const accent = inp.getAccentScale();
    flames.forEach((f) => f.update(elapsed, accent));
    signs.forEach(({ pivot, seed }) => {
      pivot.rotation.x = Math.sin(elapsed * 1.3 + seed) * 0.08;
    });
    clothes.forEach((c, i) => {
      c.rotation.x = Math.sin(elapsed * 1.7 + i * 1.3) * 0.18;
    });
  };

  return {
    update,
    dispose: () => {
      flames.forEach((f) => f.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
