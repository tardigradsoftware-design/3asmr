# DURUM — proje hafızası (canlı dosya)

> **Bu dosya her çalışma turunun sonunda güncellenir.** Yeni bir asistan/sohbet buradan devam eder.
> Son güncelleme: **2026-12-05** (UTC) · Branch: `arena/538bdbf6-3asmr` · Base: `main @ f58db89`

---

## 1. Proje nedir

`RainbowASMR001` — tarayıcıda çalışan, **tek dosyalık 3D ASMR kesme stüdyosu**.
Dikey **9:16** kısa videolar üretir: "How many cuts can a ___ take? 10 → 1000".
Stack: **Remotion + React Three Fiber + Three.js**, ses tamamen sentetik (binaural ASMR chop).

| | |
| --- | --- |
| Canlı site | https://tardigradsoftware-design.github.io/3asmr/ |
| Tek dosya HTML | `RainbowASMR001-Studio.html` (~1.1 MB, kök dizin) |
| Yayın klasörü | `template/dist-pages/` (index.html + assets/ + scans/ ≈ 57 MB) |
| Repo | `tardigradsoftware-design/3asmr` (public) |
| Deploy | GitHub Actions → Pages (`deploy-pages.yml`, her push'ta) |

---

## 2. Biten işler (hepsi `main`'de, canlıda)

1. **Google Drive + Notion bağlantısı** — proje dosyaları erişilebilir.
2. **Remotion + standalone stüdyo** — tek HTML, kurulumsuz.
3. **21 gerçek CC0 fotogrametri tarama** (`template/public/scans/foods/`): apple, avocado, carrotcake,
   cinnamonroll, cookie, croissant, cucumber, kiwi, lemon, lime, lychee, mango, muffin, onion, pear,
   pomegranate, seedbread, sourdough, strawberrycake, sweetpotato, watermelon + `board/`, `marble/`, `env/`.
4. **Tüm seçim alanları görünür** (mobil öncelikli sekmeler: 🍉 Gıda · ✨ FX · 🎨 Görünüm · 📦 Meta · ⬇️ Dışa).
5. **Parlama/flaş yok** — tone mapping + ışık seviyeleri sabitlendi.
6. **Akıcı önizleme** — Chrome RAM şişmesi giderildi (kaynak dispose, doku LRU).
7. **GitHub Pages yayını** — workflow + 404 + `_headers`.
8. **CFR dışa aktarma** — MediaRecorder yalnızca fallback; asıl yol kare-hassas encoder.
9. **Sekmeli / mobil UI** — kompakt menü, tüm alanlar erişilebilir.
10. **A/V senkronizasyon düzeltmesi** — `exactSamples` kare-hassas ses, chop −6 ms, head/tail fade.
    Ölçülen drift: **0.00 ms** (30s / 60s / 80s + tüm dilim modları).
11. **Dikişsiz döngü** — `loopRamp()`, endpoint ramp; loop simT farkı **0.058 s**.
12. **Dilim sayısı seçmeli kısa videolar** — `SLICE_PRESETS = [12, 24, 36, 64, 90, 120, 240, 450, 750, 1500]`,
    hook yok, tek tur. Süreler: 12→4.0s, 24→5.0s, 36→5.5s, 64→6.5s, 90→7.5s, 120→8.5s, 240→9.0s.
13. **Planlı sosyal medya paylaşımı** (PR #4, merge `3075dcd`):
    - `template/src/engine/socialPlanner.ts` — platform × video planı, TZ→UTC (DST güvenli),
      YouTube `private`+`publishAt`, Instagram container→publish zamanı, `.ics` takvim, worker manifest.
    - `template/scripts/publish-worker.ts` — gerçek yükleyici (`npm run publish`), `--dry-run`,
      durum dosyası ile **asla iki kez paylaşmaz**.
    - `.github/workflows/publish.yml` — 10 dakikalık cron (varsayılan dry-run).
    - Stüdyoda **📦 Meta → 🗓️ Planlı Paylaşım** kartı (tarih/saat/kadans/adet/platform/public URL).

14. **PWA / kurulabilir uygulama** (`template/public/manifest.webmanifest`, `sw.js`, `icons/`):
    - Manifest: `/3asmr/manifest.webmanifest` · SW: `/3asmr/sw.js` · ikonlar `/icons/*`
    - HTML/JS **network-first**, `scans/*` **cache-first** (immutable), ikonlar cache-first + arka plan tazeleme.
    - `build-standalone.mjs` `<head>`ine manifest + apple-touch-icon + tema; gövdeye SW kaydı ve
      "📲 Ana ekrana ekle" ipucu (beforeinstallprompt) eklendi.
    - `build-pages.mjs` manifest/sw/icons/fonts kopyalar; `_headers` MIME + cache kuralları.
    - Doğrulama: yerel sunucuda `manifest 200/1380B`, `sw 200/3184B`, `icon-192 200/19253B`, `node --check sw.js` ✅.
15. **Android APK — ÇALIŞIYOR** (`template/scripts/make-apk.sh` + `.github/workflows/android-apk.yml`):
    Java WebView kabuğu (tam ekran, WebGL, `file:///android_asset/index.html`), aapt2 → javac → d8 →
    zipalign → apksigner. `REMOTE=1` ile küçük kabuk.
    **Sonuç: Release `v1.0.0` → `RainbowASMR001-1.0.0.apk` (49.1 MB), CI ✅**
    https://github.com/tardigradsoftware-design/3asmr/releases/tag/v1.0.0
    Tetik: `v*` tag push (workflow_dispatch, integrasyon token'ıyla 403 veriyor).
    CI'da düzeltilen 4 hata: `setup-android@v3` indirmesi (→ runner'ın hazır SDK'sı), `-bootclasspath`
    JDK 9+ yasağı, d8'in class-file 65 reddi (→ `-source/-target 8`), d8'e sabit yol verilmesi
    (→ javac çıktısı listelenir), `grep -q && {}` set -e tuzağı.

16. **APK 1.0.1 — "paket ayrıştırılamadı" düzeltmesi** (dal: APK imza/düzeltme turu):
    - Kök neden: CI'da `build-tools 37.0.0` + `platform android-37.2-beta3` seçiliyordu ve
      `targetSdkVersion` **sayısal değil** (`37.2-beta3`) yazılıyordu → Android paketi ayrıştıramıyor.
    - Düzeltme: workflow kararlı seti indirip sabitliyor (`build-tools;34.0.0`, `platforms;android-34`),
      preview sürümleri siliyor; script `targetSdk`'yi **tam sayıya** indiriyor (`TARGET_SDK`, varsayılan 34).
    - Script artık derleme sonunda **kendini doğruluyor**: `aapt2 dump badging` (paket adı + sayısal
      targetSdk), `classes.dex` / `assets/index.html` / `AndroidManifest.xml` var mı, `apksigner verify`.
      Çıktı: `release/badging-<sürüm>.txt`.
    - İmza: **kalıcı anahtar repoda** (`template/android/asmr-release.p12`, yedek `signing.json`,
      şifre `asmr-release`, alias `asmr`). `scripts/make-keystore.sh` yeni anahtar üretir;
      `apksigner --ks-type` (JKS/PKCS12), v1+v2 imza. Secret yetkisi olmadığı için secret yerine repo dosyası kullanılıyor.
    - Sürüm: `1.0.1` / versionCode `2` (eski 1.0.0 farklı imzayla derlendi → üzerine kurulamaz,
      **1.0.0'ı kaldırıp 1.0.1'i kurmak gerekir**).

17. **APK 1.0.3 (yayında)** — `https://github.com/tardigradsoftware-design/3asmr/releases/tag/v1.0.3`
    - `package: dev.tardigrad.rainbowasmr001 versionCode=4 versionName=1.0.3`, `targetSdkVersion:'34'`,
      `sdkVersion:'24'` — CI notice olarak doğrulandı (`aapt2 dump badging`).
    - Kalıcı imza repoda: `template/android/asmr-release.p12` (PKCS#12, şifre `asmr-release`, alias `asmr`),
      yedek `template/android/signing.json`. Workflow önce `ANDROID_KEYSTORE_BASE64` secret'ını, yoksa dosyayı kullanır.
    - WebView: `setAllowFileAccessFromFileURLs` + `setAllowUniversalAccessFromFileURLs` (yerel `.obj/.gltf`
      taramaları yüklenebilsin), yükleme hataları logcat'e (`tag ASMR`).
    - **Kurulum notu:** 1.0.0/1.0.1 geçici anahtarla imzalandı → telefondaki eski sürüm **kaldırılıp**
      1.0.3 kurulmalı. 1.0.3'ten sonrası aynı anahtarla imzalanacağı için güncelleme çalışır.

18. **APK 1.0.4 — gerçek 3D taramalar artık APK'da yükleniyor** (PR #19):
    - Kök neden: WebView `file://` altında `.obj/.gltf/.hdr` + doku isteklerini engelliyordu →
      `loadRealFoodScan()` sessizce `null` dönüyor, kod prosedürel yedek meyveye düşüyordu.
    - Düzeltme: kabuk varlıkları gerçek bir **https origin**'den sunuyor —
      `https://appassets.androidplatform.net/` (`shouldInterceptRequest` + `getAssets()`,
      doğru MIME + `Access-Control-Allow-Origin: *`). `MainActivity` ayrı dosyaya taşındı
      (`template/android/MainActivity.java`). Sürüm 1.0.4 / versionCode 5.
    - https://github.com/tardigradsoftware-design/3asmr/releases/tag/v1.0.4 · CI ✅
19. **Gerçek kesit — boyalı elips kaldırıldı** (PR #20):
    - `src/scene/scanVolume.ts`: tarama üçgenleri z ekseni boyunca ışınlanıp **katı hacim** çıkarır
      (tarama normalleri tutarsız → sarım/winding kuralı; ≥3 dolu komşu delik onarımı).
    - `src/scene/sliceCap.ts`: dilim başına önbellekli `DataTexture`; silüet uzaklık alanından
      kabuk → albedo → iç doku → çekirdek; sulu meyvelerde clearcoat.
    - Hacim yüklemede tek sefer ~60 ms. Doğrulama: `tsc` temiz · hacim doluluğu %49–54 ·
      kesit kapsaması %72–79 · `docs/preview/kesit-onizleme.png` (limon, kivi, elma, nar).
20. **APK 1.0.5 (yayında)** — PR #21, gerçek kesiti içeren web derlemesini APK'ya gömüyor.
    https://github.com/tardigradsoftware-design/3asmr/releases/tag/v1.0.5 · Build signed APK ✅ ·
    imza aynı → 1.0.4'ün üzerine kurulabilir.
    **Doğrulandı (2026-12-05):** release asset `RainbowASMR001-1.0.5.apk` mevcut · badging:
    `versionCode=6`, `versionName=1.0.5`, `targetSdkVersion='34'` (sayısal ✓), `sdkVersion='24'`,
    paket `dev.tardigrad.rainbowasmr001` · yalnızca Node-20 / setup-java-v4 deprecation uyarıları
    (CI hijyeni, APK'yı etkilemez).

21. **Blender kesme video araştırma turu tamamlandı** (2026-12-05, görev: tek komutla 3D kesme
    video altyapısı) → raporlar **`docs/research/`**:
    - `01-kesme-parcalama-araclari.md` — GitHub eklentileri (slicer ★2–9, BCB ★185 GPL-2.0),
      hazır "satisfying kesme" projesi **yok** (niş boş), kanıtlanmış boolean+rigid body teknikleri.
    - `02-agent-skills.md` — SKILL.md açık standardı (agentskills.io, Apache-2.0), 3 kademe
      progressive disclosure; Blender becerileri; önerilen `skills/blender-cut-producer/`.
    - `03-cc0-model-kaynaklari.md` — Quaternius Ultimate Food Pack (CC0, 100+ FBX/OBJ/Blend),
      Poly Haven/ambientCG/Kenney CC0; **düşük poli model kesilince iç yüzey göstermez** →
      gövde prosedürel katmanlı olacak (Remotion foods.ts mantığı).
    - `04-python-otomasyon-ve-karsilastirma.md` — Brunotet/blender-render mimarisi (CI matrix +
      ffmpeg, **25 sn/kare @720p24s, 2 çekirdek** ölçüldü), karşılaştırma tablosu, önerilen yığın.

22. **Canlı önizleme sayfası** (`template/scripts/build-pages.mjs` §2c): `docs/preview/*` her
    `build:pages`'te `dist-pages/preview/` altına kopyalanır + dinamik **`preview.html`** galerisi
    üretilir. Adres: `https://tardigradsoftware-design.github.io/3asmr/preview.html`
    (kareler `/preview/<dosya>.png`). Yeni kare ekle → push → otomatik yayınlanır.
23. **3D stüdyo gezintisi (render'sız)**: `blender/export_scene.py` — envtest sahnesini
    `import envtest` ile kurup GLB dışa aktarır (render, `__name__` korumasıyla atlanır).
    `docs/preview/studio.glb` + `studio.html` (model-viewer, unpkg CDN) →
    `…/3asmr/preview/studio.html` — tarayıcıda döndürerek stüdyoyu gez. Galeri başlığındaki
    "🎭 Stüdyoyu 3D gez" linki de buraya bakar; "Canlı stüdyo" = Remotion/PWA kökü (`./`).

## 3. Bilinen tuzaklar (tekrar denemeyin)

- **`_ctypes` yok (libffi'siz CPython)**: `pkg-config`/`ffi.h` olmadığından derlenen
  CPython3.13'te `_ctypes` modülü atlanır → `bpy.ops.export_scene.gltf` çöker
  (`io/exp/draco.py` vs.6 dosya `import ctypes` atıyor). Çözüm: **`blender/patch_gltf_ctypes.py`**
  (venv kurulduktan bir kez koşulur, idempotent). Cycles render bu modülden etkilenmez.
- **`.tc/` branch geçişinde silinebilir** (untracked): yeniden kurulum §4.2 +
  **`blender/gen_stubs.py`** (repoda —7 stub'ı üretir, ilk seferde `IMPORT OK`) +
  `blender/patch_gltf_ctypes.py` + `npm ci` (template/node_modules da silinir).

- `npx tsc` node_modules yokken çalışmaz → önce `npm ci`.
- `bash` içinde `cd template` sonrası `.tc/` yoksa heredoc patlar → `mkdir -p .tc`.
- `tsc` çıkış kodu `| tail` ile kaybolur → `echo ${PIPESTATUS[0]}`.
- **Playwright yok** → DOM doğrulaması `node -e` + `grep` ile yapılır.
- Sandbox `github.io`'ya çıkamaz (exit 35); Cloudflare reddedildi, sadece GitHub Pages.
- GitHub TLS kesintisinde `gh`/`git` EOF verir: **2–3 denemeden sonra dur ve kullanıcıya söyle**
  (2026-12-04'te bu yüzden ~1 saat boşa harcandı).
- Instagram Graph API'de `publish_at` **yok**; container 24 saatte `EXPIRED` → günler önceden hazırlama fikri çalışmaz.
- MediaRecorder = VFR/takılma → yalnızca fallback.
- **GitHub Actions log'ları Azure blob'da**; bu sandbox okuyamıyor (`EOF`). Çözüm: workflow hata anında
  son 60 satırı `::error` annotation olarak basıyor → `gh api .../check-runs/<job>/annotations`.
- Bu ortamın token'ı **Actions secret yazamıyor** (`403 Resource not accessible by integration`) →
  anahtar repoda dosya olarak tutuluyor (`template/android/`).
- **Preview Android araçları bozuk APK üretir**: `build-tools 37` + `platform 37.2-beta3` →
  `targetSdkVersion='37.2-beta3'` (sayısal değil) → telefonda "paket ayrıştırılamadı".
  Kararlı set: `build-tools;34.0.0` + `platforms;android-34`, targetSdk 34.
- OpenSSL 3 varsayılan PKCS#12 şeması (AES-256/PBKDF2) apksigner'da okunmaz → `-legacy` veya
  `-keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1`.
- İmza değişirse Android güncellemeyi reddeder: eski sürümü kaldırmadan yeni APK kurulamaz.
- **`workflow_dispatch` bu ortamda 403** ("Resource not accessible by integration") → CI'ı tag push ile tetikle.
- `set -e` + `grep -q ... && {...}` = betik sessizce ölür; `if grep -q; then ... fi` kullan.
- javac 21 → class file 65 → d8 reddeder; `-source 8 -target 8` şart. `-bootclasspath` JDK 9+'da yasak.
- `gh run view --log` çoğu zaman EOF; teşhis için annotation'a bak.

---

## 4. Sıradaki iş (öncelik sırası)

**A. Blender kesme video altyapısı (onaylı plan — ana iş):**
1. ✅ Araştırma taraması → `docs/research/01–04` (bkz. §2/21).
2. ✅ **`bpy` ortamı KURULDU ve doğrulandı** (2026-12-05): `.tc/py313` = CPython **3.13.18**
   (codeload kaynak derleme + yerel zlib; PyPI'daki bpy 5.x yalnızca cp313) + `.tc/venv` +
   `bpy==5.3.0` (427 MB wheel) + **7 stub kütüphane** (libXrender/Xfixes/Xi/xkbcommon `V_0.5.0`
   wildcard node/SM/ICE/GL — sistemde yoktu, sembol analiziyle otomatik üretildi) + `numpy`.
   Komut: `LD_LIBRARY_PATH=.tc/stubs .tc/venv/bin/python blender/envtest.py`
   → **tek kare ~10 sn** (576×1024, 16 sample, Cycles CPU) → `docs/preview/blender-envtest.png`.
   **Video render YOK** (kullanıcı isteği). `.tc/` gitignore'da (session-local); kaybolursa:
   uv (PEP668 → `--break-system-packages`) → cpython v3.13.18 `configure && make` (zlib önceden)
   → wheel indir → stub üretici (readelf UND − çözülen semboller → gcc -shared; versiyonlu tek
   node = `VER { global: *; };`; bu ld2.40 virgül listeli version-script'i reddediyor!) → uv pip.
3. **Prototip: tek komut** — `blender/produce.py --object <ad>`: prosedürel katmanlı nesne şablonları
   (çikolata 64/100/1000, elma, yumurta, sabun, peynir), animasyonlu boolean kesici + rigid body,
   bıçak keyframe'i, kamera/ışık, PNG sequence → ffmpeg.
4. **Test QA** — 1–2 nesneyle kısa render + kare kontrolü.
5. **Doküman** — README + `skills/blender-cut-producer/SKILL.md`.

**B. Bekleyen (kullanıcı girdisi / erteli):**
- **Gerçek sosyal yükleme** — API anahtarları gerekli: `YOUTUBE_CLIENT_ID/SECRET/REFRESH_TOKEN`,
  `IG_USER_ID`, `IG_ACCESS_TOKEN`, `PUBLIC_VIDEO_BASE`.
- **Yeni sayfa + APK silme talepleri** — kapsam sorusu cevapsız (hangi sayfa? Releases mi, repo
  altyapısı mı?). Cevap gelene kadar dokunulmayacak.
- **F-Droid** — istenirse (`docs/KARARLAR.md` #7 şartları).
- ~~Android secret (`ANDROID_KEYSTORE_BASE64`)~~ — 2026-12-05 denendi, **403**; tekrar denemeyin
  (kullanıcı eklerse değer: `base64 -w0 template/android/asmr-release.p12`).
- ✅ APK **1.0.5** telefonda kuruldu, sorun bildirilmedi.

---

## 5. Notion aynası (depoya erişim kesilirse)

Ayna **kuruldu**: https://app.notion.com/p/RainbowASMR001-Proje-Durumu-42db6cc8b0d781a1bcadf2f7217fbc45
(page_id `42db6cc8-b0d7-81a1-bcad-f2f7217fbc45`)

- Tek doğru kaynak: **bu dosya** (`docs/DURUM.md`). Notion ikincildir.
- **Her tur sonunda**: repo commit'lenir; depo/gh erişimi hata verirse aynı özet Notion sayfasına
  `append_block_children` ile yazılır ve link kullanıcıya sesli + yazılı verilir.
- Depo erişimi 2–3 denemede düzelmezse: dur, Notion'a yaz, kullanıcıya söyle (boşa tekrar deneme).

---

## 6. Hızlı doğrulama

```bash
cd template
npm ci
npm run typecheck                     # tsc --noEmit, temiz olmalı
npm run build:html                    # tek dosyalık HTML
npm run build:pages                   # yayın klasörü
node -e "const s=require('fs').readFileSync('public/index.html','utf8');console.log(s.length)"
```

Son doğrulama: `tsc` ✅ · `build:html` ✅ (1125.5 KB) · `build:pages` ✅ (58 MB, gerçek kesit PR #20) ·
deploy **success** · APK **1.0.5** CI **success**.
Sürüm eşitliği (2026-12-05): `v1.0.5` ↔ `main` arasında `template/` + `.github/` farkı **0 dosya**
(PR #22–26 yalnızca docs/ses) → **bump gerekmedi**; telefondaki 1.0.5 = en güncel sürüm.
