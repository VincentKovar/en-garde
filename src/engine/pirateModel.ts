import * as THREE from 'three';
import { PartBatch, ellipsePoints, extrude, lathe, latheSector, rivetGeo, trim } from './armorKit';
import {
  CHEST,
  SHIRT_PROFILE,
  addBeard,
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

export interface CostumePalette {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
}

/**
 * Captain Vane, in the spirit of Black Sails: a hard, weathered Golden Age captain.
 * No hat: long dark hair and a full beard. A long open leather greatcoat with
 * turned-back cuffs, an oxblood waistcoat over a loose linen shirt, a red sash
 * with two flintlock pistols, a leather baldric and tall folded boots.
 */
export function dressPirate(sk: DuelistSkeleton, p: CostumePalette): DressedFigure {
  const coat = p.primary;
  coat.side = THREE.DoubleSide;
  coat.metalness = 0.08;
  coat.roughness = 0.62; // worn, slightly oiled leather
  const brass = p.secondary;
  brass.metalness = 0.85;
  brass.roughness = 0.38;
  const sash = p.cloth;
  p.skin.color.set(0xa8714e); // sun-browned

  const shirt = clothMat(0xcfc3ab, 0.9);
  const waistcoat = clothMat(0x3d1915, 0.75);
  const breeches = clothMat(0x2b2521, 0.85);
  const hair = clothMat(0x17110e, 0.7, false);
  const dark = new THREE.MeshBasicMaterial({ color: 0x0d0907 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2c2b2a, metalness: 0.75, roughness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a2c18, metalness: 0.05, roughness: 0.6 });

  const batch = new PartBatch();

  // ---------- LEGS ----------
  dressLegs(batch, sk, { breeches, boot: p.leather, cuff: p.leather, sole: p.leather, style: 'bucket' });

  // ---------- HIPS: shirt tail, sash, belt, pistols, coat skirts ----------
  batch.add(lathe([[0.2, -0.09], [0.206, 0.06]], 22), waistcoat, { scale: [1, 1, 0.84] });
  batch.add(lathe([[0.216, -0.03], [0.222, 0.03], [0.216, 0.1]], 22), sash, { scale: [1, 1, 0.86] });
  // Sash knot on the left hip with two hanging tails
  batch.add(new THREE.SphereGeometry(0.04, 10, 8), sash, { pos: [-0.2, 0.03, 0.08], scale: [0.8, 1, 0.7] });
  batch.add(trim([[-0.2, 0.01, 0.09], [-0.22, -0.12, 0.1], [-0.235, -0.26, 0.08]], 0.022, false, 6), sash);
  batch.add(trim([[-0.19, 0.0, 0.07], [-0.2, -0.1, 0.05], [-0.205, -0.2, 0.02]], 0.018, false, 6), sash);
  // Broad sword belt over the sash with a heavy brass buckle
  batch.add(lathe([[0.226, 0.0], [0.226, 0.035]], 24), p.leather, { scale: [1, 1, 0.86] });
  batch.add(new THREE.BoxGeometry(0.07, 0.055, 0.012), brass, { pos: [0, 0.018, 0.195] });
  batch.add(new THREE.BoxGeometry(0.045, 0.032, 0.014), p.leather, { pos: [0, 0.018, 0.197] });

  // Two flintlock pistols tucked in the sash, butts out
  [-1, 1].forEach((s) => {
    const x = s * 0.085;
    batch.add(new THREE.CylinderGeometry(0.011, 0.012, 0.17, 8), iron, {
      pos: [x, -0.02, 0.2],
      rot: [0.12, 0, s * 0.22],
      order: 'XYZ',
    });
    batch.add(new THREE.BoxGeometry(0.03, 0.1, 0.036), wood, {
      pos: [x + s * 0.03, 0.1, 0.205],
      rot: [0.2, 0, s * 0.75],
      order: 'XYZ',
    });
    batch.add(new THREE.SphereGeometry(0.022, 8, 6), brass, { pos: [x + s * 0.068, 0.135, 0.212] });
    batch.add(new THREE.BoxGeometry(0.012, 0.03, 0.02), iron, { pos: [x + s * 0.008, 0.06, 0.222] });
  });

  // Coat skirts down to the knees, open at the front (the back panel is the swinging tail)
  [-1, 1].forEach((s) => {
    batch.add(
      latheSector([[0.222, 0.09], [0.238, -0.05], [0.29, -0.3], [0.345, -0.56]], s * 1.4, 1.95, 16),
      coat,
      { scale: [1, 1, 0.86] },
    );
    // Stitched hem
    batch.add(trim(ellipsePoints(0.346, 0.346 * 0.86, -0.56, 10, s * 1.4 - 0.975, 1.95), 0.006), p.leather);
  });
  batch.flush(sk.pelvis);

  // ---------- TORSO ----------
  // Loose linen shirt, open at the throat
  batch.add(lathe(SHIRT_PROFILE, 28), shirt, { scale: CHEST });
  const vNeck = new THREE.Shape();
  vNeck.moveTo(-0.05, 0.0);
  vNeck.lineTo(0.05, 0.0);
  vNeck.lineTo(0, -0.12);
  vNeck.closePath();
  batch.add(extrude(vNeck, 0.004), p.skin, { pos: [0, 0.51, 0.118], rot: [-0.5, 0, 0], order: 'XYZ' });
  batch.add(trim([[-0.055, 0.51, 0.12], [0, 0.42, 0.16], [0.055, 0.51, 0.12]], 0.008), shirt);

  // Oxblood waistcoat, buttoned, open slightly at the top
  const wcProfile = grow(SHIRT_PROFILE.slice(0, 6), 0.006);
  batch.add(lathe(wcProfile, 26, 0.22, Math.PI * 2 - 0.44), waistcoat, { scale: CHEST });
  for (let i = 0; i < 6; i++) {
    const y = 0.02 + i * 0.06;
    const pt = torsoPoint(0.16, y, 0.01);
    batch.add(rivetGeo(0.0075), brass, { pos: pt, rot: [Math.PI / 2, 0.16, 0] });
  }

  // Long greatcoat body, wide open at the front to show the waistcoat
  const coatProfile = grow(SHIRT_PROFILE.slice(0, 7), 0.018);
  const openHalf = 0.62;
  batch.add(lathe(coatProfile, 30, openHalf, Math.PI * 2 - openHalf * 2), coat, { scale: CHEST });
  // Lapel edges with stitching
  [-1, 1].forEach((s) => {
    const edge = [-0.03, 0.12, 0.26, 0.38, 0.47].map((y) => torsoPoint(s * openHalf, y, 0.02));
    batch.add(trim(edge, 0.009), coat);
    // Folded lapel facing, a darker strip just inside the edge
    const face = [0.2, 0.3, 0.4, 0.47].map((y) => torsoPoint(s * (openHalf + 0.12), y, 0.026));
    batch.add(trim(face, 0.014), p.leather);
  });
  // Turned-up collar standing round the back of the neck
  batch.add(lathe([[0.16, 0.46], [0.158, 0.52], [0.168, 0.58]], 22, Math.PI - 1.9, 3.8), coat, {
    scale: [1.05, 1, 0.9],
  });

  // Leather baldric over the shoulder to the opposite hip, with a buckle
  const baldric = [
    torsoPoint(0.75, 0.47, 0.03),
    torsoPoint(0.32, 0.32, 0.026),
    torsoPoint(-0.2, 0.15, 0.026),
    torsoPoint(-0.75, -0.02, 0.03),
  ];
  batch.add(trim(baldric, 0.014, false, 5), p.leather);
  batch.add(new THREE.BoxGeometry(0.04, 0.045, 0.012), brass, {
    pos: torsoPoint(0.08, 0.24, 0.04),
    rot: [0, 0, 0.6],
  });
  batch.flush(sk.torso);

  // Coat tail: the swinging back panel from waist to knee
  const cape = makeCape(coat, { width: 0.44, length: 0.62, wrap: 0.1, flare: 0.55, folds: 0.012 });
  cape.position.set(0, -0.03, -0.19);
  cape.rotation.x = 0.14;
  sk.torso.add(cape);

  // ---------- HEAD ----------
  addFace(batch, { skin: p.skin, hair, dark, jaw: 1.06, browScale: 1.4 });
  addHair(batch, hair, { length: 0.22, volume: 1.12 });
  addBeard(batch, hair, { fullness: 0.95, length: 0.075 });
  // A gold ring in one ear
  batch.add(new THREE.TorusGeometry(0.012, 0.0035, 6, 12), brass, { pos: [-0.105, 0.125, 0], rot: [0, Math.PI / 2, 0] });
  // A leather thong tying back a lock of hair
  batch.add(new THREE.TorusGeometry(0.03, 0.006, 5, 12), p.leather, { pos: [0, 0.18, -0.13], rot: [0.3, 0, 0] });
  batch.flush(sk.headGroup);

  // ---------- ARMS ----------
  dressArms(batch, sk, {
    sleeve: coat,
    cuff: { mat: coat, flare: 0.032, length: 0.1 },
    button: brass,
    hand: p.skin,
  });

  return {
    cape,
    flashMaterials: [shirt, waistcoat, breeches, hair, iron, wood],
    dispose: () => {
      dark.dispose();
    },
  };
}
