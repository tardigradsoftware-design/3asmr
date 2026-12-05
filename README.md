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

## 🗓️ Planlı Sosyal Medya Paylaşımı (YouTube + Instagram)

Stüdyoda **📦 Meta** sekmesi → *Planlı Paylaşım* kartı:

| Alan | Anlamı |
| --- | --- |
| Başlangıç / Saat | İlk paylaşımın günü ve saati (yerel saat) |
| Kaç günde bir | 1 = her gün, 2 = gün aşırı |
| Video adedi | Kaç video planlanacak (gıda + set no otomatik döner) |
| Platform | YouTube + Instagram / sadece biri |
| Public video adresi | Instagram'ın indirebilmesi için https URL tabanı |

Üretilen iki dosya:
- **📅 .ics** → Google Takvim'de *Ayarlar → Takvim ekle → İçe aktar* (telefonunda hatırlatıcı olur)
- **🧾 .json** → `npm run publish` worker'ı için makine planı

```bash
cd template
npm run publish -- --plan out/publish-plan.json --dry-run   # simülasyon
npm run publish -- --plan out/publish-plan.json             # gerçek yükleme
```

`.github/workflows/publish.yml` her 10 dakikada bir çalışır (dry-run varsayılan).

**Gerekli secret'lar:** `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`,
`IG_USER_ID`, `IG_ACCESS_TOKEN`, `PUBLIC_VIDEO_BASE`.

**Platform gerçekleri**
- YouTube: `videos.insert` + `privacyStatus: private` + `status.publishAt` → native zamanlama.
  Varsayılan kota 100 yükleme/gün (ayrı "Video Uploads" kovası), public yayın için proje doğrulaması önerilir.
- Instagram: Graph API'de **publish_at yok**. Container 24 saatte doluyor → worker container'ı
  paylaşımdan ~15 dk önce açar, `FINISHED` olunca `media_publish` çağırır.
  Professional (Business/Creator) hesap + Facebook Sayfası + `instagram_business_content_publish` izni şart.
  24 saatlik kayan pencerede ~50 gönderi sınırı var.

## 🧠 Hafıza / devir (yeni sohbet veya başka AI)

Bu depo **kendi hafızasını taşır**. Yeni bir sohbette / başka bir asistanla tek cümle yeter:

> *"AGENTS.md ve docs/DURUM.md oku, devam et."*

| Dosya | İçerik |
| --- | --- |
| `AGENTS.md` | Zorunlu çalışma kuralları (sesli cevap, plansız iş yok, takılınca söyle) |
| `docs/DURUM.md` | Canlı durum: biten işler, tuzaklar, sıradaki adım |
| `docs/KARARLAR.md` | Kararlar + gerekçeleri (reddedilen yollar) |

Notion aynası (depo erişilemezse): https://app.notion.com/p/RainbowASMR001-Proje-Durumu-42db6cc8b0d781a1bcadf2f7217fbc45

## 📲 Kurulabilir uygulama (PWA) ve Android APK

### PWA — hiçbir mağaza gerekmez
Site artık **kurulabilir**: `template/public/manifest.webmanifest` + `template/public/sw.js` + `template/public/icons/`.

| Ne | Nerede |
| --- | --- |
| Manifest | https://tardigradsoftware-design.github.io/3asmr/manifest.webmanifest |
| Service worker | https://tardigradsoftware-design.github.io/3asmr/sw.js |
| İkonlar | `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/apple-touch-icon.png` |

- Android/Chrome: sayfa altında "📲 Stüdyoyu ana ekrana ekle" ipucu çıkar → **Ekle**.
- iPhone/Safari: Paylaş → **Ana Ekrana Ekle**.
- Kurulunca tam ekran açılır; kabuk çevrimdışı çalışır, `scans/` bir kez indirildikten sonra önbellekten gelir.
- Strateji: HTML/JS network-first, `scans/*` cache-first (immutable), ikonlar cache-first + arka plan tazeleme.

Önbelleği temizlemek için `sw.js` içindeki `VERSION` değerini artır (örn. `asmr-v2`).

### Android APK (F-Droid yerine kendi imzalı)
`template/scripts/make-apk.sh` — Java WebView kabuğu, WebGL tam ekran, `dist-pages/` varlıkları `assets/` içine gömülür.

```bash
cd template
./scripts/make-apk.sh            # tam (varlıklar gömülü, ~55 MB, çevrimdışı çalışır)
REMOTE=1 ./scripts/make-apk.sh   # küçük kabuk (~1 MB, varlıklar siteden)
```

- **İmza anahtarı:** kalıcı PKCS#12 anahtarı repoda `template/android/asmr-release.p12`
  (yedek: `template/android/signing.json`). Yeni anahtar üretmek için `./scripts/make-keystore.sh`.
  GitHub secret `ANDROID_KEYSTORE_BASE64` varsa o tercih edilir. Aynı anahtar olmadan yeni sürüm
  kurulamaz; Android imzası değişen APK'yı **"paket ayrıştırılamadı"** diyerek reddeder.
- Yerelde Android SDK + JDK 17 gerekir.
- CI, **kararlı araç setini** sabitler: `build-tools;34.0.0` + `platforms;android-34`, `targetSdk 34`.
  (Preview `build-tools 37` / `platform 37.2-beta` bozuk APK üretiyordu → telefondaki "ayrıştırılamadı" hatası.)
- Her derlemeden sonra `aapt2 dump badging` + dex/assets/imza kontrolü yapılır; APK "badging" çıktısı
  `release/badging-<sürüm>.txt` olarak saklanır.
- **SDK olmadan da üretilir:** GitHub Actions → **Build signed APK** (`android-apk.yml`).
  Sürüm yükseltmelerinde aynı imza şart → `ANDROID_KEYSTORE_BASE64` secret'ı ekle
  (`base64 -w0 ~/.asmr-release.jks`).
- Neden F-Droid değil: ana depo Gradle + %100 FOSS + ≥3 ay geçmiş + haftalarca inceleme ister ve
  "siteyi saran boş kabuk" kabul etmez. Kendi imzalı APK + GitHub Releases aynı işi görür.
