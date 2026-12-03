// Minimalist control factories for the settings accordion.

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, cls?: string, text?: string,
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function ctrlShell(label: string): { root: HTMLElement; head: HTMLElement } {
  const root = el('div', 'ctrl');
  const head = el('div', 'ctrl-head');
  head.appendChild(el('span', 'ctrl-label', label));
  root.appendChild(head);
  return { root, head };
}

export function rangeControl(
  label: string, value: number, min: number, max: number, step: number,
  onChange: (v: number) => void, fmt?: (v: number) => string,
): HTMLElement {
  const { root, head } = ctrlShell(label);
  const out = el('output', 'ctrl-value', fmt ? fmt(value) : String(value));
  head.appendChild(out);
  const input = el('input', 'range');
  input.type = 'range';
  input.min = String(min); input.max = String(max); input.step = String(step);
  input.value = String(value);
  input.setAttribute('aria-label', label);
  const paint = () => {
    const p = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty('--p', `${p}%`);
  };
  paint();
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = fmt ? fmt(v) : String(v);
    paint();
    onChange(v);
  });
  root.appendChild(input);
  return root;
}

export function segmentControl<T extends string | number>(
  label: string, options: { v: T; label: string }[], value: T,
  onChange: (v: T) => void,
): HTMLElement {
  const { root } = ctrlShell(label);
  const seg = el('div', 'seg');
  seg.setAttribute('role', 'radiogroup');
  seg.setAttribute('aria-label', label);
  for (const o of options) {
    const b = el('button', 'seg-btn' + (o.v === value ? ' active' : ''), o.label);
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(o.v === value));
    b.addEventListener('click', () => {
      seg.querySelectorAll('.seg-btn').forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-checked', 'false');
      });
      b.classList.add('active');
      b.setAttribute('aria-checked', 'true');
      onChange(o.v);
    });
    seg.appendChild(b);
  }
  root.appendChild(seg);
  return root;
}

export function swatchControl(
  label: string, options: { v: string; color: string; title: string }[], value: string,
  onChange: (v: string) => void, multiColor?: string[],
): HTMLElement {
  const { root } = ctrlShell(label);
  const row = el('div', 'swatches');
  for (const o of options) {
    const b = el('button', 'swatch' + (o.v === value ? ' active' : ''));
    b.type = 'button';
    b.title = o.title;
    b.setAttribute('aria-label', o.title);
    b.setAttribute('aria-pressed', String(o.v === value));
    if (multiColor && o.v === 'multi') {
      b.style.background = `conic-gradient(${multiColor.join(',')})`;
    } else {
      b.style.background = o.color;
    }
    b.addEventListener('click', () => {
      row.querySelectorAll('.swatch').forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });
      b.classList.add('active');
      b.setAttribute('aria-pressed', 'true');
      onChange(o.v);
    });
    row.appendChild(b);
  }
  root.appendChild(row);
  return root;
}

export function toggleControl(label: string, value: boolean, onChange: (v: boolean) => void): HTMLElement {
  const root = el('label', 'ctrl ctrl-toggle');
  root.appendChild(el('span', 'ctrl-label', label));
  const input = el('input');
  input.type = 'checkbox';
  input.checked = value;
  input.className = 'switch-input';
  const track = el('span', 'switch');
  track.appendChild(el('span', 'switch-knob'));
  input.addEventListener('change', () => onChange(input.checked));
  root.appendChild(input);
  root.appendChild(track);
  return root;
}

export function textControl(
  label: string, value: string, placeholder: string, maxLength: number,
  onChange: (v: string) => void,
): HTMLElement {
  const { root } = ctrlShell(label);
  const input = el('input', 'text-input');
  input.type = 'text';
  input.value = value;
  input.placeholder = placeholder;
  input.maxLength = maxLength;
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => onChange(input.value));
  root.appendChild(input);
  return root;
}

export function photoControl(
  label: string, value: string | null, onChange: (v: string | null) => void,
): HTMLElement {
  const { root } = ctrlShell(label);
  const row = el('div', 'photo-row');
  const file = el('input');
  file.type = 'file';
  file.accept = 'image/*';
  file.className = 'photo-file';
  file.id = 'photo-input';
  const btn = el('label', 'photo-btn', value ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle');
  btn.htmlFor = 'photo-input';
  const hint = el('span', 'photo-hint', 'Toplara kendi fotoğrafın veya logon');
  row.appendChild(file);
  row.appendChild(btn);
  if (value) {
    const thumb = el('img', 'photo-thumb');
    thumb.src = value;
    thumb.alt = 'Yüklü fotoğraf';
    const del = el('button', 'photo-del', '✕');
    del.type = 'button';
    del.title = 'Kaldır';
    del.addEventListener('click', () => onChange(null));
    row.appendChild(thumb);
    row.appendChild(del);
  }
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    if (!f) return;
    if (f.size > 6_000_000) {
      file.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result ?? '');
      // Downscale to keep storage/memory light.
      const img = new Image();
      img.onload = () => {
        const max = 256;
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
        cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
        cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
        onChange(cv.toDataURL('image/png'));
      };
      img.onerror = () => onChange(url.startsWith('data:image/') ? url : null);
      img.src = url;
    };
    reader.readAsDataURL(f);
  });
  root.appendChild(row);
  root.appendChild(hint);
  return root;
}

export function seedControl(
  value: number, onChange: (v: number) => void, onRandom: () => void,
): HTMLElement {
  const { root } = ctrlShell('Tohum (seed)');
  const row = el('div', 'seed-row');
  const input = el('input', 'text-input seed-input');
  input.type = 'number';
  input.min = '1'; input.max = '999999';
  input.value = String(value);
  input.setAttribute('aria-label', 'Tohum');
  input.addEventListener('change', () => {
    const v = Math.max(1, Math.min(999999, Math.floor(Number(input.value) || 1)));
    input.value = String(v);
    onChange(v);
  });
  const btn = el('button', 'seed-dice', '🎲');
  btn.type = 'button';
  btn.title = 'Rastgele tohum';
  btn.addEventListener('click', () => {
    const v = 1 + Math.floor(Math.random() * 999999);
    input.value = String(v);
    onChange(v);
    onRandom();
  });
  row.appendChild(input);
  row.appendChild(btn);
  root.appendChild(row);
  root.appendChild(el('span', 'photo-hint', 'Aynı tohum = aynı video. Export her zaman birebir üretir.'));
  return root;
}
