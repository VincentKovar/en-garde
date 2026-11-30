import * as THREE from 'three';
import {
  PartBatch,
  addRivetRing,
  crossPattyShape,
  ellipsePoints,
  extrude,
  heaterShieldShape,
  lathe,
  latheSector,
  rivetGeo,
  trim,
  type Vec3,
} from './armorKit';
import { createChainmailTexture, createHammeredMetalTexture } from './textures';

/** The skeleton groups the animation code moves. The knight dresses these without changing them. */
export interface DuelistSkeleton {
  pelvis: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  weaponPivot: THREE.Group;
}

export interface KnightMaterials {
  steel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  trimColor: string;
}

export interface DressedFigure {
  cape: THREE.Mesh;
  /** Extra materials that should flash when hit. */
  flashMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

const CHEST_SCALE: Vec3 = [1.1, 1, 0.8];

/**
 * Sir Aldric, the Castle Knight: full plate in the style of a 15th century harness.
 * Turned breastplate and helm, layered faulds and pauldrons, brass edging, rivets,
 * an enamelled heraldic shield, chainmail at the joints, a curved cape and a red plume.
 */
export function dressKnight(sk: DuelistSkeleton, mats: KnightMaterials): DressedFigure {
  const textures: THREE.Texture[] = [];
  const hammered = createHammeredMetalTexture(4);
  textures.push(hammered.roughnessMap, hammered.bumpMap);
  for (const m of [mats.steel, mats.darkSteel]) {
    m.roughnessMap = hammered.roughnessMap;
    m.bumpMap = hammered.bumpMap;
    m.bumpScale = 0.6;
    // Not fully mirror-like: some ordinary lit shading keeps him readable at Midnight,
    // when the scene's reflections drop to about a third.
    m.metalness = 0.82;
    m.roughness = 0.62; // multiplied by the map (about 0.46), so roughly 0.29 on screen
    m.envMapIntensity = 1.5;
    // Polished plate: slightly darker base so reflections give contrast instead of a chalky grey.
    m.color.multiplyScalar(0.85);
  }
  mats.darkSteel.metalness = 0.78;

  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color(mats.trimColor),
    metalness: 0.92,
    roughness: 0.3,
  });
  const mailTex = createChainmailTexture(4, 5);
  textures.push(mailTex.map, mailTex.bumpMap);
  const mail = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mailTex.map,
    bumpMap: mailTex.bumpMap,
    bumpScale: 0.8,
    metalness: 0.75,
    roughness: 0.5,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: mats.cloth.color.clone(),
    metalness: 0.25,
    roughness: 0.35,
  });
  const black = new THREE.MeshBasicMaterial({ color: 0x050505 });

  const { steel, darkSteel, cloth, leather } = mats;
  const batch = new PartBatch();

  // ---------- LEGS ----------
  const buildLeg = (xOffset: number, zOffset: number, rotX: number) => {
    const s = Math.sign(xOffset);
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0, zOffset);
    leg.rotation.x = rotX;

    // Cuisse (thigh plate) with brass lower edge
    batch.add(lathe([[0.086, -0.01], [0.097, -0.1], [0.094, -0.26], [0.082, -0.4]], 18), steel, {
      scale: [1, 1, 0.95],
    });
    batch.add(trim(ellipsePoints(0.083, 0.079, -0.4, 18), 0.006, true), brass);

    // Poleyn (knee cop) with outer fan and boss
    batch.add(new THREE.SphereGeometry(0.064, 14, 10), steel, {
      pos: [0, -0.44, 0.035],
      scale: [1, 1.1, 0.9],
    });
    batch.add(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 16), darkSteel, {
      pos: [s * 0.062, -0.44, 0.01],
      rot: [0, 0, Math.PI / 2],
      scale: [1, 1, 1.25],
      order: 'XYZ',
    });
    batch.add(rivetGeo(0.011), brass, { pos: [s * 0.069, -0.44, 0.01], rot: [0, 0, -s * Math.PI / 2], order: 'XYZ' });

    // Greave (shin plate) with calf swell and ankle trim
    batch.add(
      lathe([[0.07, -0.48], [0.077, -0.56], [0.072, -0.66], [0.058, -0.78], [0.056, -0.84]], 18),
      steel,
    );
    batch.add(trim(ellipsePoints(0.058, 0.058, -0.82, 16), 0.005, true), brass);

    // Sabaton (armored shoe) with overlapping lames
    batch.add(new THREE.CapsuleGeometry(0.048, 0.14, 4, 12), darkSteel, {
      pos: [0, -0.88, 0.06],
      rot: [Math.PI / 2, 0, 0],
      scale: [1.1, 1, 0.72],
      order: 'XYZ',
    });
    for (let i = 0; i < 3; i++) {
      batch.add(new THREE.TorusGeometry(0.05, 0.005, 4, 12, Math.PI), steel, {
        pos: [0, -0.88, 0.02 + i * 0.045],
        scale: [1.1, 0.75, 1],
      });
    }
    batch.add(new THREE.BoxGeometry(0.1, 0.02, 0.25), leather, { pos: [0, -0.912, 0.05] });

    batch.flush(leg);
    sk.pelvis.add(leg);
  };
  buildLeg(-0.15, 0.12, -0.06);
  buildLeg(0.15, -0.14, 0.08);

  // ---------- HIPS ----------
  // Mail skirt under the plates
  batch.add(lathe([[0.19, 0.02], [0.205, -0.08], [0.228, -0.21]], 22), mail, { scale: [1, 1, 0.85] });

  // Faulds: three overlapping hoops flaring over the hips
  for (let i = 0; i < 3; i++) {
    const top = 0.03 - i * 0.062;
    const bot = top - 0.075;
    const rt = 0.2 + i * 0.012;
    const rb = rt + 0.018;
    batch.add(lathe([[rt, top], [rb, bot]], 26), steel, { scale: [1, 1, 0.82] });
    batch.add(trim(ellipsePoints(rb, rb * 0.82, bot, 26), 0.005, true), brass);
    addRivetRing(batch, brass, rt + 0.009, (rt + 0.009) * 0.82, top - 0.035, 7, 0.007, -Math.PI / 2, Math.PI);
  }

  // Tassets hanging over each thigh
  [-1, 1].forEach((s) => {
    batch.add(latheSector([[0.24, -0.17], [0.258, -0.26], [0.275, -0.36]], s * 0.62, 0.8), steel, {
      scale: [1, 1, 0.85],
    });
    batch.add(
      trim(ellipsePoints(0.276, 0.276 * 0.85, -0.36, 8, s * 0.62 - 0.4, 0.8), 0.005),
      brass,
    );
    addRivetRing(batch, brass, 0.245, 0.245 * 0.85, -0.185, 2, 0.008, s * 0.62 - 0.22, 0.44);
  });

  // Sword belt and buckle
  batch.add(lathe([[0.214, 0.062], [0.214, 0.022]], 26), leather, { scale: [1, 1, 0.84] });
  batch.add(new THREE.BoxGeometry(0.06, 0.05, 0.012), brass, { pos: [0, 0.042, 0.185] });
  batch.add(new THREE.BoxGeometry(0.036, 0.028, 0.014), leather, { pos: [0, 0.042, 0.188] });

  // Front tabard panel with a pointed hem
  const tabard = new THREE.Shape();
  tabard.moveTo(-0.1, 0);
  tabard.lineTo(0.1, 0);
  tabard.lineTo(0.1, -0.28);
  tabard.lineTo(0, -0.36);
  tabard.lineTo(-0.1, -0.28);
  tabard.closePath();
  batch.add(extrude(tabard, 0.008), cloth, { pos: [0, 0.0, 0.198], rot: [-0.09, 0, 0] });
  batch.add(
    trim([[-0.1, -0.28, 0.236], [0, -0.36, 0.243], [0.1, -0.28, 0.236]], 0.005),
    brass,
    { rot: [-0.09, 0, 0] },
  );
  batch.add(extrude(crossPattyShape(0.09), 0.005), brass, {
    pos: [0, -0.14, 0.205],
    rot: [-0.09, 0, 0],
  });

  // Empty scabbard on the left hip
  batch.add(
    trim([[-0.2, 0.03, 0.06], [-0.24, -0.25, -0.06], [-0.27, -0.55, -0.19]], 0.018),
    leather,
  );
  batch.add(new THREE.CylinderGeometry(0.022, 0.012, 0.06, 10), brass, {
    pos: [-0.272, -0.57, -0.2],
    rot: [0.42, 0, 0.12],
    order: 'XYZ',
  });
  batch.add(new THREE.CylinderGeometry(0.023, 0.023, 0.04, 10), brass, {
    pos: [-0.205, 0.0, 0.045],
    rot: [0.35, 0, 0.13],
    order: 'XYZ',
  });
  batch.flush(sk.pelvis);

  // ---------- TORSO ----------
  // Breastplate and backplate, turned as one barrel with a forward swell
  const chestProfile: Array<[number, number]> = [
    [0.16, -0.03],
    [0.2, 0.02],
    [0.235, 0.12],
    [0.252, 0.24],
    [0.245, 0.36],
    [0.215, 0.44],
    [0.16, 0.5],
    [0.125, 0.52],
  ];
  batch.add(lathe(chestProfile, 32), steel, { scale: CHEST_SCALE });

  // Central keel ridge, down the front below the shield
  batch.add(
    trim(
      [
        [0, 0.03, 0.2 * 0.8 + 0.004],
        [0, 0.12, 0.235 * 0.8 + 0.004],
        [0, 0.2, 0.25 * 0.8 + 0.004],
      ],
      0.007,
    ),
    steel,
  );

  // Plackart: a second plate over the belly with a brass top edge
  batch.add(latheSector([[0.17, -0.035], [0.208, 0.02], [0.243, 0.12], [0.257, 0.19]], 0, 1.8, 18), steel, {
    scale: CHEST_SCALE,
  });
  batch.add(trim(ellipsePoints(0.259 * 1.1, 0.259 * 0.8, 0.19, 12, -0.9, 1.8), 0.006), brass);
  addRivetRing(batch, brass, 0.262 * 1.1, 0.262 * 0.8, 0.172, 5, 0.008, -0.75, 1.5);

  // Neckline and armhole edging
  batch.add(trim(ellipsePoints(0.128 * 1.1, 0.128 * 0.8, 0.518, 24), 0.008, true), brass);
  addRivetRing(batch, brass, 0.222 * 1.1, 0.222 * 0.8, 0.43, 7, 0.008, -1.1, 2.2);

  // Enamelled heraldic shield with a brass border and cross
  batch.add(extrude(heaterShieldShape(0.19, 0.22), 0.006), brass, { pos: [0, 0.31, 0.19] });
  batch.add(extrude(heaterShieldShape(0.165, 0.195), 0.008), enamel, { pos: [0, 0.312, 0.192] });
  batch.add(extrude(crossPattyShape(0.1), 0.006), brass, { pos: [0, 0.318, 0.2] });

  // Gorget: three neck rings
  for (let i = 0; i < 3; i++) {
    const y0 = 0.48 + i * 0.034;
    const r0 = 0.165 - i * 0.017;
    batch.add(lathe([[r0, y0], [r0 - 0.012, y0 + 0.042]], 22), i === 2 ? darkSteel : steel, {
      scale: [1.06, 1, 0.94],
    });
  }
  batch.add(trim(ellipsePoints((0.165 - 2 * 0.017 - 0.012) * 1.06, (0.165 - 2 * 0.017 - 0.012) * 0.94, 0.59, 20), 0.005, true), brass);

  // Cape clasps and chain across the collar
  [-1, 1].forEach((s) => {
    batch.add(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), brass, {
      pos: [s * 0.15, 0.47, 0.15],
      rot: [Math.PI / 2 - 0.5, 0, 0],
      order: 'XYZ',
    });
  });
  batch.add(trim([[-0.15, 0.47, 0.155], [0, 0.445, 0.19], [0.15, 0.47, 0.155]], 0.0045), brass);
  batch.flush(sk.torso);

  // Cape: curved to wrap the shoulders, flared and folded toward the hem
  const capeGeo = new THREE.PlaneGeometry(0.6, 0.98, 10, 12);
  const pos = capeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const down = (0.49 - y) / 0.98; // 0 at the collar, 1 at the hem
    const nx = x * (1 + down * 0.35);
    const wrap = 0.11 * (x / 0.3) ** 2 * (1 - down * 0.4);
    const folds = 0.016 * Math.sin(nx * 34) * down;
    pos.setXYZ(i, nx, y, wrap + folds);
  }
  capeGeo.computeVertexNormals();
  const cape = new THREE.Mesh(capeGeo, cloth);
  cape.position.set(0, 0.03, -0.215);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  sk.torso.add(cape);

  // ---------- HEAD ----------
  // Mail collar (aventail) closing the gap to the gorget
  batch.add(lathe([[0.105, -0.02], [0.092, 0.05], [0.086, 0.1]], 18), mail);

  // Helm skull
  batch.add(
    lathe(
      [
        [0.12, 0.04],
        [0.142, 0.09],
        [0.15, 0.15],
        [0.148, 0.2],
        [0.135, 0.25],
        [0.105, 0.29],
        [0.06, 0.315],
        [0.001, 0.322],
      ],
      28,
    ),
    steel,
    { scale: [0.95, 1, 1.08] },
  );

  // Visor: a forward-swept plate with eye slits and breaths
  const VIS: Vec3 = [0.98, 1, 1.2];
  const visorProfile: Array<[number, number]> = [
    [0.125, 0.065],
    [0.158, 0.1],
    [0.168, 0.15],
    [0.163, 0.2],
    [0.148, 0.235],
  ];
  batch.add(latheSector(visorProfile, 0, 2.0, 20), steel, { scale: VIS });
  batch.add(
    trim(
      visorProfile.map(([r, y]) => [0, y, r * VIS[2] + 0.004] as Vec3),
      0.006,
    ),
    darkSteel,
  );
  [-1, 1].forEach((s) => {
    batch.add(new THREE.BoxGeometry(0.064, 0.014, 0.03), black, {
      pos: [s * 0.042, 0.178, 0.193],
      rot: [0, s * 0.27, 0],
    });
  });
  batch.add(trim(ellipsePoints(0.168 * 0.98, 0.168 * 1.2, 0.192, 10, -0.6, 1.2), 0.0042), brass);
  for (const y of [0.112, 0.13]) {
    for (const a of [0.3, 0.45, 0.6]) {
      const r = 0.161;
      batch.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.02, 6), black, {
        pos: [Math.sin(a) * r * 0.98, y, Math.cos(a) * r * 1.2],
        rot: [Math.PI / 2, a, 0],
      });
    }
  }

  // Brow band around the sides and back, visor pivot bosses
  batch.add(
    trim(ellipsePoints(0.145 * 0.95, 0.145 * 1.08, 0.092, 18, 1.0, Math.PI * 2 - 2.0), 0.006),
    brass,
  );
  [-1, 1].forEach((s) => {
    batch.add(rivetGeo(0.016), brass, {
      pos: [s * 0.152 * 0.98, 0.17, 0.01],
      rot: [Math.PI / 2, s * Math.PI / 2, 0],
    });
  });

  // Comb ridge over the crown
  batch.add(
    trim(
      [
        [0, 0.24, 0.148],
        [0, 0.29, 0.118],
        [0, 0.326, 0.03],
        [0, 0.322, -0.05],
        [0, 0.29, -0.118],
        [0, 0.24, -0.148],
      ],
      0.009,
    ),
    darkSteel,
  );

  // Plume holder and a sweeping red plume
  batch.add(new THREE.CylinderGeometry(0.014, 0.018, 0.05, 10), brass, {
    pos: [0, 0.325, -0.075],
    rot: [-0.6, 0, 0],
  });
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 0.016;
    batch.add(
      trim(
        [
          [x * 0.6, 0.34, -0.085],
          [x * 1.4, 0.43, -0.14],
          [x * 2.0, 0.44, -0.25],
          [x * 2.5, 0.37, -0.34],
          [x * 2.8, 0.29, -0.37],
        ],
        k === 3 ? 0.016 : 0.013,
        false,
        5,
      ),
      cloth,
    );
  }
  batch.flush(sk.headGroup);

  // ---------- ARMS ----------
  const dressArm = (
    shoulder: THREE.Group,
    elbow: THREE.Group,
    s: number,
    upperOffset: Vec3,
    fore: { pos: Vec3; rotX: number; wristUp: boolean },
  ) => {
    // Pauldron: domed cap plus two lames and a brass edge
    batch.add(new THREE.SphereGeometry(0.112, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), steel, {
      pos: [s * 0.012, 0, 0],
      scale: [1.12, 0.85, 1.05],
    });
    for (let j = 0; j < 2; j++) {
      const r = 0.12 + j * 0.008;
      batch.add(lathe([[r, -j * 0.038], [r + 0.006, -0.046 - j * 0.038]], 20), j ? darkSteel : steel, {
        pos: [s * 0.012, 0, 0],
        scale: [1.12, 1, 1.05],
      });
    }
    batch.add(trim(ellipsePoints(0.134 * 1.12, 0.134 * 1.05, -0.084, 20), 0.005, true), brass, {
      pos: [s * 0.012, 0, 0],
    });
    addRivetRing(batch, brass, 0.124 * 1.12, 0.124 * 1.05, -0.005, 6, 0.008, s > 0 ? 0.4 : Math.PI + 0.4, Math.PI - 0.8);

    // Rerebrace (upper arm tube)
    batch.add(lathe([[0.059, -0.06], [0.057, -0.16], [0.051, -0.255]], 16), steel, { pos: upperOffset });
    batch.flush(shoulder);

    // Couter (elbow cop) with outer fan
    batch.add(new THREE.SphereGeometry(0.058, 14, 10), steel);
    batch.add(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 18), darkSteel, {
      pos: [s * 0.052, 0, -0.01],
      rot: [0, 0, Math.PI / 2],
      scale: [1, 1, 1.2],
      order: 'XYZ',
    });
    batch.add(rivetGeo(0.01), brass, { pos: [s * 0.058, 0, -0.01], rot: [0, 0, -s * Math.PI / 2], order: 'XYZ' });
    batch.flush(elbow);

    // Vambrace and gauntlet cuff, in the forearm's own frame
    const foreGroup = new THREE.Group();
    foreGroup.position.set(...fore.pos);
    foreGroup.rotation.x = fore.rotX;
    elbow.add(foreGroup);
    const d = fore.wristUp ? 1 : -1;
    batch.add(lathe([[0.046, -0.11 * d], [0.053, -0.03 * d], [0.05, 0.1 * d]], 16), steel);
    batch.add(lathe([[0.049, 0.1 * d], [0.064, 0.145 * d], [0.065, 0.155 * d]], 16), darkSteel);
    batch.add(trim(ellipsePoints(0.065, 0.065, 0.155 * d, 16), 0.004, true), brass);
    if (!fore.wristUp) {
      // Off hand: closed fist hanging below the cuff
      batch.add(new THREE.BoxGeometry(0.072, 0.08, 0.062), darkSteel, { pos: [0, -0.2, 0.004] });
      batch.add(trim([[-0.036, -0.22, 0.034], [0, -0.225, 0.038], [0.036, -0.22, 0.034]], 0.007), steel);
    }
    batch.flush(foreGroup);
  };

  dressArm(sk.leftShoulder, sk.leftElbow, -1, [-0.02, 0, 0], {
    pos: [0, -0.12, 0.04],
    rotX: -0.35,
    wristUp: false,
  });
  dressArm(sk.rightShoulder, sk.rightElbow, 1, [0.02, 0, 0.02], {
    pos: [0, -0.02, 0.12],
    rotX: Math.PI * 0.42,
    wristUp: true,
  });

  // Sword hand: a gauntleted fist wrapped round the grip
  batch.add(new THREE.BoxGeometry(0.068, 0.085, 0.072), darkSteel, { pos: [0, -0.06, 0] });
  batch.add(trim([[0.036, -0.09, -0.03], [0.04, -0.06, 0], [0.036, -0.03, 0.03]], 0.008), steel);
  batch.flush(sk.weaponPivot);

  return {
    cape,
    flashMaterials: [brass, mail, enamel],
    dispose: () => {
      textures.forEach((t) => t.dispose());
      black.dispose();
    },
  };
}
