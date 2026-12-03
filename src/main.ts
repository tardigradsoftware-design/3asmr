import '@fontsource-variable/inter';
import './style.css';
import { loadSettings, saveSettings, clampSettings, STRUCTURAL, PALETTES } from './core/settings';
import { MODES } from './core/modes';
import { Sim } from './core/sim';
import { Renderer } from './render/renderer';
import { LiveAudio } from './audio/live';
import { Panel } from './ui/panel';
import { exportVideo, ExportCancelled, type ExportResult } from './export/exporter';
import type { Settings, ModeId } from './core/types';
import { el } from './ui/controls';

// ------------------------------------------------------------------ state
let settings: Settings = loadSettings();
const renderer = new Renderer();
const live = new LiveAudio();
let sim: Sim;
let playing = true;
let exporting = false;
let cancelled = false;
let restartAt = 0;
let lastSoundMode: Settings['soundMode'] = 'fx';
let currentUrl: string | null = null;
let currentResult: ExportResult | null = null;
let saveTimer = 0;

// ------------------------------------------------------------------ dom
const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');
const ctx = canvas.getContext('2d', { alpha: false })!;
const stage = $('stage');
const wrap = $('canvasWrap');
const panelRoot = $('panelBody');
const btnPlay = $<HTMLButtonElement>('btnPlay');
const btnReset = $<HTMLButtonElement>('btnReset');
const btnDice = $<HTMLButtonElement>('btnDice');
const btnMute = $<HTMLButtonElement>('btnMute');
const btnExport = $<HTMLButtonElement>('btnExport');
const btnSettings = $<HTMLButtonElement>('btnSettings');
const backdrop = $('sheetBackdrop');
const modeLabel = $('modeLabel');

const ICONS = {
  play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.88l10.5-6.86a1.05 1.05 0 0 0 0-1.76L9.56 4.26A1.04 1.04 0 0 0 8 5.14Z"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
  reset: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 4 3 9 8 9"/></svg>',
  dice: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
  sound: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  muted: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="16" y1="9" x2="22" y2="15"/><line x1="22" y1="9" x2="16" y2="15"/></svg>',
  sliders: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.4" fill="var(--bg-panel)"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.4" fill="var(--bg-panel)"/></svg>',
  film: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/></svg>',
};

// ------------------------------------------------------------------ sim
function makeSim(): Sim {
  return new Sim(settings, { onEvent: (ev) => live.play(ev, settings) });
}
function rebuild(): void {
  sim?.destroy();
  sim = makeSim();
  restartAt = 0;
}
function scheduleSave(): void {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => saveSettings(settings), 350);
}

function setSetting(key: keyof Settings, value: Settings[keyof Settings]): void {
  (settings as unknown as Record<string, unknown>)[key] = value;
  if (key === 'volume') live.setVolume(Number(value));
  if (key === 'photo') renderer.sprites.loadPhoto(value as string | null);
  if (STRUCTURAL.has(key)) rebuild();
  scheduleSave();
}

function switchMode(id: ModeId): void {
  if (settings.mode === id) return;
  const def = MODES[id];
  settings = clampSettings({ ...settings, ...def.defaults, mode: id });
  panel.update(settings);
  rebuild();
  scheduleSave();
  modeLabel.textContent = `${def.icon} ${def.name}`;
  closeSheet();
}

function randomize(): void {
  settings.seed = 1 + Math.floor(Math.random() * 999999);
  const pals = Object.keys(PALETTES) as (keyof typeof PALETTES)[];
  settings.palette = pals[Math.floor(Math.random() * pals.length)];
  const effects: Settings['effect'][] = ['confetti', 'sparks', 'shockwave', 'bubbles'];
  settings.effect = effects[Math.floor(Math.random() * effects.length)];
  panel.update(settings);
  rebuild();
  scheduleSave();
  toast(`Yeni sahne · tohum ${settings.seed}`);
}

// ------------------------------------------------------------------ panel
const panel = new Panel(
  panelRoot, settings,
  (key, value) => setSetting(key, value),
  switchMode,
  () => { /* seed dice already applied via onChange */ },
);

// ------------------------------------------------------------------ sizing
function fit(): void {
  const rect = stage.getBoundingClientRect();
  const pad = window.innerWidth < 960 ? 10 : 22;
  const availW = Math.max(120, rect.width - pad * 2);
  const availH = Math.max(160, rect.height - pad * 2);
  let w = availW;
  let h = (w * 16) / 9;
  if (h > availH) { h = availH; w = (h * 9) / 16; }
  wrap.style.width = `${Math.floor(w)}px`;
  wrap.style.height = `${Math.floor(h)}px`;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(2, Math.min(1080, Math.floor(w * dpr)));
  canvas.width = cw;
  canvas.height = Math.round((cw * 16) / 9);
}
new ResizeObserver(fit).observe(stage);
window.addEventListener('orientationchange', () => setTimeout(fit, 120));

// ------------------------------------------------------------------ loop
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing && !exporting && !document.hidden) {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 3) {
      sim.step(STEP);
      acc -= STEP;
      n++;
    }
    if (n === 3) acc = 0;
    if (sim.finished) {
      if (!restartAt) restartAt = now + 1500;
      if (now >= restartAt) rebuild();
    }
  }
  renderer.render(ctx, sim, canvas.width);
}

// ------------------------------------------------------------------ toasts
function toast(msg: string, kind: 'info' | 'error' = 'info', ms = 2600): void {
  const box = $('toasts');
  const t = el('div', `toast ${kind}`, msg);
  box.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  window.setTimeout(() => {
    t.classList.remove('show');
    window.setTimeout(() => t.remove(), 300);
  }, ms);
}

// ------------------------------------------------------------------ sheet (mobile)
function openSheet(): void {
  document.body.classList.add('sheet-open');
  btnSettings.setAttribute('aria-expanded', 'true');
}
function closeSheet(): void {
  document.body.classList.remove('sheet-open');
  btnSettings.setAttribute('aria-expanded', 'false');
}
btnSettings.addEventListener('click', () => {
  document.body.classList.contains('sheet-open') ? closeSheet() : openSheet();
});
backdrop.addEventListener('click', closeSheet);

// drag-to-close on the sheet handle
(() => {
  const handle = $('sheetHandle');
  const sheet = $('panel');
  let startY = 0, dy = 0, dragging = false;
  handle.addEventListener('pointerdown', (e) => {
    dragging = true; startY = e.clientY; dy = 0;
    handle.setPointerCapture(e.pointerId);
    sheet.style.transition = 'none';
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dy = Math.max(0, e.clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    sheet.style.transition = '';
    sheet.style.transform = '';
    if (dy > 80) closeSheet();
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
})();

// ------------------------------------------------------------------ top bar
function updatePlayIcon(): void {
  btnPlay.innerHTML = playing ? ICONS.pause : ICONS.play;
  btnPlay.setAttribute('aria-label', playing ? 'Duraklat' : 'Oynat');
  btnPlay.title = playing ? 'Duraklat (Space)' : 'Oynat (Space)';
}
function updateMuteIcon(): void {
  const off = settings.soundMode === 'off';
  btnMute.innerHTML = off ? ICONS.muted : ICONS.sound;
  btnMute.setAttribute('aria-label', off ? 'Sesi aç' : 'Sesi kapat');
  btnMute.classList.toggle('muted', off);
}
btnPlay.addEventListener('click', () => {
  playing = !playing;
  if (playing) live.unlock();
  updatePlayIcon();
});
btnReset.addEventListener('click', () => { rebuild(); });
btnDice.addEventListener('click', randomize);
btnMute.addEventListener('click', () => {
  if (settings.soundMode !== 'off') {
    lastSoundMode = settings.soundMode;
    setSetting('soundMode', 'off');
  } else {
    setSetting('soundMode', lastSoundMode === 'off' ? 'fx' : lastSoundMode);
  }
  panel.update(settings);
  updateMuteIcon();
});
btnReset.innerHTML = ICONS.reset;
btnDice.innerHTML = ICONS.dice;
btnSettings.innerHTML = ICONS.sliders;
$('exportIcon').innerHTML = ICONS.film;

// audio unlock on first gesture
const unlockOnce = () => {
  live.unlock();
  live.setVolume(settings.volume);
  window.removeEventListener('pointerdown', unlockOnce);
  window.removeEventListener('keydown', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce);
window.addEventListener('keydown', unlockOnce);

// keyboard
window.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.code === 'Space') { e.preventDefault(); btnPlay.click(); }
  else if (e.code === 'KeyR') { rebuild(); }
  else if (e.code === 'KeyE') { openExport(); }
  else if (e.code === 'Escape') { closeSheet(); closeExport(); }
});

// ------------------------------------------------------------------ export modal
const modal = $('exportModal');
const exSetup = $('exSetup');
const exProgress = $('exProgress');
const exResult = $('exResult');
const exBar = $('exBar');
const exLabel = $('exLabel');
const exPercent = $('exPercent');
const exStart = $<HTMLButtonElement>('exStart');
const exCancel = $<HTMLButtonElement>('exCancel');
const exClose = $<HTMLButtonElement>('exClose');
const exVideo = $<HTMLVideoElement>('exVideo');
const exDownload = $<HTMLAnchorElement>('exDownload');
const exShare = $<HTMLButtonElement>('exShare');
const exAgain = $<HTMLButtonElement>('exAgain');
const exSize = $('exSize');

function openExport(): void {
  if (exporting) return;
  const def = MODES[settings.mode];
  $('exSummary').innerHTML = '';
  const rows: [string, string][] = [
    ['Sahne', `${def.icon} ${def.name}`],
    ['Çözünürlük', `${settings.resolution}×${Math.round(settings.resolution * 16 / 9)} · 9:16`],
    ['Kare hızı', `${settings.fps} fps`],
    ['Süre', `~${settings.duration} sn`],
    ['Ses', settings.soundMode === 'off' ? 'Kapalı' : settings.soundMode === 'melody' ? 'Melodi' : 'Efekt'],
    ['Tohum', String(settings.seed)],
  ];
  for (const [k, v] of rows) {
    const r = el('div', 'ex-row');
    r.appendChild(el('span', 'ex-k', k));
    r.appendChild(el('span', 'ex-v', v));
    $('exSummary').appendChild(r);
  }
  exSetup.hidden = false;
  exProgress.hidden = true;
  exResult.hidden = true;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}
function closeExport(): void {
  if (exporting) { cancelled = true; return; }
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
  exVideo.removeAttribute('src');
  exVideo.load();
}
btnExport.addEventListener('click', openExport);
exClose.addEventListener('click', closeExport);
modal.addEventListener('click', (e) => { if (e.target === modal) closeExport(); });
exCancel.addEventListener('click', () => { cancelled = true; exLabel.textContent = 'İptal ediliyor…'; });
exAgain.addEventListener('click', () => {
  if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
  openExport();
});

exStart.addEventListener('click', async () => {
  if (exporting) return;
  exporting = true;
  cancelled = false;
  currentResult = null;
  exSetup.hidden = true;
  exProgress.hidden = false;
  exResult.hidden = true;
  exBar.style.width = '0%';
  exPercent.textContent = '0%';
  exLabel.textContent = 'Hazırlanıyor…';
  live.unlock();
  try {
    const snapshot = structuredClone(settings);
    const result = await exportVideo(
      snapshot,
      (p) => {
        const pct = Math.round(p.progress * 100);
        exBar.style.width = `${pct}%`;
        exPercent.textContent = `${pct}%`;
        exLabel.textContent = p.label;
      },
      () => cancelled,
    );
    currentResult = result;
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(result.blob);
    exVideo.src = currentUrl;
    exVideo.muted = false;
    const fname = `3asmr-${settings.mode}-${settings.seed}.${result.ext}`;
    exDownload.href = currentUrl;
    exDownload.download = fname;
    exSize.textContent = `${(result.blob.size / (1024 * 1024)).toFixed(1)} MB · ${result.ext.toUpperCase()}`;
    const canShare = typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [new File([result.blob], fname, { type: result.mime })] });
    exShare.hidden = !canShare;
    exProgress.hidden = true;
    exResult.hidden = false;
    exVideo.play().catch(() => undefined);
    toast('Video hazır! 🎬');
  } catch (e) {
    if (e instanceof ExportCancelled) {
      toast('Dışa aktarma iptal edildi.');
    } else {
      console.error(e);
      toast('Video oluşturulamadı. Lütfen tekrar deneyin.', 'error', 3500);
    }
    exProgress.hidden = true;
    exSetup.hidden = false;
  } finally {
    exporting = false;
  }
});

exShare.addEventListener('click', async () => {
  if (!currentResult) return;
  try {
    const fname = `3asmr-${settings.mode}-${settings.seed}.${currentResult.ext}`;
    const file = new File([currentResult.blob], fname, { type: currentResult.mime });
    await navigator.share({ files: [file], title: '3ASMR Studio' });
  } catch (e) {
    if ((e as DOMException)?.name !== 'AbortError') toast('Paylaşım açılamadı; İndir’i kullanın.', 'error');
  }
});

// ------------------------------------------------------------------ boot
renderer.sprites.loadPhoto(settings.photo);
rebuild();
modeLabel.textContent = `${MODES[settings.mode].icon} ${MODES[settings.mode].name}`;
updatePlayIcon();
updateMuteIcon();
live.setVolume(settings.volume);
fit();
requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });

// Test/debug hook (only when ?debug=1 is present).
if (new URLSearchParams(location.search).has('debug')) {
  (window as unknown as Record<string, unknown>).__3asmr = {
    get sim() { return sim; },
    get settings() { return settings; },
    rebuild,
  };
}

try {
  if (!localStorage.getItem('3asmr:welcomed')) {
    localStorage.setItem('3asmr:welcomed', '1');
    setTimeout(() => toast('Hazır! Sahne seç, ayarla, “Video” ile dışa aktar. 🎬', 'info', 3800), 700);
  }
} catch { /* private mode */ }
