import * as THREE from 'three';
import { PartBatch, ellipsePoints, lathe, rivetGeo, trim, type Vec3 } from './armorKit';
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
import type { CostumePalette } from './pirateModel';
import { createFurTexture } from './textures';

/**
 * Warden Kael, the Frost Grandmaster: a northern swordsman with swashbuckler swagger.
 * A heavy white-wolf fur mantle, bare mighty arms with leather bracers and silver arm rings,
 * a laced sleeveless leather jerkin, a teal wool kilt with a fur hem, a fur-lined cloak,
 * fur-wrapped boots, long red-gold hair, a great braided beard and a circlet set with an ice gem.
 */
export function dressWarden(sk: DuelistSkeleton, p: CostumePalette): DressedFigure {
  const jerkin = p.primary;
  jerkin.metalness = 0.08;
  jerkin.roughness = 0.68;
  jerkin.side = THREE.DoubleSide;
  // Lifted so the dark leather reads against the night-blue cavern.
  jerkin.color.multiplyScalar(1.5);
  const wool = p.cloth;
  wool.side = THREE.DoubleSide;
  wool.roughness = 0.92;
  wool.metalness = 0.02;
  p.skin.color.set(0xd59a7c); // wind-reddened
  const silver = p.secondary;
  silver.color.set(0xc8d6e0);
  silver.metalness = 0.92;
  silver.roughness = 0.3;

  const furTex = createFurTexture('#cbc4b6', '#f4f0e8', 4);
  const fur = new THREE.MeshStandardMaterial({
    map: furTex.map,
    bumpMap: furTex.bumpMap,
    bumpScale: 1.2,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const hair = clothMat(0x9a5a2a, 0.7, false);
  const trousers = clothMat(0x26282e, 0.9);
  const dark = new THREE.MeshBasicMaterial({ color: 0x0b0807 });
  const iceGem = new THREE.MeshStandardMaterial({
    color: 0x9fe8ff,
    emissive: new THREE.Color(0x46c8ff),
    emissiveIntensity: 1.6,
    roughness: 0.1,
    metalness: 0.2,
  });

  const batch = new PartBatch();

  // ---------- LEGS ----------
  dressLegs(batch, sk, {
    breeches: trousers,
    boot: p.leather,
    cuff: fur,
    sole: p.leather,
    style: 'fur',
    girth: 1.15,
  });

  // ---------- HIPS: kilt with fur hem, broad belt ----------
  batch.add(lathe([[0.215, 0.07], [0.235, -0.08], [0.275, -0.3], [0.29, -0.36]], 28), wool, {
    scale: [1, 1, 0.86],
  });
  batch.add(lathe([[0.282, -0.43], [0.31, -0.39], [0.31, -0.34], [0.288, -0.31]], 28), fur, {
    scale: [1, 1, 0.88],
  });
  // Pleat lines down the kilt
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * 0.75 + (i * Math.PI * 1.5) / 9;
    const top: Vec3 = [Math.sin(a) * 0.236, -0.07, Math.cos(a) * 0.236 * 0.86];
    const bot: Vec3 = [Math.sin(a) * 0.29, -0.31, Math.cos(a) * 0.29 * 0.86];
    batch.add(trim([top, bot], 0.0035, false, 4), jerkin);
  }
  batch.add(lathe([[0.232, 0.02], [0.236, 0.065], [0.232, 0.11]], 26), p.leather, { scale: [1, 1, 0.86] });
  // Round silver buckle with an ice gem
  batch.add(new THREE.CylinderGeometry(0.05, 0.05, 0.016, 20), silver, {
    pos: [0, 0.065, 0.205],
    rot: [Math.PI / 2, 0, 0],
    order: 'XYZ',
  });
  batch.add(new THREE.TorusGeometry(0.05, 0.007, 6, 20), silver, { pos: [0, 0.065, 0.214] });
  batch.add(new THREE.OctahedronGeometry(0.018, 0), iceGem, { pos: [0, 0.065, 0.222], scale: [1, 1.3, 0.6] });
  // Belt studs
  for (let i = 0; i < 8; i++) {
    const a = -1.3 + (i * 2.6) / 7;
    if (Math.abs(a) < 0.3) continue;
    batch.add(rivetGeo(0.009), silver, {
      pos: [Math.sin(a) * 0.238, 0.065, Math.cos(a) * 0.238 * 0.86],
      rot: [Math.PI / 2, a, 0],
    });
  }
  batch.flush(sk.pelvis);

  // ---------- TORSO ----------
  // Broad, deep chest
  const BIG: Vec3 = [CHEST[0] * 1.06, 1, CHEST[2] * 1.08];
  batch.add(lathe(grow(SHIRT_PROFILE, 0.01), 30), jerkin, { scale: BIG });
  // A point on his broad chest surface (the jerkin is wider and deeper than the standard torso)
  const kp = (phi: number, y: number, by: number): Vec3 => {
    const [x, yy, z] = torsoPoint(phi, y, 0.01 + by);
    return [x * 1.06, yy, z * 1.08];
  };
  // Laced front: a dark slit with criss-cross thongs
  const lace0 = kp(0, 0.02, 0.004);
  const lace1 = kp(0, 0.4, 0.004);
  batch.add(trim([lace0, kp(0, 0.2, 0.004), lace1], 0.006), dark);
  for (let i = 0; i < 6; i++) {
    const y = 0.05 + i * 0.06;
    batch.add(
      trim([kp(-0.12, y, 0.008), kp(0, y + 0.02, 0.01), kp(0.12, y + 0.04, 0.008)], 0.0045, false, 4),
      p.leather,
    );
  }
  // Silver studs down each side of the lacing
  for (let i = 0; i < 6; i++) {
    for (const a of [-0.2, 0.2]) {
      batch.add(rivetGeo(0.008), silver, { pos: kp(a, 0.05 + i * 0.065, 0.002), rot: [Math.PI / 2, a, 0] });
    }
  }
  // Great wolf-fur mantle over the shoulders
  // Narrower across the shoulders than the chest is deep, so his arms show
  const MX = 1.04;
  batch.add(lathe([[0.18, 0.37], [0.29, 0.43], [0.3, 0.49], [0.22, 0.555], [0.12, 0.58]], 30), fur, {
    scale: [MX, 1, 1.0],
  });
  // Shaggy, uneven fringe hanging from the mantle edge
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + Math.sin(i * 12.9) * 0.05;
    const len = 0.035 + (0.5 + 0.5 * Math.sin(i * 7.3)) * 0.06;
    const w = 0.016 + (0.5 + 0.5 * Math.sin(i * 3.1)) * 0.014;
    batch.add(new THREE.ConeGeometry(w, len, 4), fur, {
      pos: [Math.sin(a) * 0.282 * MX, 0.385 - len / 2 + Math.sin(i * 5.7) * 0.012, Math.cos(a) * 0.282],
      rot: [Math.PI + Math.sin(i * 2.3) * 0.25, a, Math.sin(i * 4.1) * 0.25],
      order: 'XYZ',
    });
  }
  // Silver brooch pinning the cloak at the front of the mantle
  batch.add(new THREE.TorusGeometry(0.032, 0.008, 6, 20), silver, { pos: [0.13, 0.45, 0.31], rot: [-0.4, 0, 0] });
  batch.add(new THREE.OctahedronGeometry(0.016, 0), iceGem, { pos: [0.13, 0.45, 0.318] });
  batch.flush(sk.torso);

  // Fur-lined wool cloak down the back, with a ragged hem
  const cape = makeCape(wool, { width: 0.66, length: 1.0, wrap: 0.14, flare: 0.4, folds: 0.02, ragged: 0.04 });
  cape.position.set(0, 0.5, -0.24);
  cape.rotation.x = 0.14;
  sk.torso.add(cape);

  // ---------- HEAD ----------
  addFace(batch, { skin: p.skin, hair, dark, jaw: 1.12, browScale: 1.7 });
  addHair(batch, hair, { length: 0.26, volume: 1.2 });
  addBeard(batch, hair, { fullness: 1, length: 0.13 });
  // Two braids in the beard, bound with silver rings
  [-1, 1].forEach((s) => {
    const x = s * 0.028;
    batch.add(trim([[x, -0.04, 0.09], [x * 1.1, -0.11, 0.085], [x * 1.2, -0.17, 0.075]], 0.014, false, 6), hair);
    for (const y of [-0.08, -0.14]) {
      batch.add(new THREE.TorusGeometry(0.016, 0.004, 5, 12), silver, {
        pos: [x * 1.1, y, 0.083],
        rot: [Math.PI / 2, 0, 0],
        order: 'XYZ',
      });
    }
    // Braided forelocks hanging in front of the shoulders
    batch.add(
      trim([[s * 0.11, 0.18, 0.03], [s * 0.125, 0.06, 0.05], [s * 0.13, -0.08, 0.06]], 0.016, false, 6),
      hair,
    );
    batch.add(new THREE.CylinderGeometry(0.019, 0.019, 0.025, 10), silver, { pos: [s * 0.13, -0.07, 0.06] });
  });
  // Silver circlet with an ice gem on the brow
  batch.add(trim(ellipsePoints(0.118 * 0.94, 0.118 * 1.05, 0.232, 24), 0.008, true), silver);
  batch.add(new THREE.OctahedronGeometry(0.02, 0), iceGem, { pos: [0, 0.236, 0.128], scale: [0.8, 1.2, 0.5] });
  batch.flush(sk.headGroup);

  // ---------- ARMS: bare and mighty, bracers and arm rings ----------
  dressArms(batch, sk, {
    sleeve: p.skin,
    bulk: 1.75,
    bracer: p.leather,
    armRing: silver,
    shoulderPuff: fur,
    hand: p.skin,
  });

  return {
    cape,
    flashMaterials: [fur, hair, trousers],
    dispose: () => {
      furTex.map.dispose();
      furTex.bumpMap.dispose();
      dark.dispose();
    },
  };
}
