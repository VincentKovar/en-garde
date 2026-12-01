import * as THREE from 'three';
import { PartBatch, ellipsePoints, lathe, latheSector, rivetGeo, trim, type Vec3 } from './armorKit';
import type { DuelistSkeleton } from './knightModel';

/**
 * Shared pieces for the cloth-and-leather swashbucklers (Captain Vane, Duchess Isolde,
 * Warden Kael): faces, hair, beards, shirts, coats, sleeves, gloves and boots.
 * Every piece hangs on the same skeleton groups the animation already moves.
 */

export const CHEST: Vec3 = [1.08, 1, 0.78];

/** Torso surface profile for a shirt or doublet (bottom to top). */
export const SHIRT_PROFILE: Array<[number, number]> = [
  [0.17, -0.03],
  [0.19, 0.05],
  [0.215, 0.15],
  [0.23, 0.26],
  [0.226, 0.36],
  [0.2, 0.44],
  [0.15, 0.5],
  [0.075, 0.53],
];

export function grow(profile: Array<[number, number]>, by: number): Array<[number, number]> {
  return profile.map(([r, y]) => [r + by, y]);
}

/** Torso radius at height y on the shirt profile, plus `by`. */
export function torsoRadius(y: number, by = 0): number {
  const P = SHIRT_PROFILE;
  if (y <= P[0][1]) return P[0][0] + by;
  for (let i = 0; i < P.length - 1; i++) {
    const [r0, y0] = P[i];
    const [r1, y1] = P[i + 1];
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + by;
  }
  return P[P.length - 1][0] + by;
}

/** A point on the torso surface at angle phi (0 = front, +PI/2 = sword side), torso-local. */
export function torsoPoint(phi: number, y: number, by = 0): Vec3 {
  const r = torsoRadius(y, by);
  return [Math.sin(phi) * r * CHEST[0], y, Math.cos(phi) * r * CHEST[2]];
}

/** A point on the front of the torso surface at height y, sideways offset x (torso-local). */
export function chestFront(x: number, y: number, by = 0): Vec3 {
  // Linear search of the shirt profile for the radius at this height.
  let r = SHIRT_PROFILE[0][0];
  for (let i = 0; i < SHIRT_PROFILE.length - 1; i++) {
    const [r0, y0] = SHIRT_PROFILE[i];
    const [r1, y1] = SHIRT_PROFILE[i + 1];
    if (y >= y0 && y <= y1) {
      r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      break;
    }
    if (y > y1) r = r1;
  }
  r += by;
  const rx = r * CHEST[0];
  const rz = r * CHEST[2];
  const zx = Math.min(0.98, Math.abs(x) / rx);
  return [x, y, rz * Math.sqrt(1 - zx * zx)];
}

export interface FaceOptions {
  skin: THREE.Material;
  hair: THREE.Material;
  dark: THREE.Material;
  /** Brow and lip shading. */
  browScale?: number;
  jaw?: number;
}

/** A sculpted head: skull, jaw, nose, brow, eyes, ears and mouth. Head center about y 0.16. */
export function addFace(batch: PartBatch, o: FaceOptions): void {
  const jaw = o.jaw ?? 1;
  batch.add(lathe([[0.058, -0.03], [0.056, 0.05], [0.062, 0.08]], 14), o.skin); // neck
  batch.add(
    lathe(
      [
        [0.05, 0.05],
        [0.08 * jaw, 0.075],
        [0.1 * jaw, 0.1],
        [0.112, 0.14],
        [0.116, 0.18],
        [0.11, 0.22],
        [0.09, 0.262],
        [0.055, 0.288],
        [0.001, 0.296],
      ],
      24,
    ),
    o.skin,
    { scale: [0.9, 1, 1.02] },
  );
  // Nose bridge and tip
  batch.add(new THREE.BoxGeometry(0.022, 0.05, 0.03), o.skin, { pos: [0, 0.152, 0.112], rot: [-0.22, 0, 0] });
  batch.add(new THREE.SphereGeometry(0.014, 8, 6), o.skin, { pos: [0, 0.13, 0.124] });
  // Brow ridge and eyebrows
  batch.add(new THREE.BoxGeometry(0.15, 0.016, 0.022), o.skin, { pos: [0, 0.19, 0.105], rot: [0.1, 0, 0] });
  [-1, 1].forEach((s) => {
    batch.add(new THREE.BoxGeometry(0.048, 0.01 * (o.browScale ?? 1), 0.014), o.hair, {
      pos: [s * 0.04, 0.2, 0.113],
      rot: [0, s * 0.25, s * -0.12],
    });
    // Eyes set into shadowed sockets
    batch.add(new THREE.SphereGeometry(0.013, 8, 6), o.dark, { pos: [s * 0.04, 0.174, 0.1] });
    // Ears
    batch.add(new THREE.SphereGeometry(0.028, 8, 6), o.skin, { pos: [s * 0.102, 0.16, -0.005], scale: [0.4, 1, 0.75] });
  });
  // Mouth line
  batch.add(new THREE.BoxGeometry(0.04, 0.006, 0.01), o.dark, { pos: [0, 0.103, 0.108] });
}

/** Hair cap over the crown plus hair falling behind to the given length. */
export function addHair(
  batch: PartBatch,
  hair: THREE.Material,
  o: { length: number; volume?: number; tied?: boolean },
): void {
  const v = o.volume ?? 1;
  // Cap: covers crown, sides and back, leaves the face open
  batch.add(
    latheSector(
      [
        [0.1 * v, 0.1],
        [0.122 * v, 0.17],
        [0.118 * v, 0.23],
        [0.096 * v, 0.275],
        [0.058, 0.302],
        [0.001, 0.31],
      ],
      Math.PI,
      Math.PI * 1.45,
      18,
    ),
    hair,
    { scale: [0.94, 1, 1.05] },
  );
  // Front hairline across the top of the forehead
  batch.add(latheSector([[0.085, 0.255], [0.06, 0.29], [0.001, 0.305]], 0, 1.8, 10), hair, { scale: [0.94, 1, 1.05] });
  if (o.tied) {
    // Queue (tied tail) with a ribbon
    batch.add(trim([[0, 0.2, -0.11], [0, 0.12, -0.14], [0, 0.0, -0.15], [0, -0.08, -0.16]], 0.022), hair);
    return;
  }
  // Loose hair falling to the shoulders or below
  const len = o.length;
  batch.add(
    latheSector(
      [
        [0.1 * v, 0.17 - len],
        [0.13 * v, 0.12 - len * 0.6],
        [0.128 * v, 0.12],
        [0.122 * v, 0.2],
      ],
      Math.PI,
      Math.PI * 1.15,
      14,
    ),
    hair,
    { scale: [1, 1, 0.9] },
  );
  // A few strands for a ragged hem
  for (let i = -3; i <= 3; i++) {
    const a = Math.PI + i * 0.26;
    const r = 0.12 * v;
    batch.add(
      trim(
        [
          [Math.sin(a) * r, 0.12, Math.cos(a) * r * 0.9],
          [Math.sin(a) * r * 1.05, 0.12 - len * 0.6, Math.cos(a) * r * 0.95],
          [Math.sin(a) * r * 0.9, 0.12 - len - 0.04, Math.cos(a) * r * 0.85],
        ],
        0.014,
        false,
        5,
      ),
      hair,
    );
  }
}

/** Beard over the jaw and chin, with sideburns and optional moustache. `fullness` 1 = full, 0.5 = trimmed. */
export function addBeard(
  batch: PartBatch,
  hair: THREE.Material,
  o: { fullness: number; length: number; moustache?: boolean },
): void {
  const f = o.fullness;
  const bottom = 0.075 - o.length;
  // Jaw and chin, stopping just below the lower lip so the mouth shows
  batch.add(
    latheSector(
      [
        [0.02, bottom],
        [0.055 + 0.03 * f, bottom + o.length * 0.4],
        [0.098, 0.068],
        [0.104, 0.094],
      ],
      0,
      Math.PI * 1.1,
      18,
    ),
    hair,
    { scale: [0.92, 1, 1.06] },
  );
  // Sideburns up the cheeks to the ears
  [-1, 1].forEach((s) => {
    batch.add(
      latheSector([[0.104, 0.07], [0.113, 0.13], [0.115, 0.19]], s * 1.25, 0.5, 6),
      hair,
      { scale: [0.92, 1, 1.06] },
    );
  });
  if (o.moustache !== false) {
    batch.add(
      trim(
        [
          [-0.048, 0.088, 0.094],
          [-0.024, 0.112, 0.114],
          [0, 0.114, 0.118],
          [0.024, 0.112, 0.114],
          [0.048, 0.088, 0.094],
        ],
        0.009,
      ),
      hair,
    );
  }
}

export interface LegOptions {
  breeches: THREE.Material;
  boot: THREE.Material;
  /** Top cuff of the boot (folded leather or fur). */
  cuff: THREE.Material;
  sole: THREE.Material;
  /** Calf girth multiplier. */
  girth?: number;
  /** 'bucket' = tall cavalier boots with a wide folded cuff; 'fur' = wrapped fur boots. */
  style: 'bucket' | 'fur';
  /** Lace or linen boot-hose showing above a bucket cuff. */
  cuffLining?: THREE.Material;
}

export function dressLegs(batch: PartBatch, sk: DuelistSkeleton, o: LegOptions): void {
  const g = o.girth ?? 1;
  const leg = (xOffset: number, zOffset: number, rotX: number) => {
    const grp = new THREE.Group();
    grp.position.set(xOffset, 0, zOffset);
    grp.rotation.x = rotX;
    // Breeches
    batch.add(
      lathe([[0.1 * g, 0.0], [0.106 * g, -0.12], [0.094 * g, -0.28], [0.078 * g, -0.42]], 16),
      o.breeches,
      { scale: [1, 1, 0.95] },
    );
    if (o.style === 'bucket') {
      batch.add(
        lathe([[0.058, -0.86], [0.06, -0.76], [0.07, -0.62], [0.08 * g, -0.48], [0.084 * g, -0.42]], 16),
        o.boot,
      );
      // Wide folded-down cuff, flared like a bucket
      batch.add(lathe([[0.084 * g, -0.45], [0.112 * g, -0.39], [0.118 * g, -0.33]], 18), o.cuff);
      batch.add(trim(ellipsePoints(0.118 * g, 0.118 * g, -0.33, 18), 0.006, true), o.cuff);
      if (o.cuffLining) {
        batch.add(lathe([[0.1 * g, -0.36], [0.122 * g, -0.31], [0.13 * g, -0.29]], 18), o.cuffLining);
      }
      // Spur leather (strap over the instep)
      batch.add(new THREE.TorusGeometry(0.062, 0.008, 4, 14), o.cuff, { pos: [0, -0.84, 0.01], rot: [Math.PI / 2 - 0.3, 0, 0], order: 'XYZ' });
    } else {
      // Fur-wrapped boots with cross-gartering
      batch.add(
        lathe([[0.066 * g, -0.86], [0.072 * g, -0.74], [0.082 * g, -0.6], [0.086 * g, -0.48]], 16),
        o.boot,
      );
      batch.add(lathe([[0.09 * g, -0.52], [0.115 * g, -0.46], [0.118 * g, -0.4], [0.1 * g, -0.36]], 16), o.cuff);
      // Cross-gartering: leather thongs wound round the shin, tilted alternately
      for (let i = 0; i < 4; i++) {
        batch.add(new THREE.TorusGeometry(0.079 * g, 0.005, 4, 16), o.sole, {
          pos: [0, -0.8 + i * 0.075, 0],
          rot: [Math.PI / 2 + (i % 2 ? 0.28 : -0.28), 0, 0],
          order: 'XYZ',
        });
      }
    }
    // Foot
    batch.add(new THREE.CapsuleGeometry(0.05, 0.14, 4, 12), o.boot, {
      pos: [0, -0.88, 0.06],
      rot: [Math.PI / 2, 0, 0],
      scale: [1.05, 1, 0.72],
      order: 'XYZ',
    });
    batch.add(new THREE.BoxGeometry(0.1, 0.022, 0.25), o.sole, { pos: [0, -0.913, 0.05] });
    batch.add(new THREE.BoxGeometry(0.08, 0.04, 0.06), o.sole, { pos: [0, -0.9, -0.05] });
    batch.flush(grp);
    sk.pelvis.add(grp);
  };
  leg(-0.15, 0.12, -0.06);
  leg(0.15, -0.14, 0.08);
}

export interface ArmOptions {
  sleeve: THREE.Material;
  /** Upper arm and forearm radius multiplier (1 = slim, 1.5 = mighty). */
  bulk?: number;
  /** Turned-back coat cuff or lace or fur at the wrist. */
  cuff?: { mat: THREE.Material; flare: number; length: number };
  hand: THREE.Material;
  /** Bracer over the forearm (Kael). */
  bracer?: THREE.Material;
  /** Rings of metal around the upper arm (Kael). */
  armRing?: THREE.Material;
  /** Puffed sleeve at the shoulder. */
  shoulderPuff?: THREE.Material;
  /** Buttons on the cuff. */
  button?: THREE.Material;
}

/** Sleeves, cuffs and hands on both arms, plus the sword hand on the weapon pivot. */
export function dressArms(batch: PartBatch, sk: DuelistSkeleton, o: ArmOptions): void {
  const b = o.bulk ?? 1;
  const one = (
    shoulder: THREE.Group,
    elbow: THREE.Group,
    s: number,
    upperOffset: Vec3,
    fore: { pos: Vec3; rotX: number; wristUp: boolean },
  ) => {
    // Shoulder ball and upper arm with a biceps swell
    batch.add(new THREE.SphereGeometry(0.075 * b, 14, 10), o.shoulderPuff ?? o.sleeve, {
      pos: [s * 0.01, -0.01, 0],
      scale: [1.15, 1, 1.05],
    });
    batch.add(
      lathe([[0.05 * b, -0.27], [0.058 * b, -0.2], [0.064 * b, -0.13], [0.062 * b, -0.05]], 14),
      o.sleeve,
      { pos: upperOffset },
    );
    if (o.armRing) {
      batch.add(new THREE.TorusGeometry(0.063 * b, 0.009, 6, 18), o.armRing, {
        pos: [upperOffset[0], -0.11, upperOffset[2]],
        rot: [Math.PI / 2, 0, 0],
        order: 'XYZ',
      });
      batch.add(new THREE.TorusGeometry(0.06 * b, 0.007, 6, 18), o.armRing, {
        pos: [upperOffset[0], -0.135, upperOffset[2]],
        rot: [Math.PI / 2, 0, 0],
        order: 'XYZ',
      });
    }
    batch.flush(shoulder);

    batch.add(new THREE.SphereGeometry(0.052 * b, 12, 8), o.sleeve);
    batch.flush(elbow);

    const fg = new THREE.Group();
    fg.position.set(...fore.pos);
    fg.rotation.x = fore.rotX;
    elbow.add(fg);
    const d = fore.wristUp ? 1 : -1;
    batch.add(lathe([[0.052 * b, -0.12 * d], [0.056 * b, -0.04 * d], [0.044 * b, 0.11 * d]], 14), o.sleeve);
    if (o.bracer) {
      batch.add(lathe([[0.056 * b, -0.02 * d], [0.06 * b, 0.04 * d], [0.05 * b, 0.1 * d]], 14), o.bracer);
      for (const t of [0.0, 0.05]) {
        batch.add(trim(ellipsePoints(0.06 * b, 0.06 * b, t * d + 0.015 * d, 14), 0.004, true), o.armRing ?? o.bracer);
      }
    }
    if (o.cuff) {
      const c = o.cuff;
      const top = 0.11 - c.length;
      batch.add(lathe([[0.048 * b, top * d], [0.048 * b + c.flare, 0.12 * d]], 16), c.mat);
      if (o.button) {
        for (let i = 0; i < 3; i++) {
          batch.add(rivetGeo(0.007), o.button, {
            pos: [s * (0.05 * b + c.flare * 0.55), (top + 0.02 + i * (c.length / 3.2)) * d, 0],
            rot: [Math.PI / 2, s * Math.PI / 2, 0],
          });
        }
      }
    }
    if (!fore.wristUp) {
      // Off hand, loosely closed
      batch.add(new THREE.BoxGeometry(0.06 * Math.min(b, 1.2), 0.075, 0.055), o.hand, { pos: [0, -0.165, 0.004] });
      batch.add(new THREE.CapsuleGeometry(0.012, 0.03, 3, 6), o.hand, { pos: [0.034, -0.15, 0.02], rot: [0.4, 0, 0.3] });
    }
    batch.flush(fg);
  };
  one(sk.leftShoulder, sk.leftElbow, -1, [-0.02, 0, 0], { pos: [0, -0.12, 0.04], rotX: -0.35, wristUp: false });
  one(sk.rightShoulder, sk.rightElbow, 1, [0.02, 0, 0.02], {
    pos: [0, -0.02, 0.12],
    rotX: Math.PI * 0.42,
    wristUp: true,
  });
  // Sword hand wrapped round the grip
  batch.add(new THREE.BoxGeometry(0.058, 0.08, 0.064), o.hand, { pos: [0, -0.06, 0] });
  batch.add(new THREE.CapsuleGeometry(0.012, 0.03, 3, 6), o.hand, { pos: [0.03, -0.04, 0.028], rot: [0, 0, -0.6] });
  batch.flush(sk.weaponPivot);
}

/**
 * Curved cape or coat-tail panel (the animation sways it). Its origin is the middle of the top edge.
 * `wrap` bends the edges forward round the body; `flare` widens the hem.
 */
export function makeCape(
  mat: THREE.Material,
  o: { width: number; length: number; wrap: number; flare: number; folds: number; ragged?: number },
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(o.width, o.length, 12, 14);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const half = o.width / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const down = (o.length / 2 - y) / o.length;
    const nx = x * (1 + down * o.flare);
    const wrap = o.wrap * (x / half) ** 2 * (1 - down * 0.4);
    const folds = o.folds * Math.sin(nx * 34) * down;
    if (o.ragged && down > 0.97) y -= o.ragged * (0.5 + 0.5 * Math.sin(x * 61));
    pos.setXYZ(i, nx, y, wrap + folds);
  }
  // Pivot at the top edge, so the sway swings the hem rather than the collar.
  geo.translate(0, -o.length / 2, 0);
  geo.computeVertexNormals();
  const cape = new THREE.Mesh(geo, mat);
  cape.castShadow = true;
  return cape;
}

export function clothMat(color: number | string, roughness = 0.85, doubleSide = true): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness: 0.02,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}
