# 3ASMR Studio

Kodla üretilen "satisfying" fizik simülasyonu içerikleri: ezme, kırılma, parçalama,
çoğalma, yarış — TikTok / Reels / Shorts için **9:16 dikey videolar**, tek uygulamada.

Referans format: [NexusBoxLab](https://nexusboxlab.com/) ve benzeri simülasyon video araçları.
Tam araştırma ve link envanteri: **[docs/ARASTIRMA.md](docs/ARASTIRMA.md)**.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc + vite production build → dist/
npm test           # 11 mod: determinizm / sonluluk / olay üretimi (headless)
npm run test:browser  # gerçek Chromium: render, mobil sheet, MP4 export, konsol
```

## 11 Simülasyon Modu

| Kategori | Modlar |
|---|---|
| Makineler | Çift Pres, Dev Pres, Dört Yön, Kanca Çarkı, Öğütücü |
| Klasik | Halka Kaçışı, Çoğalan Top |
| Yarış & Boya | Bilye Yarışı, Boya Savaşı, Plinko |
| Kırılma | Cam Kırma (slow-motion + parçalanma) |

## Özellikler

- **Deterministik fizik** — aynı tohum (seed) = aynı video; Matter.js 0.20, 4 alt-adım, sabit 1/60 s.
- **Tarayıcıda MP4/WebM export** — WebCodecs + Mediabunny (H.264/AAC); destek yoksa MediaRecorder'a düşer. 540p/720p/1080p, 30/60 fps, kare kare işlenir (gerçek zamanlı kayıt değil).
- **Prosedürel ASMR sesi** — Web Audio ile pop/cork/glass/crack/thud + çarpışma→pentatonik nota; export'ta OfflineAudioContext ile aynı olay akışından render edilir.
- **Minimalist ayar paneli** — tek-açık akordeon bölümler (Sahne, Toplar, Arena, Makine, Fizik, Efektler, Ses, Video); moda göre gizlenen ilgisiz ayarlar.
- **Mobil öncelikli** — ≤959 px'de ayarlar alt-sayfa (bottom sheet): sürükle-kapat, karartma, safe-area; dokunmatik hedefler ≥36 px.
- **Top stilleri** — glossy/neon/cam/mat/piksel + kendi fotoğrafın (256 px'e küçültülür, cihazda kalır).
- **Canlı önizleme** — trail, partikül, ekran sarsıntısı, flash, slow-motion; bittiğinde otomatik yeniden başlar.
- Kısayollar: `Space` oynat/duraklat, `R` yeniden, `E` export, `Esc` kapat.

## Mimari

```
src/
  core/      types, rng (mulberry32), settings, geometry, sim (motor), modes (11 mod), draw
  render/    renderer.ts — sprite cache'li Canvas2D, 1080×1920 sanal tuval
  audio/     synth.ts (canlı+offline ortak sentez), live.ts (gesture-safe)
  export/    exporter.ts — Mediabunny/WebCodecs → MP4, MediaRecorder fallback
  ui/        panel.ts (akordeon), controls.ts (slider/segment/swatch/foto/tohum)
  main.ts    sabit-adım döngü, sheet, export modal, kısayollar
scripts/     test-entry.ts (headless mod testi), test-browser.mjs (Chromium E2E)
```

Simülasyon çekirdeği DOM'a bağımlı değildir; aynı kod hem canlı önizlemede hem
export'ta hem de Node testlerinde çalışır.

## İçerik kuralları (araştırmadan)

9:16 1080×1920 · 20–40 s · ses deneyimin yarısı · 2 saniyede okunabilen sahne ·
tek patlamaya doğru tırmanış · yalnızca kendi simülasyonun + kendi/lisanslı sesin.
Ayrıntılar ve 32 formatlık matris: [docs/ARASTIRMA.md](docs/ARASTIRMA.md).
