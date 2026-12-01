import * as THREE from 'three';
import { PartBatch, lathe } from './armorKit';
import { createFlame, createParticles, type Flame } from './propsKit';

/**
 * Extra set dressing for the Icy Caverns: a glowing rune circle under the duel, clusters of
 * hexagonal ice crystals, ruined stone columns half-sealed in ice, a carved rune-stone,
 * snow-capped boulders and drifts framing the cave, an iron tripod brazier with live fire and
 * rising embers, falling snow, and a cool rim light that outlines Warden Kael from behind.
 */

function runeCircleTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const m = size / 2;
  g.strokeStyle = 'rgba(140,230,255,0.9)';
  g.fillStyle = 'rgba(140,230,255,0.9)';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(m, m, size * 0.47, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(m, m, size * 0.4, 0, Math.PI * 2);
  g.stroke();
  // Runic marks between the two rings (simple angular strokes, not a real alphabet)
  const marks = 24;
  for (let i = 0; i < marks; i++) {
    const a = (i / marks) * Math.PI * 2;
    g.save();
    g.translate(m + Math.cos(a) * size * 0.435, m + Math.sin(a) * size * 0.435);
    g.rotate(a + Math.PI / 2);
    g.lineWidth = 3;
    g.beginPath();
    const v = i % 4;
    g.moveTo(0, -12);
    g.lineTo(0, 12);
    if (v === 0) {
      g.moveTo(0, -12);
      g.lineTo(8, -4);
    } else if (v === 1) {
      g.moveTo(-7, -6);
      g.lineTo(7, 6);
    } else if (v === 2) {
      g.moveTo(0, 0);
      g.lineTo(-8, -8);
      g.moveTo(0, 0);
      g.lineTo(8, -8);
    } else {
      g.moveTo(0, -4);
      g.lineTo(8, 4);
      g.lineTo(0, 12);
    }
    g.stroke();
    g.restore();
  }
  // Six-pointed snowflake star in the middle, faint
  g.globalAlpha = 0.45;
  g.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.moveTo(m, m);
    g.lineTo(m + Math.cos(a) * size * 0.3, m + Math.sin(a) * size * 0.3);
    g.stroke();
    for (const t of [0.15, 0.22]) {
      const bx = m + Math.cos(a) * size * t;
      const by = m + Math.sin(a) * size * t;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(bx + Math.cos(a + s * 0.7) * 22, by + Math.sin(a + s * 0.7) * 22);
        g.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function runeStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 256);
  g.strokeStyle = '#8fe6ff';
  g.lineWidth = 5;
  g.lineCap = 'round';
  // A carved serpent-knot band and a column of angular marks
  g.beginPath();
  for (let y = 20; y < 236; y += 4) {
    const x = 64 + Math.sin(y * 0.06) * 34;
    if (y === 20) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  g.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const y = 36 + i * 34;
    g.beginPath();
    g.moveTo(58, y - 10);
    g.lineTo(58, y + 10);
    g.moveTo(58, y - 10 + (i % 3) * 6);
    g.lineTo(70, y - 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface CavernDetailsInput {
  group: THREE.Group;
  brazierLight: THREE.PointLight;
  isSoftwareGl: boolean;
  getAccentScale: () => number;
}

export function addCavernDetails(inp: CavernDetailsInput): { update: (elapsed: number, dt: number) => void; dispose: () => void } {
  const { group } = inp;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const batch = new PartBatch();
  const flushInto = (parent: THREE.Object3D, castShadow = false) => {
    batch.flush(parent, castShadow).forEach((m) => track(m.geometry));
  };

  const crystal = track(
    new THREE.MeshStandardMaterial({
      color: 0x8adfff,
      emissive: new THREE.Color(0x1d7fb0),
      emissiveIntensity: 0.7,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const iceShell = track(
    new THREE.MeshStandardMaterial({
      color: 0xbfeeff,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  const slate = track(new THREE.MeshStandardMaterial({ color: 0x3a4652, roughness: 0.92, flatShading: true }));
  const stone = track(new THREE.MeshStandardMaterial({ color: 0x6f7a84, roughness: 0.88 }));
  const snow = track(new THREE.MeshStandardMaterial({ color: 0xf1f6fb, roughness: 0.95 }));
  const iron = track(new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.8, roughness: 0.45 }));
  const coal = track(new THREE.MeshBasicMaterial({ color: 0xff6a2a }));

  // ---------- RUNE CIRCLE under the duel ----------
  const runeTex = track(runeCircleTexture());
  const runeMat = track(
    new THREE.MeshBasicMaterial({
      map: runeTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const runes = new THREE.Mesh(track(new THREE.CircleGeometry(3.6, 48)), runeMat);
  runes.rotation.x = -Math.PI / 2;
  runes.position.set(0, 0.012, -0.8);
  group.add(runes);

  // ---------- CRYSTAL CLUSTERS around the edge of the arena ----------
  const cluster = (x: number, z: number, size: number, seed: number) => {
    const n = 3 + (seed % 3);
    for (let k = 0; k < n; k++) {
      const h = size * (0.6 + ((seed * 7 + k * 13) % 10) / 12);
      const r = size * 0.14 * (0.7 + ((seed + k * 3) % 4) * 0.15);
      const tiltX = Math.sin(seed + k * 2.1) * 0.45;
      const tiltZ = Math.cos(seed * 1.3 + k * 1.7) * 0.45;
      const ox = Math.sin(k * 2.4 + seed) * size * 0.18;
      const oz = Math.cos(k * 2.4 + seed) * size * 0.18;
      batch.add(new THREE.CylinderGeometry(r, r * 1.05, h, 6), crystal, {
        pos: [x + ox, h / 2 - 0.05, z + oz],
        rot: [tiltX, k, tiltZ],
        order: 'XYZ',
      });
      // Pointed tip, offset along the tilted axis
      const up = new THREE.Vector3(0, h / 2 + r * 0.9, 0).applyEuler(new THREE.Euler(tiltX, k, tiltZ, 'XYZ'));
      batch.add(new THREE.ConeGeometry(r, r * 1.8, 6), crystal, {
        pos: [x + ox + up.x, h / 2 - 0.05 + up.y, z + oz + up.z],
        rot: [tiltX, k, tiltZ],
        order: 'XYZ',
      });
    }
  };
  const clusterSpots: Array<[number, number, number]> = [
    [-4.6, -2.0, 1.1],
    [4.8, -3.2, 1.4],
    [3.6, -6.3, 1.9],
    [-5.4, -6.8, 1.3],
    [-2.6, -9.6, 1.0],
    [5.6, 0.6, 0.9],
    [-5.8, 1.0, 0.8],
  ];
  clusterSpots.forEach(([x, z, s], i) => cluster(x, z, s, i + 1));
  flushInto(group);

  // Cool rim light from the big crystal behind and to the right, outlining the duelist
  const rim = new THREE.PointLight(0x6fd8ff, 3.2, 11, 1.6);
  rim.position.set(3.4, 2.2, -6.0);
  group.add(rim);

  // ---------- FROZEN RUINS ----------
  const column = (x: number, z: number, h: number, broken: boolean) => {
    batch.add(new THREE.BoxGeometry(1.0, 0.3, 1.0), stone, { pos: [x, 0.15, z] });
    batch.add(lathe([[0.42, 0.3], [0.38, 0.42], [0.36, h]], 16), stone, { pos: [x, 0, z] });
    // Fluting grooves
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      batch.add(new THREE.BoxGeometry(0.04, h - 0.5, 0.04), slate, {
        pos: [x + Math.sin(a) * 0.36, (h + 0.4) / 2, z + Math.cos(a) * 0.36],
      });
    }
    if (broken) {
      batch.add(new THREE.BoxGeometry(0.8, 0.35, 0.8), stone, { pos: [x + 0.05, h + 0.05, z], rot: [0.35, 0.4, 0.25] });
    } else {
      batch.add(lathe([[0.36, h], [0.5, h + 0.2], [0.55, h + 0.35]], 16), stone, { pos: [x, 0, z] });
    }
    // Half-sealed in a skin of ice
    batch.add(lathe([[0.62, 0], [0.55, h * 0.45], [0.42, h * 0.7]], 14), iceShell, { pos: [x + 0.04, 0, z] });
    batch.add(lathe([[0.48, h * 0.7], [0.1, h * 0.85]], 10), snow, { pos: [x, 0, z] });
  };
  column(-5.3, -4.6, 3.4, true);
  column(5.6, -8.6, 4.2, false);
  column(-6.0, -10.4, 2.4, true);
  // A fallen drum of column lying in the snow
  batch.add(new THREE.CylinderGeometry(0.38, 0.38, 1.6, 14), stone, {
    pos: [-3.9, 0.36, -7.6],
    rot: [0, 0.6, Math.PI / 2],
    order: 'XYZ',
  });

  // Carved rune-stone with glowing marks, off to the left
  const runeStoneTex = track(runeStoneTexture());
  const runeGlow = track(
    new THREE.MeshBasicMaterial({ map: runeStoneTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  batch.add(new THREE.BoxGeometry(1.0, 2.4, 0.4), slate, { pos: [-3.2, 1.15, -9.2], rot: [0.04, 0.35, 0.05] });
  batch.add(new THREE.PlaneGeometry(0.8, 2.0), runeGlow, { pos: [-3.13, 1.15, -8.99], rot: [0.04, 0.35, 0.05] });
  batch.add(lathe([[0.62, 2.3], [0.1, 2.5]], 10), snow, { pos: [-3.2, 0, -9.2], scale: [1, 1, 0.45] });

  // ---------- BOULDERS AND DRIFTS framing the cave ----------
  const boulders: Array<[number, number, number]> = [
    [-8.5, -3, 1.6],
    [-9.5, -8, 2.2],
    [-7.5, -13, 2.0],
    [8.2, -4.5, 1.8],
    [9.8, -10, 2.5],
    [6.5, -14, 1.7],
    [-11, 0.5, 1.4],
    [11, 0.8, 1.5],
  ];
  boulders.forEach(([x, z, r], i) => {
    batch.add(new THREE.DodecahedronGeometry(r, 0), slate, {
      pos: [x, r * 0.55, z],
      rot: [i * 0.7, i * 1.3, i * 0.4],
      scale: [1, 0.75, 1],
      order: 'XYZ',
    });
    batch.add(new THREE.SphereGeometry(r * 0.8, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.4), snow, {
      pos: [x, r * 0.85, z],
      scale: [1, 0.45, 1],
    });
  });
  for (const [x, z, r] of [[-6.2, -1.0, 1.4], [6.4, -1.8, 1.2], [-4.8, -11.5, 1.8], [2.0, -11.8, 1.5]] as Array<[number, number, number]>) {
    batch.add(new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), snow, {
      pos: [x, 0, z],
      scale: [1.4, 0.28, 1],
    });
  }

  // ---------- IRON TRIPOD BRAZIER at the existing warm light ----------
  const bp = inp.brazierLight.position;
  const bx = bp.x;
  const bz = bp.z;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    batch.add(new THREE.CylinderGeometry(0.03, 0.035, 1.15, 6), iron, {
      pos: [bx + Math.sin(a) * 0.26, 0.55, bz + Math.cos(a) * 0.26],
      rot: [Math.cos(a) * -0.25, 0, Math.sin(a) * 0.25],
      order: 'XYZ',
    });
  }
  batch.add(lathe([[0.12, 0.95], [0.38, 1.1], [0.46, 1.22], [0.48, 1.26]], 16), iron, { pos: [bx, 0, bz] });
  batch.add(new THREE.TorusGeometry(0.47, 0.025, 6, 20), iron, { pos: [bx, 1.26, bz], rot: [Math.PI / 2, 0, 0], order: 'XYZ' });
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4;
    batch.add(new THREE.DodecahedronGeometry(0.09, 0), coal, {
      pos: [bx + Math.sin(a) * 0.2 * (k % 2 ? 1 : 0.5), 1.2, bz + Math.cos(a) * 0.2 * (k % 2 ? 1 : 0.5)],
    });
  }
  flushInto(group, !inp.isSoftwareGl);
  inp.brazierLight.position.set(bx, 1.75, bz);

  const flames: Flame[] = [
    createFlame(group, new THREE.Vector3(bx, 1.12, bz), { scale: 1.7, seed: 1 }),
    createFlame(group, new THREE.Vector3(bx + 0.14, 1.12, bz + 0.08), { scale: 1.1, seed: 4 }),
    createFlame(group, new THREE.Vector3(bx - 0.12, 1.12, bz - 0.06), { scale: 1.2, seed: 9 }),
  ];
  const embers = createParticles(group, {
    count: inp.isSoftwareGl ? 0 : 40,
    min: [bx - 0.3, 1.3, bz - 0.3],
    max: [bx + 0.3, 3.6, bz + 0.3],
    color: 0xffa050,
    size: 0.05,
    opacity: 0.9,
    fall: -0.7,
    drift: 0.25,
  });

  // ---------- FALLING SNOW ----------
  const snowfall = createParticles(group, {
    count: inp.isSoftwareGl ? 0 : 320,
    min: [-10, 0, -14],
    max: [10, 8, 2],
    color: 0xffffff,
    size: 0.045,
    opacity: 0.8,
    fall: 0.45,
    drift: 0.35,
    additive: false,
  });

  const update = (elapsed: number, dt: number) => {
    const accent = inp.getAccentScale();
    flames.forEach((f) => f.update(elapsed, accent));
    embers.update(elapsed, dt);
    snowfall.update(elapsed, dt);
    runeMat.opacity = 0.42 + Math.sin(elapsed * 1.3) * 0.12;
    crystal.emissiveIntensity = 0.6 + Math.sin(elapsed * 0.9) * 0.12;
    rim.intensity = (2.6 + Math.sin(elapsed * 0.9) * 0.3) * (0.6 + accent * 0.4);
  };

  return {
    update,
    dispose: () => {
      flames.forEach((f) => f.dispose());
      embers.dispose();
      snowfall.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
