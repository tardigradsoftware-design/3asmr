import type { Settings, PaletteId, BgId, MachineStyle } from './types';

export const PALETTES: Record<PaletteId, string[]> = {
  classic: ['#ff4757', '#ffa502', '#ffdd59', '#2ed573', '#1e90ff', '#a55eea', '#ff6b81', '#22d3ee'],
  neon: ['#39ff14', '#00e5ff', '#ff2079', '#ffe600', '#b026ff', '#ff6ec7'],
  ocean: ['#00b4d8', '#0077b6', '#90e0ef', '#48cae4', '#ade8f4', '#caf0f8'],
  sunset: ['#ff6b6b', '#ffa94d', '#ffd43b', '#f783ac', '#e599f7', '#ff8787'],
  pastel: ['#ffd6e0', '#c9f2ff', '#d8ffd6', '#fff3c4', '#e8d6ff', '#ffe5cc'],
  mono: ['#ffffff', '#c8ccd4', '#9aa0ab', '#22d3ee'],
  tr: ['#e30a17', '#ffffff'],
};

export const PALETTE_LABELS: Record<PaletteId, string> = {
  classic: 'Klasik', neon: 'Neon', ocean: 'Okyanus', sunset: 'Gün Batımı',
  pastel: 'Pastel', mono: 'Mono', tr: 'Ay Yıldız',
};

export const BGS: Record<BgId, { top: string; bottom: string; glow: string }> = {
  night: { top: '#0b0e17', bottom: '#05060a', glow: '#141a2e' },
  carbon: { top: '#14161c', bottom: '#0a0b0e', glow: '#1c2029' },
  violet: { top: '#150a26', bottom: '#07030f', glow: '#241040' },
};

export const MACHINE_STYLES: Record<MachineStyle, { a: string; b: string; edge: string; label: string }> = {
  steel: { a: '#d7dde8', b: '#7e8798', edge: '#f2f5fa', label: 'Çelik' },
  neon: { a: '#232837', b: '#12151f', edge: '#22d3ee', label: 'Neon' },
  gold: { a: '#ffe08a', b: '#b8860b', edge: '#fff3c4', label: 'Altın' },
  carbon: { a: '#3a4150', b: '#1b1f28', edge: '#5a6478', label: 'Karbon' },
  crimson: { a: '#ff7b8e', b: '#b3122e', edge: '#ffd0d7', label: 'Kızıl' },
};

export const ACCENTS = ['#22d3ee', '#a78bfa', '#39ff14', '#ff2079', '#ffe600', '#ffffff', '#ff5d3a'];

export const DEFAULTS: Settings = {
  mode: 'cpress',
  seed: 42871,
  arenaShape: 'circle',
  arenaScale: 0.95,
  bg: 'night',
  ballStyle: 'glossy',
  palette: 'classic',
  ballRadius: 16,
  ballSpeed: 620,
  restitution: 0.92,
  gravity: 0,
  maxBalls: 380,
  children: 2,
  photo: null,
  machineSpeed: 1,
  machineStyle: 'steel',
  accent: '#22d3ee',
  effect: 'confetti',
  trails: false,
  glow: true,
  shake: true,
  soundMode: 'fx',
  sound: 'pop',
  machineSound: true,
  volume: 0.8,
  duration: 25,
  fps: 30,
  resolution: 1080,
  title: '',
  counter: true,
  watermark: true,
};

/** Fields that require the simulation to be rebuilt when changed. */
export const STRUCTURAL = new Set([
  'mode', 'seed', 'arenaShape', 'arenaScale', 'ballRadius', 'gravity', 'photo',
]);

const STORAGE_KEY = '3asmr:settings:v1';

export function clampSettings(s: Settings): Settings {
  const c = { ...DEFAULTS, ...s };
  c.seed = Math.max(1, Math.min(999999, Math.floor(Number(c.seed) || 1)));
  c.arenaScale = clampNum(c.arenaScale, 0.7, 1.05, DEFAULTS.arenaScale);
  c.ballRadius = clampNum(c.ballRadius, 9, 28, DEFAULTS.ballRadius);
  c.ballSpeed = clampNum(c.ballSpeed, 250, 1150, DEFAULTS.ballSpeed);
  c.restitution = clampNum(c.restitution, 0.55, 1, DEFAULTS.restitution);
  c.gravity = clampNum(c.gravity, 0, 1.5, DEFAULTS.gravity);
  c.maxBalls = Math.round(clampNum(c.maxBalls, 60, 800, DEFAULTS.maxBalls));
  c.children = Math.round(clampNum(c.children, 1, 4, DEFAULTS.children));
  c.machineSpeed = clampNum(c.machineSpeed, 0.4, 2.2, DEFAULTS.machineSpeed);
  c.volume = clampNum(c.volume, 0, 1, DEFAULTS.volume);
  c.duration = Math.round(clampNum(c.duration, 8, 60, DEFAULTS.duration));
  c.fps = c.fps === 60 ? 60 : 30;
  c.resolution = c.resolution === 540 ? 540 : c.resolution === 720 ? 720 : 1080;
  c.title = String(c.title ?? '').slice(0, 42);
  if (typeof c.photo === 'string' && !c.photo.startsWith('data:image/')) c.photo = null;
  if (typeof c.photo === 'string' && c.photo.length > 2_500_000) c.photo = null;
  return c;
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return clampSettings({ ...DEFAULTS, ...parsed });
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    const toSave: Settings = { ...s };
    // Keep storage lean: very large photos are session-only.
    if (toSave.photo && toSave.photo.length > 700_000) toSave.photo = null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    /* storage full or unavailable — ignore */
  }
}
