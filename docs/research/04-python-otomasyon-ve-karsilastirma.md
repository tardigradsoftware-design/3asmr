# 04 — Blender Python otomasyonu + karşılaştırma + önerilen yığın

> Tarih: 2026-12-05 · Görev: otomatik video üretim sistemleri, performans verisi, kurulum/lisans/
> performans/kalite karşılaştırması.

## 1. Örnek otomasyon sistemleri

### A. [Brunotet/blender-render](https://github.com/Brunotet/blender-render) — en iyi mimari referans
- **Headless `bpy` modülü + Cycles CPU**, GitHub Actions'ta **paralel** render (frame'leri ~20 chunk'a
  böl → matrix job → PNG → `seg_XXXX.mp4` → stitch job `ffmpeg` ile `final.mp4`).
- Sahneler `scenes/*.py`, her biri `build(bpy, fps)` açar → `python render.py --start N --end M`.
- **Ölçülen performans (2 CPU çekirdeği):** 1280×720, 24 sample ≈ **25 sn/kare**; 960×540 ≈ 13 sn/kare.
  `step=2` (her 2. kare render + hold) ile yarı süre.
- Lisans kapısı: `check_licenses.py` + `PROVENANCE.json` ile CC0 varlık doğrulaması; `qa.py` kare başına
  zemin/kesişim kontrolü; `audio.py` anlatım + altyazı. Repo lisansı `NOASSERTION` → **fikir/şablon
  alınır, kod satırı kopyalanmaz**.
- Local test komutu: `pip install bpy==5.3.0 && python render.py --start 1 --end 3 --out frames --samples 16`.

### B. [EthanLwww/blender_camera_motion_pipeline](https://github.com/EthanLwww/blender_camera_motion_pipeline)
- Toplu sahne yükleme + JSON şablonlu kamera hareketleri + doğrulama (çerçeveleme/kesme/atlama kontrolü)
  + headless render. Blender 5.2.2 LTS doğrulanmış. `blender -b -P cli.py -- ...` kalıbı.

### C. `bpy` PyPI paketi (bizim sandbox için belirleyici)
- `pip install bpy` → **Blender'ın Python modülü** (GPL-3.0, Blender Foundation).
- PyPI'da **yalnızca 5.x** var (5.1.2…5.3.0) ve **hepsi `cp313`** (Python 3.13); Linux wheel ~427 MB.
  Eski 4.x (cp311) sürümleri PyPI'dan **arşivlenmiş** (yalnızca `download.blender.org` — bu
  sandbox'ta erişilemez).
- **Sandbox'ta Python 3.11 → doğrudan `pip install bpy` ÇALIŞMAZ.** Çözümler:
  1. `uv` (PyPI) + `uv python install 3.13` (indirme `github.com/astral-sh/python-build-standalone`
     üzerinden — erişilebilir) + `pip install bpy` → **yerelde tam render mümkün**.
  2. GitHub Actions: `actions/setup-python` 3.13 + `pip install bpy` (veya `apt install blender`).
  3. Kullanıcının kendi makinesinde resmî Blender + `blender -b -P produce.py`.

### D. İlişkili beceriler
- `blender-vse-pipeline` SKILL.md (VSE kurgu) + LobeHub *Blender Render Automation* kalıpları
  (bkz. `02-agent-skills.md`).

## 2. Karşılaştırma tablosu (görev 7)

| Çözüm | Kurulum | Lisans | Performans | Çıktı kalitesi | Bu proje için |
| --- | --- | --- | --- | --- | --- |
| **`bpy` + kendi şablonumuz** (öneri) | `uv`+py3.13+`bpy` (~430 MB) veya CI | GPL-3.0 (bpy) / kodumuz MIT-kararı | 2 çekirdek: ~25 sn/kare @720p24s (ölçüldü) | Cycles: yüksek (prodüksiyon) | ✅ Tek komut, tam kontrol |
| [Brunotet/blender-render](https://github.com/Brunotet/blender-render) | py3.13+bpy, Actions | NOASSERTION (kopyalanmaz) | Paralel CI matrix + ffmpeg | Yüksek + QA gate | ✅ Mimari referans |
| Slicer eklentileri (01.md tablosu) | Blender içi kurulum | Çoğu belirsiz/GPL | Eklentiye bağlı | Araç kalitesi | ❌ GUI elle kullanım — otomasyona uymaz |
| Cell Fracture / fracture_cell | Eklenti | GPL (fork) | Hızlı kırma | Parçalar iç yüzey göstermez | ⚠️ Gerekirse, prosedürel kesim yerine |
| Bullet Constraints Builder | Blender içi | **GPL-2.0** | Simülasyon hızlandırıcı | — | ⚠️ Yıkım eşiği gerektiğinde |
| Resmî Blender (`blender -b`) | ~300 MB+ kurulum (sandbox'ta indirme yok) | GPL-3.0 | Aynı motor | Aynı | ⏸ Kullanıcı makinesi / CI |
| Mevcut Remotion stüdyomuz | Yok (tarayıcı) | Projemiz | WebGPU/CPU | Stilize CG | 🔄 Aynı görsel dil, ayrı hatt |

## 3. Önerilen yığın (prototip kararları)

1. **Motor:** Blender **5.3 headless** (`bpy` modülü; py3.13 `uv` ile).
2. **Kesim:** prosedürel katmanlı nesne + animasyonlu boolean kesici ızgara → dilimler rigid body.
3. **Modeller:** gövde prosedürel; props Quaternius CC0; zemin/HDRI Poly Haven CC0.
4. **Render:** Cycles CPU, 720p test / 1080p final; denoise ile 64–128 sample; PNG image sequence →
   `ffmpeg` H.264.
5. **CI yedeği:** GitHub Actions'ta parallel chunk render (Brunotet kalıbı, kendi kodumuzla).
6. **Tek komut:** `python blender/produce.py --object apple --out out/` (+ `--frames/--samples` flags).
7. **Beceri:** `skills/blender-cut-producer/SKILL.md` olarak paketle (bkz. 02.md).

## 4. Performans bütçesi (gerçekçi beklenti)

- Sandbox/CI 2–4 çekirdek, software GPU yok: **720p, 24 sample, 3 sn klip (72 kare) ≈ 30 dk** (tek iş).
- 10 dk CI limiti için: 720p test karesi (5–10 kare) veya `step=2` + matrix paralelleşme.
- Yerel/GPU'lu makinede: 1080p tam klip dakikalar mertebesinde.
