# RainbowASMR001 — Sinematik Kesim Stüdyosu (Web Sürümü)

Tek dosyalık WebGL stüdyosu **`RainbowASMR001-Studio.html`** — tarayıcıda çalışır, kurulum gerekmez.
Gerçek CC0 fotogrametri gıda taramaları + binaural ASMR ses motoru içindedir.

## 🌐 Yayın (Cloudflare Pages)

Site statik HTML + `scans/` klasörüdür (57 MB'ın 54 MB'ı gerçek 3D tarama modelleri).

```bash
cd template
npm ci
npm run build:pages       # → template/dist-pages/  (index.html, assets/, scans/, _headers)
npx wrangler@3 pages deploy dist-pages --project-name rainbow-asmr-studio
```

veya tek komut: `npm run deploy:cf`

Cloudflare Dashboard'dan Git ile yayınlamak istersen:

| Ayar | Değer |
| --- | --- |
| Framework preset | None |
| Build command | `cd template && npm ci && npm run build:pages` |
| Build output directory | `template/dist-pages` |
| Node version | 20 veya üzeri |

> Not: Sayfa canlıda çalışır ama video **dışa aktarma** (MediaRecorder / dosya indirme) tarayıcı
> izinleri ve donanıma bağlıdır; önizleme, tüm seçim alanları ve 4K thumbnail her yerde çalışır.

## 🖥️ Yerel önizlemeler

```bash
cd template
npm run studio        # Remotion Studio → http://localhost:3000
npm run build:html    # RainbowASMR001-Studio.html üretir
npx serve public -l 4000   # veya herhangi bir statik sunucu → http://localhost:4000
```

## 📁 Yapı

- `template/src/` — Remotion kompozisyonları, sahne, ses motoru (`engine/`), 3D tarama yükleyici
- `template/public/scans/` — 21 gıda + kesme tahtası + mermer + stüdyo HDRI (hepsi CC0)
- `template/scripts/build-standalone.mjs` — tek dosyalık HTML'i üretir
- `template/scripts/build-pages.mjs` — statik yayın klasörünü hazırlar
