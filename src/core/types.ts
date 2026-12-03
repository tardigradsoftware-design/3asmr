// 3ASMR Studio — core types

export const W = 1080;
export const H = 1920;
export const CX = W / 2;
export const CY = H / 2;

export type ModeId =
  | 'cpress' | 'bigpress' | 'quad' | 'hooks' | 'shredder'
  | 'rings' | 'multiply'
  | 'race' | 'paint' | 'plinko'
  | 'glass';

export type ArenaShape = 'circle' | 'square' | 'hexagon' | 'star' | 'heart';
export type BgId = 'night' | 'carbon' | 'violet';
export type BallStyle = 'glossy' | 'neon' | 'glass' | 'matte' | 'pixel';
export type PaletteId = 'classic' | 'neon' | 'ocean' | 'sunset' | 'pastel' | 'mono' | 'tr';
export type MachineStyle = 'steel' | 'neon' | 'gold' | 'carbon' | 'crimson';
export type EffectId = 'confetti' | 'sparks' | 'shockwave' | 'bubbles' | 'none';
export type SoundId = 'pop' | 'cork' | 'glass' | 'crack' | 'thud';
export type SoundMode = 'fx' | 'melody' | 'off';

export interface Settings {
  mode: ModeId;
  seed: number;
  arenaShape: ArenaShape;
  arenaScale: number;
  bg: BgId;
  ballStyle: BallStyle;
  palette: PaletteId;
  ballRadius: number;
  ballSpeed: number;
  restitution: number;
  gravity: number;
  maxBalls: number;
  children: number;
  photo: string | null;
  machineSpeed: number;
  machineStyle: MachineStyle;
  accent: string;
  effect: EffectId;
  trails: boolean;
  glow: boolean;
  shake: boolean;
  soundMode: SoundMode;
  sound: SoundId;
  machineSound: boolean;
  volume: number;
  duration: number;
  fps: 30 | 60;
  resolution: 540 | 720 | 1080;
  title: string;
  counter: boolean;
  watermark: boolean;
}

export type SimEventKind =
  | 'crush' | 'bounce' | 'escape' | 'shatter' | 'burst'
  | 'machine' | 'win' | 'paint' | 'drop';

export interface SimEvent {
  t: number;
  kind: SimEventKind;
  x: number;
  y: number;
  power: number;
  note: number;
}

export interface Ball {
  body: Matter.Body;
  r: number;
  colorIdx: number;
  customColor?: string;
  team: number;
  invuln: number;
  bounceCd: number;
  px: number;
  py: number;
  born: number;
  hitPanel?: boolean;
  stuckT?: number;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number;
  color: string; kind: 'confetti' | 'spark' | 'bubble' | 'ring' | 'shard';
  rot: number; vr: number;
}

export interface ModeDef {
  id: ModeId;
  name: string;
  icon: string;
  desc: string;
  category: 'makine' | 'klasik' | 'yaris' | 'kirilma';
  defaults: Partial<Settings>;
  hide: string[];
  fixedShape?: ArenaShape;
  /** Per-mode ball material overrides (gravity modes need grip + lower bounce). */
  ballPhysics?: { restitution?: number; friction?: number; frictionAir?: number };
  create(sim: import('./sim').Sim): ModeInstance;
}

export interface ModeInstance {
  /** Advance kinematics; called every physics substep with substep dt. */
  move?(dt: number): void;
  /** Per-frame logic (spawning, win checks). */
  update?(dt: number): void;
  /** Geometric crush/interaction test per ball, called every substep. Return true to consume ball. */
  hit?(ball: Ball): boolean;
  /** Wall bounce hook. */
  onBounce?(ball: Ball): void;
  /** Custom extra constraints per substep (rings etc). */
  constrain?(ball: Ball): void;
  /** Where crushed-ball children appear (default: crush point). */
  childSpawn?(sim: import('./sim').Sim, ball: Ball): { x: number; y: number };
  /** Skip constant-speed normalization (gravity-driven modes set this via settings). */
  noNormalize?: boolean;
  /** Draw machine / mode visuals. layer: 'under' (below balls) or 'over' (above). */
  draw?(ctx: CanvasRenderingContext2D, layer: 'under' | 'over'): void;
  counter?(): string;
  /** Natural finish reached? */
  done?(): boolean;
}
