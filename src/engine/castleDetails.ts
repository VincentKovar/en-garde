import * as THREE from 'three';
import {
  PartBatch,
  crossPattyShape,
  extrude,
  heaterShieldShape,
  lathe,
  trim,
  type Vec3,
} from './armorKit';
import { createWoodPlankTexture } from './textures';

/**
 * Extra set dressing for the Castle Courtyard: a dark gateway with a portcullis behind the
 * duelist (so his armor and blade stand out against it), carved pillar bases and capitals,
 * heraldic swallowtail banners, flickering torches, a tower pennant, wall shields,
 * barrels and crates, a brass dueling circle on the dais and drifting dust in the sunlight.
 */

const BACK_WALL_FRONT_Z = -12.1;

function drawHeraldry(ctx: CanvasRenderingContext2D, w: number, h: number, swallowtail: boolean) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  // Field outline, with a swallowtail notch at the bottom for banners
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  if (swallowtail) {
    ctx.lineTo(w, h);
    ctx.lineTo(w / 2, h * 0.84);
    ctx.lineTo(0, h);
  } else {
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
  }
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#6f1a1a');
  grad.addColorStop(0.5, '#9a2828');
  grad.addColorStop(1, '#6f1a1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Woven texture
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#000';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  ctx.globalAlpha = 1;

  // Gold border
  ctx.strokeStyle = '#d4a34a';
  ctx.lineWidth = w * 0.05;
  ctx.strokeRect(w * 0.06, w * 0.06, w * 0.88, h * (swallowtail ? 0.74 : 0.88));

  // Cross patty (Sir Aldric's arms)
  const cx = w / 2;
  const cy = h * 0.36;
  const a = w * 0.26;
  const n = a * 0.36;
  ctx.fillStyle = '#e2b457';
  ctx.beginPath();
  ctx.moveTo(cx - n, cy - n);
  ctx.lineTo(cx - a * 0.45, cy - a);
  ctx.lineTo(cx + a * 0.45, cy - a);
  ctx.lineTo(cx + n, cy - n);
  ctx.lineTo(cx + a, cy - a * 0.45);
  ctx.lineTo(cx + a, cy + a * 0.45);
  ctx.lineTo(cx + n, cy + n);
  ctx.lineTo(cx + a * 0.45, cy + a);
  ctx.lineTo(cx - a * 0.45, cy + a);
  ctx.lineTo(cx - n, cy + n);
  ctx.lineTo(cx - a, cy + a * 0.45);
  ctx.lineTo(cx - a, cy - a * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,10,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function heraldryTexture(swallowtail: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 384;
  drawHeraldry(canvas.getContext('2d')!, canvas.width, canvas.height, swallowtail);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function duelingCircleTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.strokeStyle = 'rgba(196,150,70,0.85)';
  ctx.fillStyle = 'rgba(196,150,70,0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.47, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();
  // Sixteen rays of a compass star, faint, like a worn inlay
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const long = i % 2 === 0;
    const r1 = size * (long ? 0.42 : 0.3);
    const wv = long ? 0.06 : 0.08;
    ctx.globalAlpha = long ? 0.55 : 0.35;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(ang) * r1, c + Math.sin(ang) * r1);
    ctx.lineTo(c + Math.cos(ang + wv) * size * 0.1, c + Math.sin(ang + wv) * size * 0.1);
    ctx.lineTo(c + Math.cos(ang - wv) * size * 0.1, c + Math.sin(ang - wv) * size * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.07, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Arch outline (rectangle with a semicircular top), bottom-centered at the origin. */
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

export interface CastleDetailsInput {
  group: THREE.Group;
  wallMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  /** How strongly torches glow under the current lighting preset. */
  getAccentScale: () => number;
}

export interface CastleDetails {
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
  /** Heraldic swallowtail material for the courtyard banners. */
  bannerMat: THREE.MeshStandardMaterial;
}

export function addCastleDetails(inp: CastleDetailsInput): CastleDetails {
  const { group, wallMat, goldMat } = inp;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const batch = new PartBatch();
  const flushInto = (parent: THREE.Object3D, castShadow = false) => {
    batch.flush(parent, castShadow).forEach((m) => track(m.geometry));
  };

  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x0d0b0a, roughness: 1, metalness: 0 }));
  const ironMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.55, metalness: 0.8 }));
  const lightStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb3a892,
      map: wallMat.map,
      bumpMap: wallMat.bumpMap,
      bumpScale: 0.04,
      roughness: 0.85,
    }),
  );
  const enamelMat = track(new THREE.MeshStandardMaterial({ color: 0x8e2424, roughness: 0.7, metalness: 0 }));
  const woodTex = createWoodPlankTexture('#6b4a2e', '#2e1d10', 1, 1, inp.maxAnisotropy);
  track(woodTex.map);
  track(woodTex.bumpMap);
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.82,
    }),
  );

  // ---------- GATEHOUSE behind the duelist ----------
  const gate = new THREE.Group();
  gate.position.set(0, 0, BACK_WALL_FRONT_Z);
  group.add(gate);
  const GW = 3.4;
  const GH = 4.6;
  // Dark passage
  batch.add(new THREE.ShapeGeometry(archShape(GW, GH), 16), darkMat, { pos: [0, 0, 0.02] });
  // Stone arch surround (voussoirs) and keystone
  const surround = archShape(GW + 0.9, GH + 0.45);
  surround.holes.push(archShape(GW, GH) as unknown as THREE.Path);
  batch.add(extrude(surround, 0.35, 0.03), lightStoneMat, { pos: [0, 0, 0] });
  batch.add(new THREE.BoxGeometry(0.5, 0.7, 0.45), lightStoneMat, { pos: [0, GH + 0.1, 0.12] });
  // Portcullis: iron grid with spiked bottoms, set inside the arch
  const r = GW / 2;
  for (let x = -r + 0.25; x <= r - 0.2; x += 0.32) {
    const top = x * x < r * r ? GH - r + Math.sqrt(r * r - x * x) - 0.05 : GH - r;
    batch.add(new THREE.BoxGeometry(0.06, top, 0.06), ironMat, { pos: [x, top / 2 + 0.12, 0.12] });
    batch.add(new THREE.ConeGeometry(0.045, 0.16, 4), ironMat, { pos: [x, 0.06, 0.12], rot: [Math.PI, 0, 0] });
  }
  for (let y = 0.5; y < GH - 0.3; y += 0.45) {
    const halfW = y > GH - r ? Math.sqrt(Math.max(0, r * r - (y - (GH - r)) ** 2)) - 0.08 : r - 0.08;
    batch.add(new THREE.BoxGeometry(halfW * 2, 0.05, 0.05), ironMat, { pos: [0, y, 0.15] });
  }
  // Great heraldic shield over the gate
  batch.add(extrude(heaterShieldShape(1.2, 1.4), 0.08, 0.02), goldMat, { pos: [0, GH + 1.35, 0.32] });
  batch.add(extrude(heaterShieldShape(1.05, 1.24), 0.08), enamelMat, { pos: [0, GH + 1.36, 0.36] });
  batch.add(extrude(crossPattyShape(0.6), 0.05), goldMat, { pos: [0, GH + 1.42, 0.44] });
  flushInto(gate);

  // ---------- BACK WALL dressing ----------
  // String course, wall walk ledge and corbels under the battlements
  batch.add(new THREE.BoxGeometry(28, 0.2, 0.3), lightStoneMat, { pos: [0, 6.3, BACK_WALL_FRONT_Z + 0.1] });
  batch.add(new THREE.BoxGeometry(28, 0.35, 0.45), lightStoneMat, { pos: [0, 7.35, BACK_WALL_FRONT_Z + 0.15] });
  for (let x = -13.5; x <= 13.5; x += 0.9) {
    batch.add(new THREE.BoxGeometry(0.28, 0.4, 0.35), wallMat, { pos: [x, 7.0, BACK_WALL_FRONT_Z + 0.12] });
  }
  // Arrow slits
  for (const x of [-9.5, -4.2, 4.2, 9.5]) {
    batch.add(new THREE.BoxGeometry(0.14, 1.1, 0.05), darkMat, { pos: [x, 4.4, BACK_WALL_FRONT_Z + 0.02] });
    batch.add(new THREE.BoxGeometry(0.5, 0.12, 0.05), darkMat, { pos: [x, 4.4, BACK_WALL_FRONT_Z + 0.02] });
  }
  // Wall shields flanking the gate
  for (const x of [-6.6, 6.6]) {
    batch.add(extrude(heaterShieldShape(0.8, 0.95), 0.06, 0.015), goldMat, { pos: [x, 3.5, BACK_WALL_FRONT_Z + 0.05] });
    batch.add(extrude(heaterShieldShape(0.68, 0.82), 0.06), enamelMat, { pos: [x, 3.51, BACK_WALL_FRONT_Z + 0.09] });
    batch.add(extrude(crossPattyShape(0.36), 0.04), goldMat, { pos: [x, 3.56, BACK_WALL_FRONT_Z + 0.15] });
  }
  // Tower: corbel ring, arrow slits, roof finial
  const towerX = -7.5;
  const towerZ = -14.5;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    batch.add(new THREE.BoxGeometry(0.3, 0.45, 0.4), wallMat, {
      pos: [towerX + Math.sin(a) * 2.62, 13.6, towerZ + Math.cos(a) * 2.62],
      rot: [0, a, 0],
    });
  }
  batch.add(lathe([[2.75, 13.8], [2.75, 14.05]], 24), lightStoneMat, { pos: [towerX, 0, towerZ] });
  for (const [y, a] of [[5.5, 0.4], [9, 0.1], [11.5, 0.6]] as Array<[number, number]>) {
    batch.add(new THREE.BoxGeometry(0.16, 1.0, 0.05), darkMat, {
      pos: [towerX + Math.sin(a) * 2.72, y, towerZ + Math.cos(a) * 2.72],
      rot: [0, a, 0],
    });
  }
  batch.add(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), ironMat, { pos: [towerX, 18.8, towerZ] });
  batch.add(new THREE.SphereGeometry(0.16, 10, 8), goldMat, { pos: [towerX, 18.2, towerZ] });

  // ---------- PILLARS: carved bases, capitals and torches ----------
  const pillarSpots: Array<[number, number]> = [];
  [-5.6, 5.6].forEach((x) => [-3.5, -8.5].forEach((z) => pillarSpots.push([x, z])));
  pillarSpots.forEach(([x, z]) => {
    batch.add(lathe([[0.66, 0], [0.66, 0.16], [0.58, 0.22], [0.55, 0.3], [0.5, 0.42]], 20), lightStoneMat, {
      pos: [x, 0, z],
    });
    batch.add(lathe([[0.43, 4.88], [0.5, 4.96], [0.62, 5.08], [0.66, 5.14], [0.66, 5.3]], 20), lightStoneMat, {
      pos: [x, 0, z],
    });
    // Banner pole with brass end caps, sitting on the banner's top edge
    const inward = x > 0 ? -1 : 1;
    const bx = x + inward * 0.52;
    batch.add(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), woodMat, {
      pos: [bx, 4.45, z],
      rot: [Math.PI / 2, 0, 0],
      order: 'XYZ',
    });
    for (const dz of [-0.6, 0.6]) {
      batch.add(new THREE.SphereGeometry(0.06, 8, 6), goldMat, { pos: [bx, 4.45, z + dz] });
    }
  });

  // Torches on the two front pillars, facing the duel
  const torchSpots: Vec3[] = [
    [-5.6, 3.55, -3.5 + 0.56],
    [5.6, 3.55, -3.5 + 0.56],
  ];
  const flames: THREE.Mesh[] = [];
  const torchLights: THREE.PointLight[] = [];
  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffa040,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const flameCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff1c0,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const flameGeo = track(new THREE.ConeGeometry(0.11, 0.42, 10, 1, true));
  const coreGeo = track(new THREE.ConeGeometry(0.055, 0.22, 8, 1, true));
  torchSpots.forEach(([x, y, z]) => {
    // Iron sconce: wall plate, bracket arm and cup
    batch.add(new THREE.BoxGeometry(0.22, 0.42, 0.05), ironMat, { pos: [x, y - 0.25, z - 0.06] });
    batch.add(
      trim([[x, y - 0.4, z - 0.04], [x, y - 0.35, z + 0.12], [x, y - 0.14, z + 0.2]], 0.022),
      ironMat,
    );
    batch.add(lathe([[0.04, y - 0.18], [0.1, y - 0.05], [0.11, y]], 12), ironMat, { pos: [x, 0, z + 0.2] });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(x, y + 0.19, z + 0.2);
    group.add(flame);
    const core = new THREE.Mesh(coreGeo, flameCoreMat);
    core.position.set(0, -0.07, 0);
    flame.add(core);
    flames.push(flame);
    const light = new THREE.PointLight(0xff9a3c, 2.2, 8, 1.7);
    light.position.set(x, y + 0.35, z + 0.45);
    group.add(light);
    torchLights.push(light);
  });

  // ---------- PROPS: barrels and crates by the right wall ----------
  const barrel = (x: number, z: number, rot = 0) => {
    batch.add(lathe([[0.3, 0], [0.36, 0.2], [0.38, 0.45], [0.36, 0.7], [0.3, 0.9]], 16), woodMat, {
      pos: [x, 0, z],
      rot: [0, rot, 0],
    });
    for (const y of [0.12, 0.3, 0.6, 0.78]) {
      const rr = y < 0.2 || y > 0.7 ? 0.335 : 0.372;
      batch.add(new THREE.TorusGeometry(rr, 0.014, 4, 18), ironMat, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], order: 'XYZ' });
    }
    batch.add(new THREE.CircleGeometry(0.3, 16), woodMat, { pos: [x, 0.9, z], rot: [-Math.PI / 2, 0, 0], order: 'XYZ' });
  };
  barrel(4.4, -6.2);
  barrel(5.05, -6.55, 0.7);
  barrel(4.75, -5.6, 1.4);
  const crate = (x: number, y: number, z: number, s: number, rot: number) => {
    batch.add(new THREE.BoxGeometry(s, s, s), woodMat, { pos: [x, y + s / 2, z], rot: [0, rot, 0] });
    for (const dy of [0.04, s - 0.04]) {
      batch.add(new THREE.BoxGeometry(s + 0.02, 0.06, s + 0.02), ironMat, {
        pos: [x, y + dy, z],
        rot: [0, rot, 0],
      });
    }
  };
  crate(4.0, 0, -7.3, 0.7, 0.3);
  crate(4.1, 0.7, -7.25, 0.55, 0.1);
  flushInto(group, !inp.isSoftwareGl);

  // ---------- Heraldic banners and a waving tower pennant ----------
  const bannerTex = track(heraldryTexture(true));
  const bannerMat = track(
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      alphaTest: 0.5,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  const pennantTex = track(heraldryTexture(false));
  pennantTex.rotation = Math.PI / 2;
  pennantTex.center.set(0.5, 0.5);
  const pennantMat = track(
    new THREE.MeshStandardMaterial({ map: pennantTex, roughness: 0.85, side: THREE.DoubleSide }),
  );
  const pennantGeo = track(new THREE.PlaneGeometry(1.8, 0.7, 12, 3));
  const pennantBase = (pennantGeo.attributes.position.array as Float32Array).slice();
  const pennant = new THREE.Mesh(pennantGeo, pennantMat);
  pennant.position.set(towerX + 0.92, 19.4, towerZ);
  group.add(pennant);

  // ---------- Brass dueling circle inlaid in the dais ----------
  const circleTex = track(duelingCircleTexture());
  const circle = new THREE.Mesh(
    track(new THREE.CircleGeometry(3.55, 48)),
    track(
      new THREE.MeshStandardMaterial({
        map: circleTex,
        transparent: true,
        metalness: 0.7,
        roughness: 0.4,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
  );
  circle.rotation.x = -Math.PI / 2;
  circle.position.set(0, 0.024, -0.8);
  circle.receiveShadow = true;
  group.add(circle);

  // ---------- Dust drifting through the sunlight ----------
  const DUST = inp.isSoftwareGl ? 0 : 140;
  const dustGeo = track(new THREE.BufferGeometry());
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 10;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 4.5;
    dustPos[i * 3 + 2] = -10 + Math.random() * 10.5;
    dustSeed[i] = Math.random() * 100;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustBase = dustPos.slice();
  const dust = new THREE.Points(
    dustGeo,
    track(
      new THREE.PointsMaterial({
        color: 0xfff1d6,
        size: 0.03,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  if (DUST > 0) group.add(dust);

  const update = (elapsed: number) => {
    const accent = inp.getAccentScale();
    flames.forEach((f, i) => {
      const flick = 0.85 + Math.sin(elapsed * 11 + i * 3) * 0.08 + Math.sin(elapsed * 23.7 + i) * 0.07;
      f.scale.set(1, flick, 1);
      torchLights[i].intensity = 2.2 * accent * (0.8 + flick * 0.25);
    });
    // Pennant ripples along its length, more toward the free end
    const arr = pennantGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const x = pennantBase[i];
      const along = (x + 0.9) / 1.8;
      arr[i + 2] = Math.sin(elapsed * 4.2 - x * 3.2) * 0.14 * along;
      arr[i + 1] = pennantBase[i + 1] - along * 0.08;
    }
    pennantGeo.attributes.position.needsUpdate = true;
    pennantGeo.computeVertexNormals();
    // Dust motes drift slowly
    if (DUST > 0) {
      for (let i = 0; i < DUST; i++) {
        const s = dustSeed[i];
        dustPos[i * 3] = dustBase[i * 3] + Math.sin(elapsed * 0.13 + s) * 0.4;
        dustPos[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(elapsed * 0.09 + s * 1.7) * 0.3;
        dustPos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(elapsed * 0.11 + s) * 0.4;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
  };

  return {
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
    bannerMat,
  };
}
