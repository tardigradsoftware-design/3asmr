# KARARLAR — verilen kararlar ve gerekçeleri

> Bir kararı değiştirmeden önce burayı oku. "Neden böyle yapılmış?" sorusunun cevabı burada.
> Yeni karar → yeni satır; eski karar geçersizse üstü çizilir, silinmez.

| # | Karar | Gerekçe | Tarih |
| --- | --- | --- | --- |
| 1 | Yayın **sadece GitHub Pages**, Cloudflare yok | Cloudflare sandbox'tan erişilemedi + kullanıcı reddetti | 2026-12-03 |
| 2 | **Tek dosyalık HTML** stüdyo (kurulum yok) | Kullanıcı kurulum yapmadan tarayıcıda açmak istiyor | 2026-12-03 |
| 3 | **Gerçek CC0 fotogrametri** taramalar (procedural değil) | Kullanıcı gerçek 3D tarama istedi; `videoNumber`'a göre görsel değişiyor | 2026-12-03 |
| 4 | **Sekmeli / mobil öncelikli** UI | Tüm alanlar görünür kalacak ama kaydırma yorucu olmayacak | 2026-12-04 |
| 5 | **Önde hızlı teaser hook**, varsayılan kapanış ekranı **yok** | Kullanıcı tercihi; ekstra efektler toggle'lı | 2026-12-04 |
| 6 | **CFR dışa aktarma**, MediaRecorder sadece fallback | MediaRecorder VFR üretip takılma yapıyor | 2026-12-04 |
| 7 | **F-Droid / APK ertelendi** | F-Droid: gerçek yerel uygulama + Gradle + saf FOSS bağımlılık + ≥3 ay geliştirme geçmişi + haftalarca inceleme; "siteyi saran boş kabuk" kabul edilmiyor. Stüdyo 57 MB → APK indirme pratik değil. Önce PWA manifest, gerekirse kendi imzalı APK → GitHub Releases | 2026-12-05 |
| 8 | **Planlı paylaşım**: YouTube native `publishAt`, Instagram kendi kuyruğu | IG Graph API'de `publish_at` yok, container 24 saatte expire | 2026-12-04 |
| 9 | **Cevapsız iş yapılmaz**: önce plan, sonra onay, sonra tek adım | Kullanıcı açıkça istedi (onaysız merge denemesi krizi) | 2026-12-05 |
| 10 | **Her cevap sesli** (`audio/*.mp3` + `present_file`) | Kullanıcının gözlüğü yanında değil | 2026-12-04 |
| 11 | **Hafıza depoda**: `AGENTS.md` + `docs/DURUM.md` + `docs/KARARLAR.md` | Sohbet/model değişse de devam edilebilsin; Notion ikincil ayna | 2026-12-05 |
| 12 | **Kurulabilirlik önce PWA**, sonra kendi imzalı APK | Mağaza onayı yok, aynı kod tabanı; APK gerçekten gerekiyorsa WebView kabuğu yeter (F-Droid ana deposu şartları ağır) | 2026-12-05 |
| 13 | **APK, GitHub Actions'ta derlenir** (yerelde değil) | Sandbox'ta Android SDK/JDK yok; ayrıca imza anahtarı secret'ta kalır | 2026-12-05 |
| 14 | **`scans/*` cache-first, HTML network-first** | 54 MB tarama değişmez → tekrar indirmenin anlamı yok; HTML ise her zaman taze kalmalı | 2026-12-05 |
