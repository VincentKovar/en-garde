export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type EnvironmentId = 'castle' | 'pirate_ship' | 'medieval_street' | 'icy_caverns';

export type TimeOfDayPresetId = 'noon' | 'sunset' | 'midnight' | 'fog';

export interface SwordGlintProfile {
  specularColor: string;
  specularIntensity: number;
  bladeRoughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
  glintColor: string;
  glintPeakStrength: number;
  glintSize: number;
  sharpness: number;
}

export interface TimeOfDayPreset {
  id: TimeOfDayPresetId;
  label: string;
  shortDesc: string;
  swatchHex: string;
  skyColor: string;
  fogColor: string;
  fogDensityMultiplier: number;
  hemisphereSkyColor: string;
  hemisphereGroundColor: string;
  hemisphereIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  environmentIntensity: number;
  exposure: number;
  glint: SwordGlintProfile;
}

export type StrikeZone =
  | 'head'
  | 'chest'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'left_hip'
  | 'right_hip';

export type AttackMotionType =
  | 'chop'
  | 'thrust'
  | 'slash_left'
  | 'slash_right'
  | 'slash_low_left'
  | 'slash_low_right';

export type DefenseAction =
  | 'none'
  | 'block_high'
  | 'block_left'
  | 'block_right'
  | 'retreat';

export type ActionState =
  | 'idle'
  | 'windup'
  | 'active'
  | 'recovery'
  | 'blocking'
  | 'retreating'
  | 'staggered'
  | 'ko';

export interface ZoneDefinition {
  id: StrikeZone;
  label: string;
  motion: AttackMotionType;
  staminaCost: number;
  baseDamage: number;
  windupDuration: number;
  activeDuration: number;
  recoveryDuration: number;
  counteredBy: DefenseAction;
  defenseHintKey: 'W' | 'A' | 'D' | 'S';
  telegraphLabel: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  environment: EnvironmentId;
  environmentTitle: string;
  defaultTimeOfDay: TimeOfDayPresetId;
  enemyName: string;
  enemyTitle: string;
  combatStyle: string;
  enemyMaxHp: number;
  enemyMaxStamina: number;
  enemySpeedMultiplier: number;
  enemyStaminaRecharge: number;
  enemyBlockChance: number;
  enemyAttackCooldownMin: number;
  enemyAttackCooldownMax: number;
  enemyComboChance: number;
  /** Chance the enemy turns the player's riposte aside and fires back (starts or extends a rally). */
  enemyCounterParryChance: number;
  /** Chance that an enemy block of a plain player strike is a parry that earns the enemy a quick riposte. */
  enemyParryChance: number;
  /** Chance an attack is a feint that switches target partway through the windup. */
  enemyFeintChance: number;
  /** Stretches this opponent's attack windups (warning time). 1 = normal, 1.15 = 15% more time to read and parry. */
  enemyWindupScale?: number;
  attackWeights: Record<StrikeZone, number>;
  palette: {
    armorPrimary: string;
    armorSecondary: string;
    clothAccent: string;
    bladeMetal: string;
    skyTop: string;
    horizonFog: string;
    accentHex: string;
  };
}

export interface CombatantState {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  staminaRechargeRate: number;
  action: ActionState;
  actionTimer: number;
  actionDuration: number;
  activeZone: StrikeZone | null;
  hasDealtActiveHit: boolean;
  defense: DefenseAction;
  defenseHoldTime: number;
  retreatCooldown: number;
  riposteWindow: number;
  staggerTimer: number;
  hitFlashTimer: number;
}

export type CombatEventType =
  | 'player_swing'
  | 'enemy_windup'
  | 'enemy_swing'
  | 'player_hit_enemy'
  | 'enemy_blocked_player'
  | 'player_blocked_enemy'
  | 'player_parry'
  | 'retreat_counter'
  | 'enemy_hit_player'
  | 'guard_break_player'
  | 'guard_break_enemy'
  | 'stamina_exhausted'
  | 'player_retreat'
  | 'enemy_ko'
  | 'player_ko'
  | 'enemy_parry'
  | 'enemy_counter_parry';

export interface CombatEvent {
  type: CombatEventType;
  zone?: StrikeZone;
  damage?: number;
  callout?: string;
  heavy?: boolean;
}

export interface ZoneTelemetry {
  attempts: number;
  hits: number;
  blocked: number;
  damage: number;
}

export interface StrikeAccuracyPoint {
  swingIndex: number;
  timeSec: number;
  zone: StrikeZone;
  landed: boolean;
  cumulativeAccuracy: number;
}

export interface DuelStats {
  damageDealt: number;
  damageTaken: number;
  hitsLanded: number;
  parriesAndCounters: number;
  swingsAttempted: number;
  elapsedSeconds: number;
  comboStreak: number;
  bestCombo: number;
  zoneBreakdown: Record<StrikeZone, ZoneTelemetry>;
  accuracyHistory: StrikeAccuracyPoint[];
}

export interface DuelState {
  levelIndex: number;
  level: LevelConfig;
  player: CombatantState;
  enemy: CombatantState;
  enemyNextAttackTimer: number;
  enemyPendingCombo: number;
  enemyLastGuardSwitchTimer: number;
  /** Number of blade clashes in the current exchange (parry, counter-parry, parry...). */
  rally: number;
  /** Length of the enemy's current or most recent windup, used to judge parries fairly. */
  enemyWindupDuration: number;
  /** Seconds until the current windup switches target (feint); negative when no feint is pending. */
  enemyFeintTimer: number;
  bestRally: number;
  hitstopTimer: number;
  cameraTrauma: number;
  stats: DuelStats;
  outcome: 'ongoing' | 'victory' | 'defeat';
  koSequenceTimer: number;
  events: CombatEvent[];
}
