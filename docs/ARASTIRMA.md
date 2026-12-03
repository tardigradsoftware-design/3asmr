# 3ASMR — Derin Araştırma: Ezilme, Kırılma ve "Satisfying" İçerik Evreni

> Tarih: 3 Aralık 2026 · Kapsam: NexusBoxLab tarzı, **kodla üretilebilen** ezme/kırılma/parçalama
> içeriklerinin tüm ekosistemi: rakip araçlar, açık kaynak kodlar, ilham veren kanallar,
> oyunlar, teknik yapı taşları ve içerik fikirleri.
>
> Amaç: `3asmr` projesinde bu formatların tamamını kendi simülasyonlarımızla üretmek.

---

## 0. Yönetici Özeti

Bu ekosistem üç katmandan oluşuyor:

1. **Gerçek çekim içerik** (hidrolik pres, shredder, sıcak bıçak, ASMR ezme/kesme) —
   on yılda milyarlarca izlenme biriktirmiş, kuralları oturmuş formatlar.
   Örn. Hydraulic Press Channel: 10,3M abone, 6,5 milyar izlenme ([Wikipedia](https://en.wikipedia.org/wiki/Hydraulic_Press_Channel), [YouTube Trend Raporu](https://blog.youtube/culture-and-trends/hydraulic-press/)).
2. **Kodlanmış simülasyon içeriği** — fizik motoruyla üretilen "balls crushing / multiplying /
   escape rings / marble race" videoları. NexusBoxLab'ın kendi reels'leri 45M+ izleniyor.
   Bu katman kamera, atölye, malzeme gerektirmez; **tamamen yazılımla üretilebilir**.
3. **Tarayıcıda video üretim araçları** — simülasyonu kur → özelleştir → 9:16 MP4 render et.
   NexusBoxLab, Vidirexa, BBounce, ViralBalls, HypnoSim... Bu bizim gireceğimiz pazar.

Kritik gözlem: YouTube'da "Made with AI" etiketli, tamamen yapay üretim endüstriyel
shredder videoları bile zaten dolaşımda (örn. [ERL Engineering](https://www.youtube.com/@ERLEngineering)).
Pazar, simülasyon/AI üretimi yıkım içeriğini kabul etmiş durumda.

---

## 1. Referans Site: NexusBoxLab (anatomi)

| Sayfa | Link |
|---|---|
| Ana sayfa | https://nexusboxlab.com/ |
| Lab (editör) | https://nexusboxlab.com/lab |
| Makineler | https://nexusboxlab.com/machines |
| Galeri (kullanıcı tasarımları) | https://nexusboxlab.com/gallery |
| Rehberler | https://nexusboxlab.com/guides |
| "Satisfying physics videos" rehberi + Python kodu | https://nexusboxlab.com/guides/satisfying-physics-videos |

**14 makinenin tamamı** (her biri ayrı sayfa — mekanik fikir listemiz için birebir):

| Makine | Mekanik | Link |
|---|---|---|
| C-Press (ücretsiz) | Ortada çarpışan iki hidrolik ram | https://nexusboxlab.com/machines/c-press |
| Quad Smash (ücretsiz) | Köşelerden kapanan dört plaka | https://nexusboxlab.com/machines/quad-smash |
| Pipe & Fork (ücretsiz) | Çatala kayan boru | https://nexusboxlab.com/machines/pipe-and-fork |
| Revolver | Topları sabit çubuklara sıkıştıran döner kol | https://nexusboxlab.com/machines/revolver |
| Chevrons | Kesişerek süpüren iki V | https://nexusboxlab.com/machines/chevrons |
| The Hawk | Topları kepçeleyip ezen iki menteşeli ram | https://nexusboxlab.com/machines/the-hawk |
| Hook Crush | İç içe dönen iki S kanca | https://nexusboxlab.com/machines/hook-crush |
| Corner Hooks | Köşelerden dönen dört kanca | https://nexusboxlab.com/machines/corner-hooks |
| Big Press | Yukarıdan inen tek dev pres | https://nexusboxlab.com/machines/big-press |
| Twin Sticks | Arasına top alan iki döner kepçe | https://nexusboxlab.com/machines/twin-sticks |
| Spinning Hooks | Merkezden zıt yönde dönen iki kanca | https://nexusboxlab.com/machines/spinning-hooks |
| Beat Hooks | Dişliler üzerinde ortada buluşan iki kanca | https://nexusboxlab.com/machines/beat-hooks |
| Beat Arms | Tur başına iki kez buluşan iki L kol | https://nexusboxlab.com/machines/beat-arms |
| Wall Arms | Duvarlara gömülü, sırayla çalışan iki ezici | https://nexusboxlab.com/machines/wall-arms |

**Ürün özellikleri (kıyas tabanımız):**
- 14 makine, 19 arena şekli (halka, yıldız, kalp, haç...), 18 ram stili (neon, ahşap,
  kristal, granit, karbon...), 12 top stili (parlak, cam, mermer, neon, piksel...),
  13 ezilme efekti (konfeti, kıvılcım, şok dalgası, baloncuk...), 14 pop sesi.
- Çekirdek kural: ezilen her top **kopyalanarak çoğalır**, arena dolar, sonunda **patlar**
  (top sayısı veya süreye bağlı final).
- Çıktı: 1080×1920 (9:16), 30 fps, sesli, 10 dk'ya kadar; cihazda frame-by-frame render.
- Kişiselleştirme: toplara kendi fotoğrafın/logon ("arkadaşını ez", marka reklamı).
- Gelir modeli: kredi (premium makine/stil 1-2 kredi, kendi görselin 2, filigran kaldırma 5);
  kredi alanın reklamları kalkar; galeri paylaşımına kredi ödülü.
- Kendi viral kanıtları: [45M Instagram](https://www.instagram.com/reel/DfTKqprz97D/),
  [32M Instagram](https://www.instagram.com/reel/De2Id2dTKoZ/),
  [11.4M TikTok](https://www.tiktok.com/@nexusboxlab/video/7691430849685900558),
  [4.5M TikTok](https://www.tiktok.com/@nexusboxlab/video/7684141511394528526).

---

## 2. Doğrudan Rakipler / Benzer Kod-Üretim Araçları

| Araç | Link | İçerik / Modlar | Çıktı | Model |
|---|---|---|---|---|
| **NexusBoxLab** | https://nexusboxlab.com/ | 14 ezme makinesi + çoğalan toplar | 1080×1920 MP4, 30fps | Kredi + filigran |
| **Vidirexa** | https://vidirexa.com/ | **77 simülasyon** (aşağıda) | 1080×1920 MP4, 60fps | Free 2/gün; ~$16.63/ay |
| **BBounce** | https://bbounce.app/ | Crusher, Ball Duel, So Close, Paint Steal, Multiply, String Wars, Grow Trail, Color Race, Math Race, Math Duel, The Debate, Potato Drop, Chaos Box, Name Royale | 9:16 MP4, frame-by-frame | €4.99–14.99/ay |
| **ViralBalls** | https://viralballs.com/en/tiktok-ball-videos | 10 mod: Classic, Accumulation, Multiply, Lines, Paint, Target, Grow, **Shatter**, Color Match, Portal | 1080×1920 MP4, 10–120s | Ücretsiz, filigran opsiyonel |
| **HypnoSim** | https://hypnosim.com/ | 12 şablon: Ring Escape, kılıç düellosu, bayrak eleme, çoğalan halka, Paint Arena, Grow+nota, Plinko ×10, tuğla kırma, Music Stairs, Marble Race, Pixel Battle, yörünge hayatta kalma | 9:16 / 16:9 / 1:1, 60fps H.264+AAC | Ücretsiz, küçük filigran |
| **WaveSpeed Bouncing Ball** | https://wavespeed.ai/free-tools/bouncing-ball-simulator | 12 sahne: ring escape, dönen altıgen, her sekmede bölünme, büyüme, melodi (Ode to Joy, Für Elise...), kase doldurma | MP4/WebM, 30/60fps, 3 boyut | Tamamen ücretsiz, filigransız |
| **ASMRIFY** (AI yaklaşımı) | https://asmrify.com/tools/oddly-satisfying-video-generator | Prompt'tan ASMR: sabun kesme, cam meyve, slime, kinetik kum (Veo tabanlı) | 9:16, 4–8s | Freemium |
| **Bounce Studio** (açık kaynak) | https://pippopoppi.github.io/bounce-studio/ | Kendi karakterlerin + seslerinle bouncing ball stüdyosu | 1080×1920 WebM/MP4 | Ücretsiz / MIT |

**Vidirexa'nın öne çıkan simülasyon sayfaları** (format kataloğu olarak incelemeye değer):
- Shape Merger (çoklu ezme/çoğalma): https://vidirexa.com/games/shape-merger
- Muffled Escape: https://vidirexa.com/games/muffled-escape
- Beat Press: https://vidirexa.com/games/beat-press
- Line Arena: https://vidirexa.com/games/line-arena
- Formula Towers: https://vidirexa.com/games/formula-towers
- **Liquid Press** (sıvı + pres!): https://vidirexa.com/games/liquid-press
- Dice Dojo: https://vidirexa.com/games/dice-dojo
- **Hull Breaker** (kabuk kırma): https://vidirexa.com/games/hull-breaker
- Ring Escape: https://vidirexa.com/games/ring-escape
- Marble Race üreticisi: https://vidirexa.com/marble-race-video-maker
- **Cam kırma üreticisi**: https://vidirexa.com/glass-shatter-video-maker
- MIDI/piyano görselleştirici: https://vidirexa.com/midi-visualizer
- Bouncing ball üreticisi: https://vidirexa.com/bouncing-ball-video-maker
- Stüdyo: https://vidirexa.com/create · Fiyatlar: https://vidirexa.com/pricing

**Rakiplerden çıkarılacak dersler:**
- Hepsi **deterministik seed** kullanıyor → aynı video tekrar üretilebilir, "Find Simulation"
  ile istenen süreye uygun seed aranıyor (ViralBalls).
- Çarpışma = nota → video kendi kendine müzik üretiyor (BBounce, HypnoSim, WaveSpeed).
- Gerilim yayı: kaçacak mı? dolacak mı? patlayacak mı? → izleyiciyi sona kadar tutuyor.
- Frame-by-frame export: önizleme kassa bile video her zaman akıcı çıkıyor.

---

## 3. Açık Kaynak Kodlar — Hazır Temeller (GitHub)

> Bu repolar formatın kod tarafının zaten mümkün olduğunun kanıtı; mimari fikir ve
> (lisans uygunsa) parça olarak kullanılabilir.

| Repo | Teknoloji | Ne yapıyor |
|---|---|---|
| https://github.com/CronusAztec/Balls | Next.js 15 + TS | ViralBalls klonu: 10 mod, gelişmiş fizik (rüzgar, spin, Magnus, nefes alan duvarlar), merge/split, müzik ducking, seed arama, MediaRecorder export. Statik host'ta çalışır. |
| https://github.com/pippopoppi/bounce-studio | Matter.js + Web Audio | Karakter/fotoğraf + özel ses matrisi, arena/obstacle editörü, deterministik fizik, dikey video kaydı. Canlı: https://pippopoppi.github.io/bounce-studio/ |
| https://github.com/pixelpitch161/BallPhysicsEngine | Rust + wgpu + ffmpeg | 240Hz deterministik fizik, escape rings, string art, HDR bloom, çarpışma→akor sesi, 1080×1920 MP4. Masaüstü editör. |
| https://github.com/KareemHussen/VisualBall | Python + Pygame + NumPy | Büyüyen top + kilitlenen halkalar; **prosedürel ses sentezi** (harici dosyasız); PNG frame → ffmpeg. |
| https://github.com/iyadhadife/ProjetGenerationTiktok | Python + Pygame + librosa | Müzik beat'lerine senkron top/halka kırma; Docker ile MP4 üretimi. |
| https://github.com/dgreenheck/three-pinata | Three.js | **Gerçek zamanlı Voronoi kırma + dilimleme**: darbe noktasında yoğunlaşan parçalanma, yeniden kırılabilir parçalar, iç yüzey materyali. Demo: https://www.threepinata.com/ |
| https://github.com/nayrrod/voronoi-fracture | Three.js + GLSL | 2D Voronoi → 3D parçalanma experimenti. |
| https://github.com/ibralassaf/jelly-physics | Web (bağımsız) | **Jöle/soft-body**: Neo-Hookean XPBD, 6000 tet, refraktif render, dokunma/çekme. |
| https://github.com/itsyaba/melon-jelly | WebGPU + XPBD | **Çekilebilir ve kesilebilir karpuz jölesi**; bıçakla gerçek zamanlı bölme. |
| https://mango-jelly-simulator.netlify.app/ | WebGPU | Mango jölesi: elle çek, bıçakla kes, sertlik ayarı (soft-body kesme referansı). |
| https://github.com/Vanilagy/mediabunny | TypeScript | Tarayıcıda MP4/WebM **yazma/okuma**; WebCodecs üstüne muxer; `CanvasSource` ile canvas→MP4. |
| https://github.com/maxbittker/sandspiel | Rust→WASM + WebGL | Falling-sand simülasyonu (kum/su/ateş/asit/lav); galeri. Canlı: https://sandspiel.club |
| https://github.com/The-Powder-Toy/The-Powder-Toy | C++ | Toz/parçacık simülatörü klasiği; basınçlı akışkan. |
| https://github.com/liabru/matter-js | JS | Web'in standart 2D fizik motoru (constraint, compound body). |
| https://github.com/shakiba/planck.js | TS (Box2D portu) | Daha sağlam joint/ constraint sistemi; mekanik makineler için ideal. |
| https://github.com/dimforge/rapier | Rust→WASM | 2D+3D, CCD, **deterministik**, hızlı (binlerce top için). Site: https://rapier.rs |
| https://github.com/viblo/pymunk | Python (Chipmunk) | NexusBoxLab rehberinin kullandığı motor; hızlı offline render pipeline'ı. |
| https://github.com/pmndrs/cannon-es | JS | Hafif 3D fizik (three.js ekosistemi). |
| https://github.com/kripken/ammo.js | C++→WASM (Bullet) | 3D + soft body desteği. |
| https://github.com/jrouwe/JoltPhysics.js | C++→WASM (Jolt) | AAA kalitesinde 3D fizik; npm: `jolt-physics`. |
| https://github.com/mrdoob/three.js | JS/WebGL/WebGPU | 3D render standardı. |
| https://github.com/pixijs/pixijs | JS/WebGL | 2D render (binlerce sprite, filtre/bloom). |
| https://github.com/spite/ccapture.js | JS | Canvas animasyonunu sabit FPS ile frame frame yakalama (deterministik export'un eski yolu). |
| https://github.com/Tonejs/Tone.js | Web Audio | Nota/synth/zamanlama — çarpışma→melodi sistemi için. |

---

## 4. Gerçek Çekim İçerik Kaynakları (ilham + format referansı)

> Bu kanallar "hangi nesne ezilince nasıl görünüyor/ses çıkarıyor" araştırması için
> görsel-işitsel kütüphanemiz. Simülasyonlarımızın görsel ve ses hedefini bunlar belirler.

### 4.1 Hidrolik pres (ana genre)
| Kanal | Link | Not |
|---|---|---|
| Hydraulic Press Channel | https://www.youtube.com/@HydraulicPressChannel | Orijinal; 10,3M abone, 6,5B izlenme |
| Beyond the Press | https://www.youtube.com/@beyondthepress | Atölye deneyleri, pres dışı yıkım |
| Crazy Hydraulic Press | https://www.youtube.com/channel/UCKzcixdEG8TmC2FKNhdVRPQ | 1,35M abone; giyotin/attachment çeşitliliği |
| PressTube | https://www.youtube.com/@PressTube | 2,9M abone; pres + shredder + metal döküm |
| Hydraulic Party | (Shorts kanalı — [YouTube'un resmi genre yazısı](https://blog.youtube/culture-and-trends/hydraulic-press/)) | Sadece Shorts formatı |
| Build & Break | https://www.tiktok.com/@build_break | TikTok'ta pres (altın külçesi vb.) |

### 4.2 Shredder / parçalama makineleri
| Kanal | Link | Not |
|---|---|---|
| TheGratefulShredd | https://www.youtube.com/@TheGratefulShredd | LEGO, 3D baskı, elektronik; "crunchy" ses odaklı |
| Reverse Shredder | https://www.youtube.com/@Reverse_Shredder | Parçalamanın **tersine sarımı** — kodla birebir taklit edilebilir |
| Shredder At Work | https://www.youtube.com/@shredderatwork | Kendi yaptığı shredder; slow-mo + yakın plan |
| Hydraulic Shredder | https://www.youtube.com/channel/UCNMXiR0p981rB5foCteVuNw | Endüstriyel çift milli shredder |
| ShreddingASMR | https://www.tiktok.com/@shreddingasmr | TikTok: motor/nesne parçalama ASMR |
| ERL Engineering | https://www.youtube.com/@ERLEngineering | **"Made with AI"** — tamamen yapay üretim shredder videoları |

### 4.3 Tekerlek / tren / endüstriyel ezme
| Kanal | Link | Not |
|---|---|---|
| Crushed In Seconds | https://www.youtube.com/channel/UCUfL0nPdkN_xHlmMb-TNI-Q | Araba lastiğiyle Rubik küpü, orbeez, yiyecek ezme + yıkama finali |
| Train Experiments | https://www.youtube.com/@TrainExperiments | Tren tekerine bırakılan nesneler ([basın](https://www.thedrive.com/news/watch-some-weirdo-crush-everything-from-bones-to-toys-with-a-train)) |
| Brutal Car Crasher | https://www.youtube.com/channel/UCSFN7UY1EUzDqQ2xlbFvxTg | Araba presleme/balyalama, makine vs araba |
| rockcrushing786 | https://www.tiktok.com/@rockcrushing786 | **Jaw crusher** — dev kaya kırma (169K beğenili clip) |
| PROCESS INSIDES | https://www.tiktok.com/@processinsides | Endüstriyel crusher + shredder hatları |
| TikTok keşfet: makineyle ezme | https://www.tiktok.com/discover/satisfying-crushing-videos-with-machine | 16,4M gönderi — trend havuzu |

### 4.4 Isı: akkor top / 1000° bıçak / eritme
| Kanal | Link | Not |
|---|---|---|
| carsandwater | https://www.youtube.com/@carsandwater | "Red Hot Nickel Ball" serisi; HPC'nin ilham kaynağı ([Mental Floss](https://www.mentalfloss.com/article/72901/red-hot-nickel-ball-destroying-things-year-review)) |
| MrGear | https://www.youtube.com/@MrGear | "Glowing 1000 degree knife vs X" — 74M+ izlenen format ([KnowYourMeme](https://knowyourmeme.com/memes/1000-degree-knife-videos)) |

### 4.5 Slow-motion kırılma (cam fizik referansı)
| Kanal | Link | Not |
|---|---|---|
| The Slow Mo Guys | https://www.youtube.com/@theslowmoguys | 343.915 fps'de cam kırılması ([PetaPixel](https://petapixel.com/2016/07/20/watch-glass-shatter-mind-blowing-343915fps/)); sesle şarap kadehi kırma 187.500 fps ([Gizmodo](https://gizmodo.com/a-wine-glass-shattering-at-187-500-fps-reveals-the-dest-1847305522)) — çatlak yayılımının gerçek referansı |

### 4.6 ASMR ezme / kesme / doku (ses tasarımı referansı)
| Kanal | Link | Doku |
|---|---|---|
| Satisfying Cutting ASMR | https://www.youtube.com/channel/UCFUznymK3BiFj7A9hbKXxXA | Sabun, slime, kinetik kum |
| Foam Cutter ASMR | https://www.youtube.com/@FoamCutterStudio | Sıcak telle köpük kesme |
| Slicing ASMR | https://www.youtube.com/channel/UC6O6kc-J2GI7hgGSxyaSC5g | Sabun oyma + köpük |
| unplainjaneasmr | https://www.tiktok.com/@unplainjaneasmr | Gym chalk + floral foam ezme |
| cherrycrushesasmr | https://www.tiktok.com/@cherrycrushesasmr | Chalk "reform" ezme, pastel dokular |
| apowderymess | https://www.tiktok.com/@apowderymess | Gym chalk + nişasta hamuru crunch |
| TikTok keşfet: chalk/foam | https://www.tiktok.com/discover/chalk-on-eva-foam | Trend havuzu |

### 4.7 Vakum / basınç deneyleri
| Kanal | Link | Not |
|---|---|---|
| Vacuum Lab | https://www.youtube.com/@vacuum_lab | Vakumda çiçek/gıda — "satisfying meets science" |
| Hydraulic Press Fun Today (vakum videoları) | https://m.youtube.com/watch?v=YHNtWL1aSgE | Dev vakum odasında marshmallow/balon; pres + vakum kombosu |

### 4.8 Domino / zincirleme reaksiyon
| Kanal | Link | Not |
|---|---|---|
| Hevesh5 | https://www.youtube.com/@Hevesh5 | 4,68M abone; domino sanatının zirvesi |
| Domino Drop | https://www.youtube.com/@dominodrops | Günlük domino düzenekleri |
| Domino Physics Lab | https://www.youtube.com/@dominoimaginations | **Tamamen CGI + fizik simülasyonu dominolar** — kodla üretimin çalışan örneği |

### 4.9 Bilye yarışları (marble race)
| Kanal | Link | Not |
|---|---|---|
| Jelle's Marble Runs | https://www.youtube.com/@JellesMarbleRuns · https://jellesmarbleruns.com | 1,51M abone; Marble League / Marbula One ([Wikipedia](https://en.wikipedia.org/wiki/Jelle%27s_Marble_Runs)) |
| Crazy Marble Race | https://www.youtube.com/c/crazymarblerace | **Algodoo ile kodlanmış** yarışlar; ülke bayraklı eleme formatı |
| TikTok: Algodoo marble race | https://www.tiktok.com/discover/bfb-marble-race-algodoo | "100 ülke 99 eleme" formatı viral |

### 4.10 Oyun içi yıkım (simülasyon içerik kanalları)
| Kanal | Link | Not |
|---|---|---|
| Destruction Nation | https://www.youtube.com/@DestructionNation | BeamNG uçurum/kaza derlemeleri ([Road & Track](https://www.roadandtrack.com/car-culture/entertainment/a13797356/watching-these-cars-fly-off-a-cliff-is-wildly-entertaining/)) |
| WreckStation | https://www.youtube.com/@WreckStation | BeamNG hız-kaza testleri ([The Manual](https://www.themanual.com/auto/beamngdrive-car-crash-simulator-videos/)) |

### 4.11 Komşu "satisfying" genreler (ileride genişleme)
- Lazer pas temizleme: https://www.youtube.com/watch?v=2PJRr-GkkKk (derleme)
- Basınçlı yıkama: https://www.youtube.com/playlist?list=PLUILprLiP5Ex3VnQQCPxeFg22sVAcnWzS
- Not: temizleme/restore genreleri de simülasyonla üretilebilir (yüzey boyama/maskeleme mantığı).

---

## 5. Oyunlar ve İnteraktif Simülasyonlar (mekanik ilhamı)

| Ürün | Link | Bizim için değeri |
|---|---|---|
| **Algodoo** | https://www.algodoo.com | 2D fizik sandbox'ı; marble race videolarının üretim aracı. Cutter objesi, SPH su, motor/hinge — makine tasarımı sözlüğü. |
| **BeamNG.drive** | https://www.beamng.com | Soft-body araç fiziği; "100 tümsek", uçurum formatları. |
| **Teardown** | https://www.teardowngame.com · https://store.steampowered.com/app/1167630/Teardown/ | Tamamen kırılabilir voxel dünya; yıkım hissinin altın standardı. |
| **People Playground** | https://store.steampowered.com/app/1118200/People_Playground/ | 2D fizik + nesne özellikleri (keskinlik, ısı, elektrik) → etkileşim zenginliği. |
| **Melon Sandbox** | https://melonsandbox.com · https://play.google.com/store/apps/details?id=com.studio27.MelonPlayground | Mobilin People Playground'u; devasa Shorts/TikTok ekosistemi. |
| **Smash Hit** | https://www.smashhitgame.com | Cam kırma + müzik senkronu; kırılma ses/parçacık estetiği referansı. |
| **The Powder Toy** | https://powdertoy.co.uk | Toz/akışkan/reaksiyon simülatörü; "erime/yanma" davranışları. |
| **Sandspiel** | https://sandspiel.club | Kum/su/ateş/asit — tarayıcıda WASM parçacık simülasyonu. |
| **orb.farm** | https://orb.farm | Aynı geliştiriciden sakin ekosistem oyuncağı (ambient genre). |
| **Crusher Clicker** | https://www.crazygames.com/game/crusher-clicker | Tarayıcıda pres/kırıcı idle oyunu — 9.4 puan, 246K oy. |
| **Hydraulic Press 2D ASMR** | https://www.crazygames.com/game/hydraulic-press-2d-asmr | Tarayıcıda pres ASMR oyunu — dikey mobil format. |
| **Soap Cutting (CrazyLabs)** | https://play.google.com/store/apps/details?id=com.crazylabs.soap.cutting | Sabun kesme ASMR oyununun ticari kanıtı (189K yorum). |
| Soap Cutting (web) | https://culga.com/game/soap-cutting/ | Tarayıcıda sabun kesme. |
| Kilikili Games | http://www.kilikiligames.com/ | "Oddly satisfying games" stüdyosu — oyunlaştırılmış ASMR kataloğu. |
| CrazyGames "Destroy" | https://www.crazygames.com/t/destroy | 338 yıkım oyunu — fikir madeni. |
| CrazyGames "Physics" | https://www.crazygames.com/t/physics | 463 fizik oyunu. |

---

## 6. Teknik Yapı Taşları (üretim stack'imiz)

### 6.1 Fizik motoru seçimi
- **Karşılaştırma benchmark'ı (canlı):** https://napejs.org/benchmark.html — nape-js vs Matter.js vs Planck.js vs Rapier; CCD, fluid, boyut tablosu.
- **Analiz:** https://rozgames.com/article/physics-engines-browser-games-tested — <50 cisim: Matter.js; 50–500+: Rapier/Box2D; Rapier WASM+SIMD ve **deterministik**.
- Öneri: binlerce top + ezme makineleri → **Rapier2D** (CCD = tünelleme yok, determinizm = seed'li tekrar üretim). Küçük prototipler → Matter.js. Offline batch render → pymunk.
- 3D gerekirse: Rapier3D veya https://github.com/jrouwe/JoltPhysics.js (npm `jolt-physics`).

### 6.2 Kırılma / parçalanma (kırılma içeriğinin kalbi)
- **three-pinata**: https://github.com/dgreenheck/three-pinata — Voronoi fracture, impact-based yoğunlaşma, refracture, iç/dış materyal. Demo: https://www.threepinata.com/ · https://three-pinata-demo.vercel.app/
- 2D kırılma: Voronoi hücreleri + fizik gövdeleri (https://github.com/nayrrod/voronoi-fracture mantığı).
- Offline yüksek kalite: **Blender Cell Fracture + Rigid Body** — rehberler:
  https://blender.stackexchange.com/questions/238502/blender-cell-fracture-rotation ·
  https://cgiacademyhub.com/blog/rigid-body-destruccion-blender

### 6.3 Soft body / kesme (jöle, sabun, slime, köpük)
- https://github.com/ibralassaf/jelly-physics — XPBD + Neo-Hookean, SI birimler, refraksiyon.
- https://github.com/itsyaba/melon-jelly — **bıçakla kesilebilir** soft body (convex polygon clipping + barycentric embedding).
- https://mango-jelly-simulator.netlify.app/ — WebGPU jöle + bıçak aracı.
- Kesme sesi/görüntüsü hedefi: 4.6'daki ASMR kanalları.

### 6.4 Video export (kritik altyapı)
- **WebCodecs API**: https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API — canvas→VideoFrame→encoder; muxing için Mediabunny öneriliyor.
- **Mediabunny**: https://github.com/Vanilagy/mediabunny — `Output + Mp4OutputFormat + CanvasSource` ile tarayıcıda MP4; ses AAC/Opus.
- ccapture.js (sabit fps capture): https://github.com/spite/ccapture.js
- MediaRecorder (fallback, gerçek zamanlı): bounce-studio örneği.
- Offline: **ffmpeg** (https://ffmpeg.org) + pymunk/pygame frame dump — NexusBoxLab rehberindeki hazır Python pipeline: https://nexusboxlab.com/guides/satisfying-physics-videos
- Prensip: simülasyon **sabit adım (fixed timestep)** + seed → export'ta frame frame yeniden oynat; önizleme kassa bile video akıcı çıkar.

### 6.5 Ses (ASMR katmanı — "ses videonun yarısı")
- Web Audio API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- Tone.js (nota/synth): https://github.com/Tonejs/Tonejs
- Prosedürel pop/crack sentezi örneği: https://github.com/KareemHussen/VisualBall (NumPy ile ADSR + armonikler, sıfır dosya).
- Çarpışma→melodi örnekleri: WaveSpeed simulator, HypnoSim, bounce-studio ses matrisi.
- Hazır ses varlıkları: https://freesound.org (lisanslara dikkat), https://kenney.nl/assets (CC0 oyun sesleri).

### 6.6 Render / görsel stil
- 2D: Canvas2D (prototip) → **PixiJS** (binlerce sprite + bloom filtreleri): https://pixijs.com
- 3D: **three.js**: https://threejs.org (+ postprocessing bloom, neon, cam materyalleri)
- Stil hedefleri: siyah zemin + az renk + güçlü kontrast; neon halkalar; cam/mermer top shader'ları (NexusBoxLab stil listesi bölüm 1'de).

---

## 7. Viral Format Kuralları (saha verisi)

NexusBoxLab'ın kendi 45M izlenmeli hesabından çıkardığı 8 kural
([kaynak rehber](https://nexusboxlab.com/guides/satisfying-physics-videos)):

1. **2 saniyede anlaşıl** — tek resim, tek kural; karmaşa = scroll.
2. **İlk ses kancası** — ilk saniyede tatmin edici tek ses.
3. **Metin ekleme** — en iyi videoların çoğu başlıksız.
4. **Ses videonun yarısı** — her ses ekrandaki olayla eşleşsin; 2–4 ses, müzik yok.
5. **Az renk** — zemin/arena/makine sade (siyah-beyaz-gri), renk toplarda.
6. **Büyük final** — birikim (arena dolması) + tek büyük patlama sesi.
7. **20–40 saniye** — kısa birikmez, uzun sıkar.
8. **Düzenli paylaş** — saat önemsiz; süreklilik + az hashtag önemli.

Diğer araçların ortak desenleri: gerilim yayı (kaçacak/dolacak/patlayacak), sayaç/progress
göstergesi, deterministik seed, çarpışma-nota senkronu, "benim yüzüm/logom" kişiselleştirmesi.

Psikolojik arka plan (neden tutuyor): katarsis + kontrol hissi; kültürden bağımsız anlaşılırlık
([Guardian analizi](https://www.theguardian.com/wellness/2024/nov/08/hydraulic-press-youtube-videos)).

---

## 8. Kodla Üretilebilecek İçerik Matrisi (3asmr yol haritası fikirleri)

> Her satır bir "mod" — hepsi tarayıcıda simüle edilip 9:16 MP4 olarak render edilebilir.
> Zorluk: ★ kolay (2D rijit) · ★★ orta (kesme/parçalanma) · ★★★ zor (soft body/3D/akışkan)

| # | Format | Mekanik | Teknik | Zorluk | Referans |
|---|---|---|---|---|---|
| 1 | C-Press / Big Press / Quad | Ram(ler) top ezer → top kopyalanır → arena patlar | Rapier2D + kinematik ram | ★ | NexusBoxLab machines |
| 2 | Hook Crush / Corner Hooks / Beat Arms | Dönen kancalar/kollar top yakalar | Kinematik rotasyon + çarpışma eventi | ★ | NexusBoxLab |
| 3 | Revolver / Twin Sticks / Chevrons | Döner kol + sabit çubuk sıkıştırması | Constraint/kinematik | ★ | NexusBoxLab |
| 4 | **Shredder** | İki dişli mili arasında öğütme; nesne parçalanır | Voronoi split + dişli kinematiği | ★★ | TheGratefulShredd, Hydraulic Shredder |
| 5 | **Reverse Shredder** | Parçalanmanın tersine sarımı | Deterministik sim kaydı + ters oynatma | ★ | Reverse Shredder kanalı |
| 6 | Tekerlek ezmesi | Dev lastik sırayla nesnelerin üstünden geçer | Rijit + squash animasyonu | ★ | Crushed In Seconds |
| 7 | Tren tekeri | Rayda nesne, dev çelik teker | Rijit + kırılma | ★ | Train Experiments |
| 8 | Jaw crusher (kaya kırıcı) | İki çene arasında kaya parçalanması | Voronoi + sıkıştırma | ★★ | rockcrushing786 |
| 9 | Wrecking ball / sarkaç bıçak | Sarkaç kuleyi/nesneleri yıkar | Constraint zinciri + fracture | ★★ | Teardown, domino kanalları |
| 10 | **Cam kırma (shatter)** | Top/mermi cama çarpar → çatlak yayılır → parçalar | Voronoi impact fracture + slow-mo | ★★ | three-pinata, Slow Mo Guys, Smash Hit |
| 11 | **Sıcak bıçak / akkor top** | Kızgın nesne bloğu eriterek geçer | Isı alanı + erime maskesi + duman parçacıkları | ★★ | MrGear, carsandwater |
| 12 | Lazer kesme/temizleme | Lazer çizgisi yüzeyi yakar/temizler | Maske/boyama + glow | ★ | Lazer temizleme genre |
| 13 | Vakum / kara delik | Nesneler merkeze emilir, büzüşür | Merkez kuvvet alanı + scale | ★ | Vacuum Lab |
| 14 | Dondur-kır (sıvı azot) | Donan nesne tek darbede tuzla buz | Durum değişimi + fracture | ★★ | HPC sıvı azot videoları |
| 15 | **Jöle/slime kesme-ezme** | Soft body çekilir, kesilir, yayılır | XPBD tet mesh + bıçak clipping | ★★★ | jelly-physics, melon-jelly |
| 16 | **Sabun kesme** | Küp sabun katman katman dilimlenir, küpler dökülür | Grid bölme + rijit küpler + crunch sesi | ★★ | Soap Cutting oyunu, ASMR kanalları |
| 17 | Kinetik kum dilimleme | Kum bloğu kesilir, kesit dağılır | Parçacık + kesme | ★★★ | Satisfying Cutting ASMR |
| 18 | Floral foam / chalk ezme | Gözenekli blok elde ezilir, toz çıkar | Parçacık + kırılma + toz | ★★ | unplainjaneasmr, cherrycrushesasmr |
| 19 | Sıcak tel ile köpük kesme | Tel köpüğü pürüzsüz dilimler | SDF erime + kesit | ★★ | Foam Cutter ASMR |
| 20 | **Domino zinciri** | Renkli dominolar spiral/şekil devirir | Rijit zincir + kamera takibi | ★ | Domino Physics Lab (CGI kanıtı) |
| 21 | **Marble race** | Bayraklı bilyeler engelli parkurda yarışır/elenir | Fizik + eleme mantığı + yorum/sayaç | ★ | Crazy Marble Race, Jelle's |
| 22 | Ring escape / multiply | Top halkadan kaçar, halka kırılır, toplar çoğalır | Segment halka + spawn kuralı | ★ | ViralBalls, HypnoSim, VisualBall |
| 23 | Paint / pixel battle | İki takım alanı boyar, %60'a ilk ulaşan kazanır | Çarpışma→hücre boyama | ★ | BBounce, HypnoSim |
| 24 | Müzikli sekme (nota top) | Her sekme melodinin sıradaki notası | Web Audio + fizik eventi | ★ | WaveSpeed, BallPhysicsEngine |
| 25 | Plinko / pachinko | Çivi tahtasından düşen top ×10 slota düşer | Rijit + skor | ★ | HypnoSim |
| 26 | Merge / fruit merge | Nesneler birleşip büyür | Çarpışma→merge kuralı | ★ | Vidirexa Fruit Merge |
| 27 | Ball duel / sword duel | Dönen kılıçlı toplar düellosu | Kinematik kılıç + HP | ★ | BBounce Ball Duel, HypnoSim |
| 28 | **Liquid Press** | Pres sıvıyı sıkıştırır, fıskiye gibi patlar | SPH / parçacık akışkan | ★★★ | Vidirexa Liquid Press, Algodoo SPH |
| 29 | Kum/element sandbox'ı | Kum-su-ateş-asit etkileşimleri | Falling-sand CA (WASM) | ★★ | sandspiel, Powder Toy |
| 30 | 3D pres / voxel yıkım | Gerçekçi 3D nesne ezme, voxel kırma | three.js + Rapier3D/Jolt + fracture | ★★★ | Teardown, BeamNG |
| 31 | Kişisel ezme | Kullanıcı fotoğrafı/logosu toplarda | Texture mapping | ★ | NexusBoxLab "crush your friends" |
| 32 | AI destekli varyantlar | Prompt'tan doku/sahne üretimi | Harici AI video API'leri | ★★★ | ASMRIFY, ERL Engineering |

**Ortak sistem gereksinimleri (hepsinde aynı altyapı):**
deterministik fizik (seed) · stiller (top/ram/arena renk & materyal) · efekt paketi (konfeti,
kıvılcım, şok dalgası) · ses paketi (pop, crack, cam, mantar) · sayaç/başlık overlay ·
9:16 frame-by-frame MP4 export · galeri/paylaşım linki.

---

## 9. Trend ve Topluluk Takibi (sürekli izlenecek kaynaklar)

| Kaynak | Link |
|---|---|
| r/oddlysatisfying (12M+ üye) | https://www.reddit.com/r/oddlysatisfying/ |
| r/oddlysatisfyinggaming | https://www.reddit.com/r/oddlysatisfyinggaming/ |
| r/ASMR | https://www.reddit.com/r/ASMR/ |
| r/perfectfit | https://www.reddit.com/r/perfectfit/ |
| TikTok: makineyle ezme keşfet | https://www.tiktok.com/discover/satisfying-crushing-videos-with-machine |
| TikTok: Algodoo marble race keşfet | https://www.tiktok.com/discover/bfb-marble-race-algodoo |
| TikTok: chalk/foam keşfet | https://www.tiktok.com/discover/chalk-on-eva-foam |
| YouTube resmi trend raporu (pres genre'nin 10. yılı) | https://blog.youtube/culture-and-trends/hydraulic-press/ |
| Guardian: neden izliyoruz (psikoloji) | https://www.theguardian.com/wellness/2024/nov/08/hydraulic-press-youtube-videos |
| SocialBlade (kanal büyüme takibi) | https://socialblade.com/youtube/channel/UCKzcixdEG8TmC2FKNhdVRPQ |
| NexusBoxLab galeri (kullanıcı ne üretiyor?) | https://nexusboxlab.com/gallery |

---

## 10. Önerilen Yol Haritası

**Faz 1 — MVP (2D, tarayıcı):** TypeScript + Rapier2D (veya hızlı başlangıç için Matter.js)
+ Canvas/PixiJS + Web Audio pop sentezi + Mediabunny ile 9:16 MP4 export.
İlk 3 mod: **C-Press, Hook Crush, Shredder** (bölüm 8: #1, #2, #4).
Deterministik seed + sabit timestep en baştan (export kalitesinin temeli).

**Faz 2 — Stil ve çeşitlilik:** arena şekilleri, top/ram stilleri, efekt ve ses paketleri,
sayaç/başlık, seed arama ("Find Simulation"), galeri + paylaşım linki.
Yeni modlar: ring escape, marble race, cam kırma, domino, paint battle.

**Faz 3 — İleri fizik:** three.js + Rapier3D/Jolt + three-pinata ile 3D kırılma;
XPBD soft body (jöle/sabun/slime kesme); falling-sand/SPH akışkan modları.

**Faz 4 — Ürünleşme:** kişiselleştirme (foto/logo), batch render + içerik takvimi,
kredi/abonelik modeli, filigran, kendi TikTok/Shorts hesaplarımızla dağıtım.

**Hukuki not:** Formatlar ve fizik mekanikleri kopyalanabilir (fikir telif konusu değildir);
ancak başkalarının video/görsel/ses varlıkları, marka adları ve logoları kullanılamaz.
Tüm render'lar kendi simülasyonumuz ve kendi/lisanslı ses varlıklarımızla üretilmeli.
Gerçek çekim kanalları yalnızca **görsel/işitsel referans** olarak kullanılmalı.

---

*Bu doküman canlı araştırma sonuçlarına dayanır (Aralık 2026). Abone/izlenme sayıları
kaynak tarihindeki değerlerdir. Yeni rakip/kanal buldukça bu dosya güncellenmelidir.*
