import * as THREE from 'three';
import { PartBatch, ellipsePoints, lathe, latheSector, rivetGeo, trim, type Vec3 } from './armorKit';
import {
  CHEST,
  SHIRT_PROFILE,
  addFace,
  addHair,
  clothMat,
  dressArms,
  dressLegs,
  grow,
  makeCape,
  torsoPoint,
} from './costumeKit';
import type { DressedFigure, DuelistSkeleton } from './knightModel';
import type { CostumePalette } from './pirateModel';

/**
 * Duchess Isolde, a Musketeer and Scarlet Pimpernel style duelist: a plumed cavalier hat
 * cocked up on one side, a black velvet domino mask, chestnut curls, a falling lace collar,
 * a fitted doublet with gold braid frogging, a cavalier half-cloak over one shoulder,
 * a gold-edged baldric, a sash with a bow, lace cuffs, gauntlet gloves and tall boots.
 */
export function dressDuchess(sk: DuelistSkeleton, p: CostumePalette): DressedFigure {
  const doublet = p.primary;
  doublet.side = THREE.DoubleSide;
  doublet.metalness = 0.05;
  doublet.roughness = 0.55; // brocade with a soft sheen
  // Lifted from near-black to deep plum so her shape reads against the dark alley.
  doublet.color.multiplyScalar(1.6);
  const gold = p.secondary;
  gold.metalness = 0.9;
  gold.roughness = 0.32;
  const wine = p.cloth;
  wine.side = THREE.DoubleSide;
  p.skin.color.set(0xe2b8a0);

  const lace = clothMat(0xefe7da, 0.9);
  const hair = clothMat(0x5c2d17, 0.62, false);
  const velvet = new THREE.MeshStandardMaterial({ color: 0x120a10, roughness: 0.95 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x7d5b3c, roughness: 0.7 });
  const breeches = clothMat(0x2e1528, 0.75);
  const plume = clothMat(0xf1ebe0, 0.95);
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.2, metalness: 0.1 });
  const rose = new THREE.MeshStandardMaterial({ color: 0xa04a50, roughness: 0.6 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x0b0708 });

  const batch = new PartBatch();

  // ---------- LEGS ----------
  dressLegs(batch, sk, {
    breeches,
    boot: p.leather,
    cuff: p.leather,
    sole: p.leather,
    style: 'bucket',
    girth: 0.95,
    cuffLining: lace,
  });

  // ---------- HIPS: peplum, sash and bow ----------
  batch.add(latheSector([[0.205, 0.09], [0.214, 0.02], [0.258, -0.11]], Math.PI, Math.PI * 2 - 0.35, 26), doublet, {
    scale: [1, 1, 0.85],
  });
  batch.add(trim(ellipsePoints(0.259, 0.259 * 0.85, -0.11, 24, 0.175, Math.PI * 2 - 0.35), 0.006), gold);
  batch.add(lathe([[0.212, 0.03], [0.218, 0.07], [0.212, 0.11]], 24), wine, { scale: [1, 1, 0.84] });
  // Bow at the right hip: two loops and two tails
  [-1, 1].forEach((k) => {
    batch.add(new THREE.TorusGeometry(0.03, 0.011, 6, 12), wine, {
      pos: [0.17 + k * 0.03, 0.07, 0.13],
      rot: [0, 0.6, 0.5 * k],
      scale: [1.3, 0.8, 1],
    });
  });
  batch.add(trim([[0.17, 0.06, 0.135], [0.18, -0.05, 0.15], [0.17, -0.15, 0.14]], 0.012, false, 5), wine);
  batch.add(trim([[0.175, 0.06, 0.13], [0.2, -0.03, 0.12], [0.21, -0.11, 0.1]], 0.012, false, 5), wine);
  batch.flush(sk.pelvis);

  // ---------- TORSO ----------
  // Fitted doublet, tapered at the waist
  const bodice = SHIRT_PROFILE.map(([r, y]) => [y < 0.12 ? r - 0.012 : r, y] as [number, number]);
  batch.add(lathe(bodice, 30), doublet, { scale: CHEST });
  // Gold braid frogging across the chest, knotted at each end, with buttons down the front
  for (let i = 0; i < 5; i++) {
    const y = 0.1 + i * 0.07;
    const w = 0.5 - i * 0.03;
    const pts = [-w, -w / 2, 0, w / 2, w].map((a) => torsoPoint(a, y, 0.006));
    batch.add(trim(pts, 0.0055), gold);
    [-w, w].forEach((a) => batch.add(new THREE.SphereGeometry(0.011, 8, 6), gold, { pos: torsoPoint(a, y, 0.01) }));
    batch.add(rivetGeo(0.01), gold, { pos: torsoPoint(0, y, 0.012), rot: [Math.PI / 2, 0, 0] });
  }

  // Falling lace collar over the shoulders, with a scalloped edge
  batch.add(latheSector([[0.13, 0.512], [0.2, 0.478], [0.24, 0.43]], 0, Math.PI * 1.7, 26), lace, {
    scale: [1.06, 1, 0.84],
  });
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI * 0.85 + (Math.PI * 1.7 * i) / 16;
    batch.add(new THREE.SphereGeometry(0.014, 6, 4), lace, {
      pos: [Math.sin(a) * 0.24 * 1.06, 0.428, Math.cos(a) * 0.24 * 0.84],
      scale: [1, 0.6, 1],
    });
  }

  // Baldric: wine strap with gold edges, shoulder to hip
  const strap = [
    torsoPoint(0.8, 0.46, 0.02),
    torsoPoint(0.32, 0.3, 0.02),
    torsoPoint(-0.25, 0.12, 0.02),
    torsoPoint(-0.8, -0.03, 0.024),
  ];
  batch.add(trim(strap, 0.015, false, 6), wine);
  batch.add(trim(strap.map(([x, y, z]) => [x, y + 0.016, z + 0.004] as Vec3), 0.004), gold);
  batch.add(trim(strap.map(([x, y, z]) => [x, y - 0.016, z + 0.004] as Vec3), 0.004), gold);

  // Clasp holding the half-cloak on the left shoulder
  batch.add(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 14), gold, {
    pos: [-0.16, 0.46, 0.13],
    rot: [Math.PI / 2 - 0.5, 0, 0],
    order: 'XYZ',
  });
  batch.add(new THREE.SphereGeometry(0.011, 8, 6), pearl, { pos: [-0.16, 0.46, 0.14] });
  batch.flush(sk.torso);

  // Cavalier half-cloak slung over the left shoulder, falling down the back
  const cloakGeo = makeCape(wine, { width: 0.42, length: 0.66, wrap: 0.12, flare: 0.45, folds: 0.014 });
  cloakGeo.position.set(-0.1, 0.5, -0.16);
  cloakGeo.rotation.set(0.14, 0.42, 0.05);
  sk.torso.add(cloakGeo);
  // Gold edging on the cloak hem
  const hem = new THREE.Group();
  cloakGeo.add(hem);
  batch.add(trim([[-0.31, -0.66, 0.11], [-0.15, -0.665, 0.03], [0, -0.66, 0.0], [0.15, -0.665, 0.03], [0.31, -0.66, 0.11]], 0.006), gold);
  batch.flush(hem);

  // ---------- HEAD ----------
  addFace(batch, { skin: p.skin, hair, dark, jaw: 0.9, browScale: 0.8 });
  // Rose lips and pearl drop earrings
  batch.add(new THREE.BoxGeometry(0.036, 0.01, 0.012), rose, { pos: [0, 0.103, 0.108] });
  [-1, 1].forEach((s) => {
    batch.add(new THREE.SphereGeometry(0.01, 8, 6), pearl, { pos: [s * 0.104, 0.118, 0.005] });
  });
  // Black velvet domino mask with eye holes
  batch.add(latheSector([[0.119, 0.158], [0.124, 0.176], [0.12, 0.194]], 0, 2.3, 18), velvet, {
    scale: [0.92, 1, 1.06],
  });
  [-1, 1].forEach((s) => {
    batch.add(new THREE.SphereGeometry(0.016, 10, 6), p.skin, { pos: [s * 0.04, 0.176, 0.128], scale: [0.85, 0.5, 0.3] });
    batch.add(new THREE.SphereGeometry(0.007, 8, 6), dark, { pos: [s * 0.04, 0.176, 0.131], scale: [1, 1, 0.5] });
    // Mask tips flaring at the temples
    batch.add(new THREE.ConeGeometry(0.012, 0.04, 6), velvet, { pos: [s * 0.105, 0.185, 0.045], rot: [0, 0, s * -1.2], order: 'XYZ' });
  });
  // Chestnut curls down the back and framing the face
  addHair(batch, hair, { length: 0.28, volume: 1.15 });
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i - 4) * 0.3;
    const y = -0.1 + (i % 3) * 0.06;
    batch.add(new THREE.SphereGeometry(0.03, 8, 6), hair, {
      pos: [Math.sin(a) * 0.13, y, Math.cos(a) * 0.12],
    });
  }
  [-1, 1].forEach((s) => {
    const curl: Vec3[] = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      curl.push([s * (0.112 + 0.012 * Math.sin(t * 12)), 0.2 - t * 0.2, 0.03 + 0.012 * Math.cos(t * 12)]);
    }
    batch.add(trim(curl, 0.012, false, 5), hair);
  });

  // Cavalier hat: crown, gold band, brim cocked up on the left, brooch and ostrich plume
  batch.add(lathe([[0.128, 0.245], [0.124, 0.3], [0.112, 0.355], [0.07, 0.372], [0.001, 0.374]], 24), doublet);
  batch.add(trim(ellipsePoints(0.129, 0.129, 0.262, 24), 0.011, true), gold);
  // Main brim, drooping slightly, everywhere but the cocked-up side
  batch.add(latheSector([[0.12, 0.25], [0.2, 0.244], [0.275, 0.228]], Math.PI / 2, Math.PI * 2 - 1.5, 30), doublet);
  // Cocked-up side of the brim
  batch.add(latheSector([[0.12, 0.25], [0.2, 0.29], [0.235, 0.34]], -Math.PI / 2, 1.5, 12), doublet);
  batch.add(new THREE.SphereGeometry(0.02, 10, 8), gold, { pos: [-0.17, 0.285, 0.03] });
  batch.add(new THREE.SphereGeometry(0.011, 8, 6), wine, { pos: [-0.185, 0.29, 0.035] });
  // Ostrich plume: a full spray rising from the brooch, over the crown, drooping past the far brim
  for (let k = 0; k < 9; k++) {
    const spread = (k - 4) * 0.02;
    const lift = Math.abs(k - 4) * -0.008;
    batch.add(
      trim(
        [
          [-0.17, 0.3, 0.03],
          [-0.13, 0.41 + lift, 0.0 + spread],
          [-0.02, 0.46 + lift, -0.06 + spread],
          [0.14, 0.43 + lift, -0.1 + spread * 1.2],
          [0.27, 0.33 + lift, -0.1 + spread * 1.4],
          [0.31, 0.22 + lift, -0.08 + spread * 1.5],
        ],
        k === 4 ? 0.03 : 0.022 - Math.abs(k - 4) * 0.002,
        false,
        6,
      ),
      k === 1 || k === 7 ? wine : plume,
    );
  }
  batch.flush(sk.headGroup);

  // ---------- ARMS ----------
  dressArms(batch, sk, {
    sleeve: doublet,
    shoulderPuff: wine,
    cuff: { mat: lace, flare: 0.03, length: 0.055 },
    hand: glove,
  });

  return {
    cape: cloakGeo,
    flashMaterials: [lace, hair, velvet, glove, breeches, plume],
    dispose: () => {
      dark.dispose();
    },
  };
}
