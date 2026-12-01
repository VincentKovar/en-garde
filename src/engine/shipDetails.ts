import * as THREE from 'three';
import { PartBatch, lathe } from './armorKit';
import { addBarrel, addCrate, addLantern, addLine, addRopeCoil, createFlame, sagLine, type Flame } from './propsKit';
import { createWoodPlankTexture } from './textures';

/**
 * Extra set dressing for the Pirate Ship Deck: a quarterdeck front with a dark cabin door
 * directly behind Captain Vane (his white shirt reads against it), a turned balustrade and
 * stairs, iron cannons on wooden carriages, shrouds and ratlines up the mast, a fighting top,
 * a billowing sail, a Jolly Roger, a ship's wheel, barrels, crates and rope, lanterns with
 * live flames, a rolling sea and a distant ship on the horizon.
 */

const QD_FRONT_Z = -7.05;
const QD_TOP_Y = 1.8;

function jollyRogerTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0d0c0c';
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.12;
  g.fillStyle = '#fff';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  g.globalAlpha = 1;
  // Crossed cutlasses
  g.strokeStyle = '#ece6da';
  g.lineCap = 'round';
  g.lineWidth = 7;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(w / 2 - s * 62, h / 2 + 52);
    g.quadraticCurveTo(w / 2 - s * 10, h / 2 + 10, w / 2 + s * 58, h / 2 - 50);
    g.stroke();
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w / 2 - s * 74, h / 2 + 40);
    g.lineTo(w / 2 - s * 48, h / 2 + 62);
    g.stroke();
    g.lineWidth = 7;
  }
  // Skull
  g.fillStyle = '#ece6da';
  g.beginPath();
  g.ellipse(w / 2, h / 2 - 14, 30, 28, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(w / 2 - 17, h / 2 + 6, 34, 18);
  g.fillStyle = '#0d0c0c';
  g.beginPath();
  g.ellipse(w / 2 - 12, h / 2 - 14, 8, 9, 0, 0, Math.PI * 2);
  g.ellipse(w / 2 + 12, h / 2 - 14, 8, 9, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(w / 2, h / 2 - 4);
  g.lineTo(w / 2 - 5, h / 2 + 4);
  g.lineTo(w / 2 + 5, h / 2 + 4);
  g.closePath();
  g.fill();
  for (let i = -2; i <= 2; i++) g.fillRect(w / 2 + i * 7 - 1, h / 2 + 12, 2, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface ShipDetailsInput {
  group: THREE.Group;
  shipGroup: THREE.Group;
  sail: THREE.Mesh;
  ocean: THREE.Mesh;
  lanternLight: THREE.PointLight;
  darkTimberMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  getAccentScale: () => number;
}

export function addShipDetails(inp: ShipDetailsInput): { update: (elapsed: number, dt: number) => void; dispose: () => void } {
  const { shipGroup, darkTimberMat, brassMat } = inp;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const batch = new PartBatch();
  const flushInto = (parent: THREE.Object3D, castShadow = false) => {
    batch.flush(parent, castShadow).forEach((m) => track(m.geometry));
  };

  const woodTex = createWoodPlankTexture('#7a5536', '#2b1c12', 1, 1, inp.maxAnisotropy);
  track(woodTex.map);
  track(woodTex.bumpMap);
  const wood = track(new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.03, roughness: 0.8 }));
  const iron = track(new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.75, roughness: 0.45 }));
  const rope = track(new THREE.MeshStandardMaterial({ color: 0x6e5a3e, roughness: 0.95 }));
  const tar = track(new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.9 }));
  const doorDark = track(new THREE.MeshStandardMaterial({ color: 0x150e09, roughness: 0.85 }));
  const glass = track(new THREE.MeshBasicMaterial({ color: 0xffc46a }));

  // ---------- QUARTERDECK FRONT ----------
  // Cabin door under the quarterdeck, directly behind the duelist: dark, studded, framed
  batch.add(new THREE.BoxGeometry(1.15, 1.55, 0.06), doorDark, { pos: [0, 0.78, QD_FRONT_Z + 0.02] });
  batch.add(new THREE.BoxGeometry(1.4, 0.14, 0.12), wood, { pos: [0, 1.6, QD_FRONT_Z + 0.04] });
  for (const x of [-0.65, 0.65]) batch.add(new THREE.BoxGeometry(0.12, 1.6, 0.12), wood, { pos: [x, 0.8, QD_FRONT_Z + 0.04] });
  for (let i = 0; i < 3; i++) {
    batch.add(new THREE.BoxGeometry(1.1, 0.05, 0.02), iron, { pos: [0, 0.3 + i * 0.5, QD_FRONT_Z + 0.06] });
  }
  batch.add(new THREE.TorusGeometry(0.06, 0.012, 6, 14), brassMat, { pos: [0.38, 0.8, QD_FRONT_Z + 0.08] });
  // Plank seams across the quarterdeck face
  for (let y = 0.3; y < QD_TOP_Y; y += 0.3) {
    batch.add(new THREE.BoxGeometry(9.42, 0.02, 0.02), tar, { pos: [0, y, QD_FRONT_Z + 0.005] });
  }
  // Turned balustrade along the quarterdeck edge
  for (let x = -4.4; x <= 4.41; x += 0.32) {
    if (Math.abs(Math.abs(x) - 3.8) < 0.55) continue; // gaps for the stairs
    batch.add(
      lathe([[0.05, 0], [0.05, 0.06], [0.03, 0.1], [0.055, 0.28], [0.03, 0.45], [0.05, 0.5], [0.05, 0.56]], 8),
      wood,
      { pos: [x, QD_TOP_Y, QD_FRONT_Z + 0.12] },
    );
  }
  batch.add(new THREE.BoxGeometry(9.4, 0.08, 0.18), wood, { pos: [0, QD_TOP_Y + 0.6, QD_FRONT_Z + 0.12] });
  batch.add(new THREE.BoxGeometry(9.4, 0.06, 0.16), wood, { pos: [0, QD_TOP_Y + 0.03, QD_FRONT_Z + 0.12] });
  // Stairs up to the quarterdeck on both sides
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      batch.add(new THREE.BoxGeometry(0.95, 0.06, 0.32), wood, {
        pos: [s * 3.8, 0.27 + i * 0.3, QD_FRONT_Z + 1.65 - i * 0.3],
      });
    }
    for (const dx of [-0.5, 0.5]) {
      batch.add(new THREE.BoxGeometry(0.06, 0.06, 2.6), wood, {
        pos: [s * 3.8 + dx, 1.5, QD_FRONT_Z + 0.95],
        rot: [-0.78, 0, 0],
      });
    }
  }
  // Lanterns flanking the cabin door, on iron brackets
  const flames: Flame[] = [];
  for (const x of [-1.05, 1.05]) {
    batch.add(new THREE.BoxGeometry(0.04, 0.04, 0.3), iron, { pos: [x, 1.55, QD_FRONT_Z + 0.15] });
    const g = addLantern(batch, iron, glass, x, 1.0, QD_FRONT_Z + 0.28, 0.9);
    flames.push(createFlame(shipGroup, g.clone().add(new THREE.Vector3(0, -0.12, 0)), { scale: 0.35, seed: x }));
  }

  // Ship's wheel on the quarterdeck, off to one side so it never sits behind the duelist's head
  const wheelX = 2.3;
  const wheelZ = -8.4;
  batch.add(new THREE.BoxGeometry(0.3, 1.0, 0.3), wood, { pos: [wheelX, QD_TOP_Y + 0.5, wheelZ - 0.1] });
  batch.add(new THREE.TorusGeometry(0.5, 0.035, 6, 24), wood, { pos: [wheelX, QD_TOP_Y + 1.1, wheelZ + 0.12] });
  batch.add(new THREE.TorusGeometry(0.16, 0.04, 6, 16), wood, { pos: [wheelX, QD_TOP_Y + 1.1, wheelZ + 0.12] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    batch.add(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6), wood, {
      pos: [wheelX + Math.cos(a) * 0.4, QD_TOP_Y + 1.1 + Math.sin(a) * 0.4, wheelZ + 0.12],
      rot: [0, 0, a + Math.PI / 2],
      order: 'XYZ',
    });
  }
  batch.add(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), brassMat, {
    pos: [wheelX, QD_TOP_Y + 1.1, wheelZ + 0.12],
    rot: [Math.PI / 2, 0, 0],
    order: 'XYZ',
  });

  // ---------- GUNWALES AND CANNONS ----------
  for (const s of [-1, 1]) {
    batch.add(new THREE.BoxGeometry(0.62, 0.08, 22), wood, { pos: [s * 4.6, 1.17, -2] });
    for (let z = -12; z <= 8; z += 1.6) {
      batch.add(new THREE.BoxGeometry(0.12, 0.9, 0.16), wood, { pos: [s * 4.32, 0.5, z] });
    }
    for (const z of [-1.5, -4.5]) {
      // Gunport (dark opening on the inner face)
      batch.add(new THREE.BoxGeometry(0.03, 0.42, 0.5), doorDark, { pos: [s * 4.36, 0.62, z] });
      // Wooden truck carriage with four wheels
      batch.add(new THREE.BoxGeometry(0.9, 0.22, 0.55), wood, { pos: [s * 3.75, 0.24, z] });
      batch.add(new THREE.BoxGeometry(0.75, 0.3, 0.08), wood, { pos: [s * 3.75, 0.45, z - 0.22] });
      batch.add(new THREE.BoxGeometry(0.75, 0.3, 0.08), wood, { pos: [s * 3.75, 0.45, z + 0.22] });
      for (const dx of [-0.32, 0.32]) {
        for (const dz of [-0.3, 0.3]) {
          batch.add(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), wood, {
            pos: [s * 3.75 + dx, 0.11, z + dz],
            rot: [Math.PI / 2, 0, 0],
            order: 'XYZ',
          });
        }
      }
      // Iron barrel with reinforcing rings and a cascabel, pointing out of the port
      batch.add(
        lathe(
          [
            [0.07, -0.05],
            [0.17, 0.0],
            [0.17, 0.1],
            [0.15, 0.12],
            [0.14, 0.7],
            [0.125, 0.72],
            [0.12, 1.15],
            [0.14, 1.2],
            [0.14, 1.27],
            [0.08, 1.28],
          ],
          14,
        ),
        iron,
        { pos: [s * 3.2, 0.62, z], rot: [0, 0, -s * Math.PI / 2], order: 'XYZ' },
      );
      batch.add(new THREE.SphereGeometry(0.06, 8, 6), iron, { pos: [s * 3.13, 0.62, z] });
      // Breeching rope to the bulwark
      addLine(batch, rope, sagLine([s * 3.4, 0.6, z - 0.2], [s * 4.3, 0.75, z - 0.6], 0.08), 0.02);
      addLine(batch, rope, sagLine([s * 3.4, 0.6, z + 0.2], [s * 4.3, 0.75, z + 0.6], 0.08), 0.02);
    }
  }

  // ---------- MAST, FIGHTING TOP, RIGGING ----------
  const MAST_Z = -6.2;
  for (const y of [2.5, 4.0, 8.6, 9.6]) {
    batch.add(new THREE.TorusGeometry(0.4, 0.035, 6, 18), iron, { pos: [0, y, MAST_Z], rot: [Math.PI / 2, 0, 0], order: 'XYZ' });
  }
  batch.add(new THREE.CylinderGeometry(1.0, 0.9, 0.16, 18), wood, { pos: [0, 10.2, MAST_Z] });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    batch.add(new THREE.BoxGeometry(0.05, 0.5, 0.05), wood, { pos: [Math.sin(a) * 0.95, 10.5, MAST_Z + Math.cos(a) * 0.95] });
  }
  batch.add(new THREE.TorusGeometry(0.95, 0.03, 5, 24), wood, { pos: [0, 10.75, MAST_Z], rot: [Math.PI / 2, 0, 0], order: 'XYZ' });
  // Topmast above the fighting top
  batch.add(new THREE.CylinderGeometry(0.14, 0.2, 4.0, 10), darkTimberMat, { pos: [0, 14.6, MAST_Z] });

  // Shrouds: four lines each side from the rail to the mast head, with ratlines to climb
  for (const s of [-1, 1]) {
    const lines: Array<[THREE.Vector3, THREE.Vector3]> = [];
    for (let k = 0; k < 4; k++) {
      const bottom = new THREE.Vector3(s * 4.62, 1.2, MAST_Z + 1.0 - k * 0.65);
      const top = new THREE.Vector3(s * 0.55, 10.1, MAST_Z + 0.1 - k * 0.07);
      lines.push([bottom, top]);
      addLine(batch, tar, [bottom.toArray() as [number, number, number], top.toArray() as [number, number, number]], 0.018);
      // Deadeye at the foot of each shroud
      batch.add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), wood, {
        pos: [s * 4.66, 1.32, MAST_Z + 1.0 - k * 0.65],
        rot: [0, 0, Math.PI / 2],
        order: 'XYZ',
      });
    }
    for (let r = 1; r < 18; r++) {
      const t = r / 18;
      const a = lines[0][0].clone().lerp(lines[0][1], t);
      const b = lines[3][0].clone().lerp(lines[3][1], t);
      addLine(batch, rope, [a.toArray() as [number, number, number], b.toArray() as [number, number, number]], 0.009);
    }
  }
  // Fore and back stays
  addLine(batch, tar, sagLine([0, 12.5, MAST_Z + 0.1], [0, 1.4, 8.6], 0.4, 10), 0.022);
  addLine(batch, tar, sagLine([0, 12.0, MAST_Z - 0.1], [0, 2.6, -12.2], 0.3, 10), 0.02);
  // Yard lifts from the mast head to the yard ends
  for (const s of [-1, 1]) {
    addLine(batch, rope, sagLine([0, 10.0, MAST_Z], [s * 5.1, 7.65, -5.8], 0.15), 0.012);
  }

  // Lantern hanging from the yard (the deck's warm key light comes from it)
  addLine(batch, rope, [[2.4, 7.55, -5.8], [2.4, 3.55, -5.8]], 0.01);
  const yardLantern = addLantern(batch, iron, glass, 2.4, 3.05, -5.8, 1.1);
  inp.lanternLight.position.copy(yardLantern).add(new THREE.Vector3(0, 0.1, 0.4));
  flames.push(createFlame(shipGroup, yardLantern.clone().add(new THREE.Vector3(0, -0.13, 0)), { scale: 0.4, seed: 7 }));

  // ---------- PROPS ----------
  addBarrel(batch, wood, iron, -3.4, 0, -5.4, 0.2);
  addBarrel(batch, wood, iron, -3.0, 0, -6.15, 1.1, 0.9);
  addBarrel(batch, wood, iron, -3.75, 0, -6.3, 2.0, 0.85);
  addCrate(batch, wood, iron, 3.25, 0, -6.4, 0.7, 0.25);
  addCrate(batch, wood, iron, 3.3, 0.7, -6.45, 0.5, -0.1);
  addRopeCoil(batch, rope, 0.9, 0, -5.4, 0.34);
  addRopeCoil(batch, rope, -1.6, 0, -6.6, 0.28);
  // Bucket and swab by the port rail
  batch.add(lathe([[0.15, 0], [0.18, 0.28]], 12), wood, { pos: [-3.3, 0, -3.2] });
  batch.add(new THREE.TorusGeometry(0.17, 0.012, 4, 14), iron, { pos: [-3.3, 0.2, -3.2], rot: [Math.PI / 2, 0, 0], order: 'XYZ' });
  flushInto(shipGroup, !inp.isSoftwareGl);

  // ---------- SAIL: billowed, with reef bands that move with it ----------
  const sailGeo = inp.sail.geometry as THREE.PlaneGeometry;
  const sp = sailGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const u = (sp.getX(i) + 4.6) / 9.2;
    const v = (sp.getY(i) + 2.2) / 4.4;
    sp.setZ(i, Math.sin(Math.PI * u) * (0.35 + 0.45 * (1 - v)) * Math.sin(Math.PI * (0.25 + 0.75 * v)));
  }
  sailGeo.computeVertexNormals();
  for (const yv of [0.55, 1.25]) {
    const pts: Array<[number, number, number]> = [];
    for (let k = 0; k <= 10; k++) {
      const x = -4.6 + (9.2 * k) / 10;
      const u = k / 10;
      const v = (yv + 2.2) / 4.4;
      pts.push([x, yv, Math.sin(Math.PI * u) * (0.35 + 0.45 * (1 - v)) * Math.sin(Math.PI * (0.25 + 0.75 * v)) + 0.02]);
    }
    addLine(batch, rope, pts, 0.012);
  }
  flushInto(inp.sail);

  // ---------- JOLLY ROGER at the masthead ----------
  const flagTex = track(jollyRogerTexture());
  const flagGeo = track(new THREE.PlaneGeometry(1.7, 1.06, 12, 4));
  const flagBase = (flagGeo.attributes.position.array as Float32Array).slice();
  const flag = new THREE.Mesh(
    flagGeo,
    track(new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.9, side: THREE.DoubleSide })),
  );
  flag.position.set(0.88, 16.0, MAST_Z);
  shipGroup.add(flag);

  // ---------- SEA: rolling waves (flat-shaded so the facets catch the light) ----------
  const ocean = inp.ocean;
  ocean.geometry.dispose();
  const seaGeo = track(new THREE.PlaneGeometry(140, 140, 56, 56));
  ocean.geometry = seaGeo;
  const seaMat = ocean.material as THREE.MeshStandardMaterial;
  seaMat.flatShading = true;
  seaMat.needsUpdate = true;
  const seaBase = (seaGeo.attributes.position.array as Float32Array).slice();

  // ---------- A distant ship on the horizon, off to one side ----------
  const far = new THREE.Group();
  far.position.set(-30, -1.6, -42);
  far.rotation.y = 0.5;
  inp.group.add(far);
  const farMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.9 }));
  const farSail = track(new THREE.MeshStandardMaterial({ color: 0xb8ad98, roughness: 0.95, side: THREE.DoubleSide }));
  batch.add(new THREE.BoxGeometry(2.2, 1.4, 9), farMat, { pos: [0, 0.6, 0] });
  batch.add(new THREE.BoxGeometry(2.0, 1.0, 2.2), farMat, { pos: [0, 1.6, -3.4] });
  for (const z of [-1.8, 1.6]) {
    batch.add(new THREE.CylinderGeometry(0.1, 0.14, 9, 6), farMat, { pos: [0, 5.5, z] });
    batch.add(new THREE.PlaneGeometry(4.2, 2.6), farSail, { pos: [0, 5.2, z + 0.15] });
    batch.add(new THREE.PlaneGeometry(3.2, 1.8), farSail, { pos: [0, 7.7, z + 0.15] });
  }
  flushInto(far);

  const update = (elapsed: number) => {
    const accent = inp.getAccentScale();
    flames.forEach((f) => f.update(elapsed, accent));
    // Flag ripples, more toward the fly end
    const fa = flagGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < fa.length; i += 3) {
      const x = flagBase[i];
      const along = (x + 0.85) / 1.7;
      fa[i + 2] = Math.sin(elapsed * 4.6 - x * 3.4) * 0.16 * along;
      fa[i + 1] = flagBase[i + 1] - along * 0.06;
    }
    flagGeo.attributes.position.needsUpdate = true;
    flagGeo.computeVertexNormals();
    // Rolling sea: two crossing swells
    const sa = seaGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < sa.length; i += 3) {
      const x = seaBase[i];
      const y = seaBase[i + 1];
      sa[i + 2] = Math.sin(x * 0.18 + elapsed * 1.1) * 0.35 + Math.sin(y * 0.23 - elapsed * 0.8) * 0.28;
    }
    seaGeo.attributes.position.needsUpdate = true;
  };

  return {
    update,
    dispose: () => {
      flames.forEach((f) => f.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
