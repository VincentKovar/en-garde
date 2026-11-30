import type { StrikeZone } from './types';

export type BloodParticleKind = 'droplet' | 'mist' | 'drip';

export interface PlayerHurtPulse {
  id: number;
  damage: number;
  zone: StrikeZone | null;
  heavy: boolean;
}

export interface BloodParticle {
  active: boolean;
  kind: BloodParticleKind;
  x: number; // Normalized [0..1] viewport X
  y: number; // Normalized [0..1] viewport Y
  vx: number; // Normalized viewport units/sec
  vy: number; // Normalized viewport units/sec
  radius: number; // Base radius in CSS px at 1080p reference
  alpha: number;
  age: number;
  maxLife: number;
  gravity: number;
  drag: number;
  dripLength: number; // Normalized vertical trail length for 'drip'
  hueVariant: number; // 0 = deep venous, 1 = arterial crimson, 2 = dark clot
}

export interface BloodSplatterPool {
  particles: BloodParticle[];
  cursor: number;
  activeCount: number;
  flashAlpha: number;
  flashCenterX: number;
  flashCenterY: number;
}

export interface ZoneImpactAnchor {
  x: number;
  y: number;
  spreadX: number;
  spreadY: number;
}

const DEFAULT_POOL_CAPACITY = 144;

export function getZoneImpactAnchor(zone: StrikeZone | null): ZoneImpactAnchor {
  switch (zone) {
    case 'head':
      return { x: 0.5, y: 0.16, spreadX: 0.34, spreadY: 0.13 };
    case 'chest':
      return { x: 0.5, y: 0.50, spreadX: 0.40, spreadY: 0.30 };
    case 'left_shoulder':
      return { x: 0.18, y: 0.34, spreadX: 0.18, spreadY: 0.22 };
    case 'right_shoulder':
      return { x: 0.82, y: 0.34, spreadX: 0.18, spreadY: 0.22 };
    case 'left_hip':
      return { x: 0.21, y: 0.68, spreadX: 0.18, spreadY: 0.22 };
    case 'right_hip':
      return { x: 0.79, y: 0.68, spreadX: 0.18, spreadY: 0.22 };
    default:
      return { x: 0.5, y: 0.46, spreadX: 0.42, spreadY: 0.34 };
  }
}

export function createBloodSplatterPool(capacity = DEFAULT_POOL_CAPACITY): BloodSplatterPool {
  const particles: BloodParticle[] = [];
  for (let i = 0; i < capacity; i++) {
    particles.push({
      active: false,
      kind: 'droplet',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 4,
      alpha: 0,
      age: 0,
      maxLife: 1,
      gravity: 0,
      drag: 1,
      dripLength: 0,
      hueVariant: 0,
    });
  }
  return {
    particles,
    cursor: 0,
    activeCount: 0,
    flashAlpha: 0,
    flashCenterX: 0.5,
    flashCenterY: 0.5,
  };
}

function allocParticle(pool: BloodSplatterPool): BloodParticle {
  const p = pool.particles[pool.cursor];
  pool.cursor = (pool.cursor + 1) % pool.particles.length;
  if (!p.active) {
    pool.activeCount += 1;
  }
  p.active = true;
  p.age = 0;
  p.dripLength = 0;
  return p;
}

/**
 * Push central spawns gently outward toward the peripheral frame so the center
 * targeting zone stays readable while hits still feel visceral.
 */
function nudgeFromCenter(x: number, y: number, minDist = 0.14): { x: number; y: number } {
  const dx = x - 0.5;
  const dy = y - 0.48;
  const dist = Math.hypot(dx, dy);
  if (dist >= minDist) return { x, y };
  if (dist < 0.001) return { x: x + minDist, y };
  const scale = minDist / dist;
  return {
    x: Math.max(0.03, Math.min(0.97, 0.5 + dx * scale)),
    y: Math.max(0.04, Math.min(0.96, 0.48 + dy * scale)),
  };
}

export function spawnBloodSplatter(
  pool: BloodSplatterPool,
  pulse: Pick<PlayerHurtPulse, 'damage' | 'zone' | 'heavy'>,
  rng: () => number = Math.random,
): number {
  const anchor = getZoneImpactAnchor(pulse.zone);
  const weight = Math.min(1.85, Math.max(0.6, pulse.damage / 16)) * (pulse.heavy ? 1.25 : 1.0);

  const mistCount = Math.round(5 * weight);
  const dropletCount = Math.round(22 * weight);
  const dripCount = Math.round(6 * weight);

  pool.flashAlpha = Math.min(0.85, Math.max(pool.flashAlpha, 0.38 * weight));
  pool.flashCenterX = anchor.x;
  pool.flashCenterY = anchor.y;

  let spawned = 0;

  // 1. Impact mist blotches clinging to the HUD glass
  for (let i = 0; i < mistCount; i++) {
    const p = allocParticle(pool);
    const rawX = anchor.x + (rng() - 0.5) * anchor.spreadX * 1.4;
    const rawY = anchor.y + (rng() - 0.5) * anchor.spreadY * 1.4;
    const pos = nudgeFromCenter(rawX, rawY, 0.16);
    p.kind = 'mist';
    p.x = pos.x;
    p.y = pos.y;
    p.vx = (pos.x - 0.5) * (0.06 + rng() * 0.08);
    p.vy = (pos.y - 0.48) * (0.05 + rng() * 0.07);
    p.radius = (26 + rng() * 34) * (0.85 + 0.25 * weight);
    p.alpha = 0.22 + rng() * 0.16;
    p.maxLife = 0.95 + rng() * 0.65;
    p.gravity = 0.01;
    p.drag = 4.2;
    p.hueVariant = rng() < 0.5 ? 0 : 2;
    spawned += 1;
  }

  // 2. High-velocity arterial spray droplets radiating outward from impact
  for (let i = 0; i < dropletCount; i++) {
    const p = allocParticle(pool);
    const rawX = anchor.x + (rng() - 0.5) * anchor.spreadX;
    const rawY = anchor.y + (rng() - 0.5) * anchor.spreadY;
    const pos = nudgeFromCenter(rawX, rawY, 0.11);

    const outAngle = Math.atan2(pos.y - 0.48, pos.x - 0.5) + (rng() - 0.5) * 1.35;
    const speed = (0.28 + rng() * 0.72) * (0.85 + 0.3 * weight);

    p.kind = 'droplet';
    p.x = pos.x;
    p.y = pos.y;
    p.vx = Math.cos(outAngle) * speed;
    p.vy = Math.sin(outAngle) * speed - 0.06 * rng();
    p.radius = (3.5 + rng() * 9.5) * (0.85 + 0.2 * weight);
    p.alpha = 0.68 + rng() * 0.28;
    p.maxLife = 0.7 + rng() * 0.85;
    p.gravity = 0.26 + rng() * 0.18;
    p.drag = 3.6 + rng() * 1.8;
    p.hueVariant = rng() < 0.45 ? 1 : rng() < 0.78 ? 0 : 2;
    spawned += 1;
  }

  // 3. Heavy slow-sliding screen-edge drips
  for (let i = 0; i < dripCount; i++) {
    const p = allocParticle(pool);
    const rawX = anchor.x + (rng() - 0.5) * anchor.spreadX * 1.5;
    const rawY = Math.min(0.76, anchor.y + (rng() - 0.5) * anchor.spreadY * 1.2);
    const pos = nudgeFromCenter(rawX, rawY, 0.18);

    p.kind = 'drip';
    p.x = pos.x;
    p.y = pos.y;
    p.vx = (rng() - 0.5) * 0.008;
    p.vy = 0.025 + rng() * 0.055;
    p.radius = 3.8 + rng() * 4.5;
    p.alpha = 0.78 + rng() * 0.18;
    p.maxLife = 1.45 + rng() * 1.15;
    p.gravity = 0.045 + rng() * 0.03;
    p.drag = 0.5;
    p.dripLength = 0.006;
    p.hueVariant = rng() < 0.6 ? 0 : 2;
    spawned += 1;
  }

  return spawned;
}

export function stepBloodSplatter(pool: BloodSplatterPool, dt: number): void {
  const clampedDt = Math.min(Math.max(dt, 0), 0.08);
  if (clampedDt <= 0) return;

  if (pool.flashAlpha > 0) {
    pool.flashAlpha = Math.max(0, pool.flashAlpha - clampedDt * 2.1);
  }

  let active = 0;
  for (let i = 0; i < pool.particles.length; i++) {
    const p = pool.particles[i];
    if (!p.active) continue;

    p.age += clampedDt;
    if (p.age >= p.maxLife) {
      p.active = false;
      continue;
    }

    active += 1;
    const damp = Math.exp(-p.drag * clampedDt);
    p.vx *= damp;
    p.vy = p.vy * damp + p.gravity * clampedDt;

    const prevY = p.y;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;

    if (p.kind === 'drip') {
      const dy = Math.max(0, p.y - prevY);
      p.dripLength = Math.min(0.14, p.dripLength + dy * 1.35);
    }
  }

  pool.activeCount = active;
}
