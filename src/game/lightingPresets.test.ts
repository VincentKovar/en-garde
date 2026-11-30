import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LEVELS } from './levels';
import {
  ALL_TIME_OF_DAY_PRESETS,
  computeSwordGlintResponse,
  isTimeOfDayPresetId,
  TIME_OF_DAY_PRESETS,
} from './lightingPresets';

describe('Time-of-day lighting presets & sword glint response', () => {
  it('defines distinct noon, sunset, midnight, and fog presets mapped cleanly to the 4 arenas', () => {
    assert.deepEqual(ALL_TIME_OF_DAY_PRESETS, ['noon', 'sunset', 'midnight', 'fog']);
    assert.equal(LEVELS.length, 4);

    const defaults = new Set(LEVELS.map((l) => l.defaultTimeOfDay));
    assert.equal(defaults.size, 4, 'Each arena defaults to a unique time-of-day preset');

    for (const id of ALL_TIME_OF_DAY_PRESETS) {
      assert.ok(isTimeOfDayPresetId(id));
      const preset = TIME_OF_DAY_PRESETS[id];
      assert.ok(preset.glint.bladeRoughness > 0 && preset.glint.bladeRoughness < 1);
      assert.ok(preset.fogDensityMultiplier > 0);
    }
    assert.equal(isTimeOfDayPresetId('invalid'), false);
  });

  it('produces stronger, crisper sword glint at sunset/noon than diffused fog', () => {
    const baseInput = {
      bladeDirX: 0.4,
      bladeDirY: 0.7,
      bladeDirZ: -0.5,
      viewDirX: 0,
      viewDirY: 0.2,
      viewDirZ: 1,
      swingEnergy: 0.85,
      isBlocking: false,
      isRiposte: false,
    };

    const sunsetGlint = computeSwordGlintResponse({
      ...baseInput,
      lightPosition: TIME_OF_DAY_PRESETS.sunset.keyPosition,
      glint: TIME_OF_DAY_PRESETS.sunset.glint,
    });
    const noonGlint = computeSwordGlintResponse({
      ...baseInput,
      lightPosition: TIME_OF_DAY_PRESETS.noon.keyPosition,
      glint: TIME_OF_DAY_PRESETS.noon.glint,
    });
    const fogGlint = computeSwordGlintResponse({
      ...baseInput,
      lightPosition: TIME_OF_DAY_PRESETS.fog.keyPosition,
      glint: TIME_OF_DAY_PRESETS.fog.glint,
    });

    assert.ok(sunsetGlint.intensity > fogGlint.intensity * 2.2);
    assert.ok(noonGlint.intensity > fogGlint.intensity * 2.0);
    assert.ok(
      TIME_OF_DAY_PRESETS.fog.glint.bladeRoughness >
        TIME_OF_DAY_PRESETS.noon.glint.bladeRoughness * 2,
    );
  });

  it('amplifies glint intensity during swings, blocks, and riposte windows', () => {
    const preset = TIME_OF_DAY_PRESETS.midnight;
    const idle = computeSwordGlintResponse({
      bladeDirX: 0.1,
      bladeDirY: 0.9,
      bladeDirZ: -0.4,
      viewDirX: 0,
      viewDirY: 0.15,
      viewDirZ: 1,
      lightPosition: preset.keyPosition,
      swingEnergy: 0,
      isBlocking: false,
      isRiposte: false,
      glint: preset.glint,
    });

    const swingRiposte = computeSwordGlintResponse({
      bladeDirX: 0.1,
      bladeDirY: 0.9,
      bladeDirZ: -0.4,
      viewDirX: 0,
      viewDirY: 0.15,
      viewDirZ: 1,
      lightPosition: preset.keyPosition,
      swingEnergy: 1,
      isBlocking: false,
      isRiposte: true,
      glint: preset.glint,
    });

    assert.ok(swingRiposte.intensity > idle.intensity * 1.8);
    assert.ok(swingRiposte.hotspotT >= 0.18 && swingRiposte.hotspotT <= 0.88);
  });
});
