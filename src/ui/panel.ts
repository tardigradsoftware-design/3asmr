import type { Settings, ModeId } from '../core/types';
import { MODE_LIST, MODES } from '../core/modes';
import { PALETTES, PALETTE_LABELS, MACHINE_STYLES, ACCENTS } from '../core/settings';
import {
  el, rangeControl, segmentControl, swatchControl, toggleControl, textControl, photoControl, seedControl,
} from './controls';

export type ChangeFn = (key: keyof Settings, value: Settings[keyof Settings]) => void;

const CATEGORY_LABELS: Record<string, string> = {
  makine: 'Makineler', klasik: 'Klasik', yaris: 'Yarış & Boya', kirilma: 'Kırılma',
};

export class Panel {
  private root: HTMLElement;
  private openSection = 'sahne';
  private settings: Settings;
  private onChange: ChangeFn;
  private onMode: (id: ModeId) => void;
  private onDice: () => void;

  constructor(root: HTMLElement, settings: Settings, onChange: ChangeFn, onMode: (id: ModeId) => void, onDice: () => void) {
    this.root = root;
    this.settings = settings;
    this.onChange = onChange;
    this.onMode = onMode;
    this.onDice = onDice;
    this.build();
  }

  update(settings: Settings): void {
    this.settings = settings;
    this.build();
  }

  private build(): void {
    this.root.innerHTML = '';
    const s = this.settings;
    const def = MODES[s.mode];
    const hidden = new Set(def.hide);
    const show = (k: string) => !hidden.has(k);

    // ---- Sahne (mode picker)
    this.section('sahne', 'Sahne', this.modeGrid());

    // ---- Toplar
    const balls: HTMLElement[] = [];
    balls.push(rangeControl('Boyut', s.ballRadius, 9, 28, 1, (v) => this.onChange('ballRadius', v), (v) => `${v}px`));
    if (show('ballSpeed')) balls.push(rangeControl('Hız', s.ballSpeed, 250, 1150, 10, (v) => this.onChange('ballSpeed', v)));
    if (show('children')) balls.push(segmentControl('Ezilince doğan', [1, 2, 3, 4].map((n) => ({ v: n, label: `×${n}` })), s.children, (v) => this.onChange('children', v)));
    if (show('maxBalls')) balls.push(rangeControl('Top limiti (final)', s.maxBalls, 60, 800, 20, (v) => this.onChange('maxBalls', v)));
    balls.push(segmentControl('Stil', [
      { v: 'glossy', label: 'Parlak' }, { v: 'neon', label: 'Neon' }, { v: 'glass', label: 'Cam' },
      { v: 'matte', label: 'Mat' }, { v: 'pixel', label: 'Piksel' },
    ], s.ballStyle, (v) => this.onChange('ballStyle', v)));
    if (show('palette')) {
      balls.push(swatchControl('Palet', (Object.keys(PALETTES) as (keyof typeof PALETTES)[]).map((k) => ({
        v: k, color: PALETTES[k][0], title: PALETTE_LABELS[k],
      })), s.palette, (v) => this.onChange('palette', v as Settings['palette']), PALETTES.classic));
    }
    balls.push(photoControl('Fotoğraf', s.photo, (v) => this.onChange('photo', v)));
    this.section('toplar', 'Toplar', ...balls);

    // ---- Arena
    const arena: HTMLElement[] = [];
    if (show('arenaShape')) arena.push(segmentControl('Şekil', [
      { v: 'circle', label: '⭕' }, { v: 'square', label: '⬜' }, { v: 'hexagon', label: '⬡' },
      { v: 'star', label: '★' }, { v: 'heart', label: '♥' },
    ], s.arenaShape, (v) => this.onChange('arenaShape', v)));
    arena.push(rangeControl('Boyut', s.arenaScale, 0.7, 1.05, 0.01, (v) => this.onChange('arenaScale', v), (v) => `${Math.round(v * 100)}%`));
    arena.push(segmentControl('Zemin', [
      { v: 'night', label: 'Gece' }, { v: 'carbon', label: 'Karbon' }, { v: 'violet', label: 'Mor' },
    ], s.bg, (v) => this.onChange('bg', v)));
    arena.push(swatchControl('Vurgu rengi', ACCENTS.map((c) => ({ v: c, color: c, title: c })), s.accent, (v) => this.onChange('accent', v)));
    this.section('arena', 'Arena', ...arena);

    // ---- Makine
    if (show('machineSpeed')) {
      const mach: HTMLElement[] = [];
      mach.push(rangeControl('Hız', s.machineSpeed, 0.4, 2.2, 0.05, (v) => this.onChange('machineSpeed', v), (v) => `${v.toFixed(2)}×`));
      if (show('machineStyle')) mach.push(segmentControl('Stil', (Object.keys(MACHINE_STYLES) as (keyof typeof MACHINE_STYLES)[]).map((k) => ({
        v: k, label: MACHINE_STYLES[k].label,
      })), s.machineStyle, (v) => this.onChange('machineStyle', v)));
      this.section('makine', 'Makine', ...mach);
    }

    // ---- Fizik
    const phys: HTMLElement[] = [];
    phys.push(rangeControl('Esneklik', s.restitution, 0.55, 1, 0.01, (v) => this.onChange('restitution', v), (v) => `${Math.round(v * 100)}%`));
    if (show('gravity')) phys.push(rangeControl('Yerçekimi', s.gravity, 0, 1.5, 0.05, (v) => this.onChange('gravity', v), (v) => v.toFixed(2)));
    this.section('fizik', 'Fizik', ...phys);

    // ---- Efektler
    this.section('efektler', 'Efektler',
      segmentControl('Ezilme efekti', [
        { v: 'confetti', label: 'Konfeti' }, { v: 'sparks', label: 'Kıvılcım' }, { v: 'shockwave', label: 'Şok' },
        { v: 'bubbles', label: 'Baloncuk' }, { v: 'none', label: 'Yok' },
      ], s.effect, (v) => this.onChange('effect', v)),
      toggleControl('İz efekti', s.trails, (v) => this.onChange('trails', v)),
      toggleControl('Işıma (glow)', s.glow, (v) => this.onChange('glow', v)),
      toggleControl('Ekran sarsıntısı', s.shake, (v) => this.onChange('shake', v)),
    );

    // ---- Ses
    this.section('ses', 'Ses',
      segmentControl('Mod', [
        { v: 'fx', label: 'Efekt' }, { v: 'melody', label: 'Melodi' }, { v: 'off', label: 'Kapalı' },
      ], s.soundMode, (v) => this.onChange('soundMode', v)),
      segmentControl('Ezilme sesi', [
        { v: 'pop', label: 'Pop' }, { v: 'cork', label: 'Mantar' }, { v: 'glass', label: 'Cam' },
        { v: 'crack', label: 'Çatlak' }, { v: 'thud', label: 'Küt' },
      ], s.sound, (v) => this.onChange('sound', v)),
      toggleControl('Makine sesi', s.machineSound, (v) => this.onChange('machineSound', v)),
      rangeControl('Seviye', s.volume, 0, 1, 0.05, (v) => this.onChange('volume', v), (v) => `${Math.round(v * 100)}%`),
    );

    // ---- Video
    this.section('video', 'Video',
      rangeControl('Süre', s.duration, 8, 60, 1, (v) => this.onChange('duration', v), (v) => `${v}s`),
      segmentControl('Kare hızı', [{ v: 30, label: '30 fps' }, { v: 60, label: '60 fps' }], s.fps, (v) => this.onChange('fps', v as 30 | 60)),
      segmentControl('Çözünürlük', [{ v: 540, label: '540p' }, { v: 720, label: '720p' }, { v: 1080, label: '1080p' }], s.resolution, (v) => this.onChange('resolution', v as 540 | 720 | 1080)),
      textControl('Başlık', s.title, 'Boş bırakılabilir…', 42, (v) => this.onChange('title', v)),
      toggleControl('Sayaç', s.counter, (v) => this.onChange('counter', v)),
      toggleControl('Filigran', s.watermark, (v) => this.onChange('watermark', v)),
      seedControl(s.seed, (v) => this.onChange('seed', v), this.onDice),
    );
  }

  private modeGrid(): HTMLElement {
    const wrap = el('div', 'mode-grid-wrap');
    const cats = ['makine', 'klasik', 'yaris', 'kirilma'] as const;
    for (const cat of cats) {
      const modes = MODE_LIST.filter((m) => m.category === cat);
      if (!modes.length) continue;
      wrap.appendChild(el('div', 'mode-cat', CATEGORY_LABELS[cat]));
      const grid = el('div', 'mode-grid');
      for (const m of modes) {
        const b = el('button', 'mode-card' + (m.id === this.settings.mode ? ' active' : ''));
        b.type = 'button';
        b.title = m.desc;
        b.setAttribute('aria-pressed', String(m.id === this.settings.mode));
        b.appendChild(el('span', 'mode-icon', m.icon));
        b.appendChild(el('span', 'mode-name', m.name));
        b.addEventListener('click', () => this.onMode(m.id));
        grid.appendChild(b);
      }
      wrap.appendChild(grid);
    }
    return wrap;
  }

  private section(id: string, title: string, ...controls: HTMLElement[]): void {
    if (controls.length === 0) return;
    const sec = el('section', 'acc' + (this.openSection === id ? ' open' : ''));
    const head = el('button', 'acc-head');
    head.type = 'button';
    head.setAttribute('aria-expanded', String(this.openSection === id));
    head.appendChild(el('span', 'acc-title', title));
    const chev = el('span', 'acc-chev');
    chev.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    head.appendChild(chev);
    const bodyWrap = el('div', 'acc-body-wrap');
    const body = el('div', 'acc-body');
    for (const c of controls) body.appendChild(c);
    bodyWrap.appendChild(body);
    head.addEventListener('click', () => {
      const isOpen = sec.classList.contains('open');
      this.root.querySelectorAll('.acc.open').forEach((s) => {
        s.classList.remove('open');
        s.querySelector('.acc-head')?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        sec.classList.add('open');
        head.setAttribute('aria-expanded', 'true');
        this.openSection = id;
      } else {
        this.openSection = '';
      }
    });
    sec.appendChild(head);
    sec.appendChild(bodyWrap);
    this.root.appendChild(sec);
  }
}
