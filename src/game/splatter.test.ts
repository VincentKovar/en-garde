import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createBloodSplatterPool,
  getZoneImpactAnchor,
  spawnBloodSplatter,
  stepBloodSplatter,
} from './splatter';

function createDeterministicRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

describe('HUD blood splatter particle system', () => {
  it('enforces fixed ring-buffer capacity without overflow across many hits', () => {
    const pool = createBloodSplatterPool(64);
    const rng = createDeterministicRng(101);

    for (let i = 0; i < 15; i++) {
      spawnBloodSplatter(pool, { damage: 22, zone: 'chest', heavy: true }, rng);
    }

    assert.equal(pool.particles.length, 64);
    assert.ok(pool.activeCount <= 64);
    assert.ok(pool.activeCount > 0);
  });

  it('biases splatter anchors directionally according to incoming strike zone', () => {
    const leftAnchor = getZoneImpactAnchor('left_shoulder');
    const rightAnchor = getZoneImpactAnchor('right_shoulder');
    const headAnchor = getZoneImpactAnchor('head');

    assert.ok(leftAnchor.x < 0.35);
    assert.ok(rightAnchor.x > 0.65);
    assert.ok(headAnchor.y < 0.25);

    const rng = createDeterministicRng(7);
    const leftPool = createBloodSplatterPool();
    spawnBloodSplatter(leftPool, { damage: 18, zone: 'left_hip', heavy: false }, rng);
    const leftParticles = leftPool.particles.filter((p) => p.active);
    const avgLeftX = leftParticles.reduce((acc, p) => acc + p.x, 0) / leftParticles.length;
    assert.ok(avgLeftX < 0.45, `Expected left_hip avg X < 0.45, got ${avgLeftX}`);

    const rightPool = createBloodSplatterPool();
    spawnBloodSplatter(rightPool, { damage: 18, zone: 'right_hip', heavy: false }, rng);
    const rightParticles = rightPool.particles.filter((p) => p.active);
    const avgRightX = rightParticles.reduce((acc, p) => acc + p.x, 0) / rightParticles.length;
    assert.ok(avgRightX > 0.55, `Expected right_hip avg X > 0.55, got ${avgRightX}`);
  });

  it('scales burst count and flash alpha with strike damage and weight', () => {
    const rngA = createDeterministicRng(55);
    const lightPool = createBloodSplatterPool();
    const lightCount = spawnBloodSplatter(
      lightPool,
      { damage: 6, zone: 'chest', heavy: false },
      rngA,
    );

    const rngB = createDeterministicRng(55);
    const heavyPool = createBloodSplatterPool();
    const heavyCount = spawnBloodSplatter(
      heavyPool,
      { damage: 28, zone: 'head', heavy: true },
      rngB,
    );

    assert.ok(heavyCount > lightCount, `Expected heavy (${heavyCount}) > light (${lightCount})`);
    assert.ok(heavyPool.flashAlpha > lightPool.flashAlpha);
  });

  it('integrates drip trails downward and clears all particles once lifetimes expire', () => {
    const pool = createBloodSplatterPool();
    const rng = createDeterministicRng(99);
    spawnBloodSplatter(pool, { damage: 20, zone: 'head', heavy: true }, rng);

    const firstDrip = pool.particles.find((p) => p.active && p.kind === 'drip');
    assert.ok(firstDrip, 'Expected at least one drip particle');
    const initialY = firstDrip.y;

    for (let i = 0; i < 10; i++) {
      stepBloodSplatter(pool, 0.04);
    }

    assert.ok(firstDrip.y > initialY, 'Expected drip to slide downward');
    assert.ok(firstDrip.dripLength > 0.006, 'Expected drip trail length to grow');

    // Advance past max particle lifetime (~2.6s)
    for (let i = 0; i < 80; i++) {
      stepBloodSplatter(pool, 0.05);
    }

    assert.equal(pool.activeCount, 0);
    assert.equal(pool.flashAlpha, 0);
  });
});
