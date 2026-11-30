import type { SwordGlintProfile, TimeOfDayPreset, TimeOfDayPresetId } from './types';

export const ALL_TIME_OF_DAY_PRESETS: TimeOfDayPresetId[] = [
  'noon',
  'sunset',
  'midnight',
  'fog',
];

export const TIME_OF_DAY_PRESETS: Record<TimeOfDayPresetId, TimeOfDayPreset> = {
  noon: {
    id: 'noon',
    label: 'Noon',
    shortDesc: 'Solar White Glint',
    swatchHex: '#f6d88c',
    skyColor: '#8fb9e0',
    fogColor: '#c8d6df',
    fogDensityMultiplier: 0.62,
    hemisphereSkyColor: '#d9ecff',
    hemisphereGroundColor: '#6f614d',
    hemisphereIntensity: 1.05,
    keyColor: '#fff5de',
    keyIntensity: 2.55,
    keyPosition: [6, 18, 9],
    rimColor: '#98c4f0',
    rimIntensity: 0.72,
    rimPosition: [-8, 9, -10],
    environmentIntensity: 1.15,
    exposure: 1.18,
    glint: {
      specularColor: '#ffffff',
      specularIntensity: 1.7,
      bladeRoughness: 0.11,
      clearcoat: 0.82,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
      glintColor: '#fff8de',
      glintPeakStrength: 0.94,
      glintSize: 1.0,
      sharpness: 8.5,
    },
  },
  sunset: {
    id: 'sunset',
    label: 'Sunset',
    shortDesc: 'Molten Amber Edge',
    swatchHex: '#f0823c',
    skyColor: '#6b334c',
    fogColor: '#c96f49',
    fogDensityMultiplier: 1.55,
    hemisphereSkyColor: '#ff9b6a',
    hemisphereGroundColor: '#361a1e',
    hemisphereIntensity: 0.68,
    keyColor: '#ff8038',
    keyIntensity: 2.85,
    keyPosition: [13, 3.6, -6.5],
    rimColor: '#7568b8',
    rimIntensity: 1.15,
    rimPosition: [-9, 6, 8],
    environmentIntensity: 0.82,
    exposure: 1.08,
    glint: {
      specularColor: '#ffbc6b',
      specularIntensity: 2.0,
      bladeRoughness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.45,
      glintColor: '#ff9d3b',
      glintPeakStrength: 1.18,
      glintSize: 1.24,
      sharpness: 7.0,
    },
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    shortDesc: 'Moonlit Silver Sheen',
    swatchHex: '#7daef2',
    skyColor: '#060c18',
    fogColor: '#0d172c',
    fogDensityMultiplier: 2.1,
    hemisphereSkyColor: '#35568f',
    hemisphereGroundColor: '#0b0e17',
    hemisphereIntensity: 0.42,
    keyColor: '#8cb8ff',
    keyIntensity: 1.45,
    keyPosition: [-8, 13, -10],
    rimColor: '#c7e0ff',
    rimIntensity: 1.45,
    rimPosition: [9, 7, 7],
    environmentIntensity: 0.36,
    exposure: 0.86,
    glint: {
      specularColor: '#c4e2ff',
      specularIntensity: 1.85,
      bladeRoughness: 0.12,
      clearcoat: 0.82,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
      glintColor: '#a3d3ff',
      glintPeakStrength: 1.05,
      glintSize: 1.02,
      sharpness: 10.5,
    },
  },
  fog: {
    id: 'fog',
    label: 'Fog',
    shortDesc: 'Diffused Mist Glaze',
    swatchHex: '#9fb4bd',
    skyColor: '#81959e',
    fogColor: '#9eb0b8',
    fogDensityMultiplier: 4.4,
    hemisphereSkyColor: '#c6d5db',
    hemisphereGroundColor: '#48545a',
    hemisphereIntensity: 0.85,
    keyColor: '#d9e3e8',
    keyIntensity: 1.05,
    keyPosition: [4, 11, 6],
    rimColor: '#b4c5cc',
    rimIntensity: 0.45,
    rimPosition: [-6, 8, -7],
    environmentIntensity: 0.58,
    exposure: 0.98,
    glint: {
      specularColor: '#cfdce0',
      specularIntensity: 0.58,
      bladeRoughness: 0.38,
      clearcoat: 0.16,
      clearcoatRoughness: 0.44,
      envMapIntensity: 0.52,
      glintColor: '#dce8ed',
      glintPeakStrength: 0.26,
      glintSize: 1.48,
      sharpness: 3.0,
    },
  },
};

export function isTimeOfDayPresetId(value: string | null): value is TimeOfDayPresetId {
  return value === 'noon' || value === 'sunset' || value === 'midnight' || value === 'fog';
}

export interface SwordGlintInput {
  /** World-space blade axis or edge normal (need not be unit length). */
  bladeDirX: number;
  bladeDirY: number;
  bladeDirZ: number;
  /** World-space view vector from blade toward camera (need not be unit length). */
  viewDirX: number;
  viewDirY: number;
  viewDirZ: number;
  /** Active light position [x, y, z] from the time-of-day preset. */
  lightPosition: readonly [number, number, number];
  /** 0..1 combat action intensity (windup/active/recovery). */
  swingEnergy: number;
  isBlocking: boolean;
  isRiposte: boolean;
  glint: SwordGlintProfile;
}

export interface SwordGlintOutput {
  /** Final 0..1+ emissive/flare intensity along blade bevel. */
  intensity: number;
  /** Normalized 0.15..0.88 position along blade length where specular hot-spot centers. */
  hotspotT: number;
}

/**
 * Computes half-vector Blinn-Phong specular alignment between sword blade orientation,
 * camera view direction, and the active time-of-day directional light, amplified during
 * combat swings, blocks, and ripostes.
 */
export function computeSwordGlintResponse(input: SwordGlintInput): SwordGlintOutput {
  const bLen = Math.hypot(input.bladeDirX, input.bladeDirY, input.bladeDirZ) || 1;
  const bx = input.bladeDirX / bLen;
  const by = input.bladeDirY / bLen;
  const bz = input.bladeDirZ / bLen;

  const vLen = Math.hypot(input.viewDirX, input.viewDirY, input.viewDirZ) || 1;
  const vx = input.viewDirX / vLen;
  const vy = input.viewDirY / vLen;
  const vz = input.viewDirZ / vLen;

  const [lxRaw, lyRaw, lzRaw] = input.lightPosition;
  const lLen = Math.hypot(lxRaw, lyRaw, lzRaw) || 1;
  const lx = lxRaw / lLen;
  const ly = lyRaw / lLen;
  const lz = lzRaw / lLen;

  // Half-vector between view and key light
  let hx = lx + vx;
  let hy = ly + vy;
  let hz = lz + vz;
  const hLen = Math.hypot(hx, hy, hz) || 1;
  hx /= hLen;
  hy /= hLen;
  hz /= hLen;

  // Anisotropic blade-ridge alignment: grazing reflection peaks perpendicular/aligned to bevel
  const align = Math.abs(bx * hx + by * hy + bz * hz);
  const specAlignment = Math.pow(Math.min(1, 0.25 + align * 0.75), Math.max(1.5, input.glint.sharpness * 0.42));

  const actionBoost =
    1.0 +
    input.swingEnergy * 0.95 +
    (input.isBlocking ? 0.45 : 0) +
    (input.isRiposte ? 0.65 : 0);

  const rawIntensity = input.glint.glintPeakStrength * (0.24 + 0.76 * specAlignment) * actionBoost;
  const intensity = Math.min(1.85, Math.max(0.04, rawIntensity));

  // Shift specular hot-spot smoothly along the blade length based on light elevation & blade pitch
  const lightDot = bx * lx + by * ly + bz * lz;
  const hotspotT = Math.max(0.18, Math.min(0.88, 0.52 + lightDot * 0.34));

  return { intensity, hotspotT };
}
