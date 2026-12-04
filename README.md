# RainbowASMR001 — Sinematik Kesim Stüdyosu (Web Sürümü)

Tek dosyalık WebGL stüdyosu **`RainbowASMR001-Studio.html`** — tarayıcıda çalışır, kurulum gerekmez.
Gerçek CC0 fotogrametri gıda taramaları + binaural ASMR ses motoru içindedir.

## 🌐 Yayın (GitHub Pages)

Site statik: `index.html` + `scans/` (57 MB'ın 54 MB'ı gerçek CC0 3D tarama modelleri).

`.github/workflows/deploy-pages.yml` her push'ta siteyi üretir ve yayınlar.
Build **her zaman yeşil**; yayın için Pages'in repo ayarlarından bir kez açılması gerekir:

**Settings → Pages → Build and deployment → Source: `GitHub Actions`**

Bu ayar yapıldıysa adres: `https://tardigradsoftware-design.github.io/3asmr/`
(ayar yapılmadıysa workflow "Pages henüz açık değil" uyarısı verir ve build çıktısını artifact olarak saklar)

Yerelde aynı çıktı:

```bash
cd template
npm ci
npm run build:pages       # → template/dist-pages/  (index.html, assets/, scans/, _headers)
```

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
