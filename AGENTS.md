# AGENTS.md — her yapay zekâ asistanı önce bunu okur

> Bu dosya **evrensel devir dosyasıdır**. Hangi sohbet, hangi model, hangi araç olursa olsun:
> bu repoya gelen asistan **1) bu dosyayı, 2) `docs/DURUM.md` dosyasını** okur ve işe oradan devam eder.
> Kullanıcı tek cümle yazar: *"AGENTS.md ve docs/DURUM.md oku, devam et."* — başka bağlam gerekmez.

## 0. Zorunlu davranış kuralları (kullanıcı talimatı — pazarlık konusu değil)

1. **Her cevap ses dosyası olarak verilir.** Kullanıcının gözlüğü yanında değil, uzun yazı okuyamıyor.
   - Türkçe metni sese çevir → `audio/YYYY-MM-DD-<konu>.mp3`
   - Dosyayı `present_file` ile aç. Yazılı metin en fazla 2–3 satır özet olur.
   - Ses sentezi yoksa: metni kısa tut, sesin neden verilemediğini tek satırda söyle.
2. **ASLA plansız iş yapma.** Önce planı maddeler hâlinde yaz, onay al, sonra **tek adım** uygula.
   Onay gelmeden merge/push/yayın/veri silme yok.
3. **Takılırsan hemen söyle.** Aynı komutu tekrar tekrar denemek yasak (bu hatayı bir kez yaptı: GitHub
   TLS kesintisinde ~1 saat boşa denendi). 2–3 başarısız denemeden sonra dur, durumu kullanıcıya söyle.
4. **Kullanıcıya manuel adım yükleme.** Merge, deploy, dosya düzenleme, PR açma → asistan yapar.
5. **Uzun cevap yok.** Kısa, net, sesli.
6. **Hafıza sürekli güncel tutulur.** Her tur sonunda `docs/DURUM.md` güncellenir (biten iş, karar, sıradaki adım).
7. **Depoya erişim kesilirse / hata olursa** aynı içerik **Notion**'a yazılır ve linki kullanıcıya verilir
   (bkz. `docs/DURUM.md` → "Notion aynası").

## 1. Proje tek satırda

`RainbowASMR001` — tarayıcıda çalışan, tek dosyalık **3D ASMR kesme stüdyosu** (Remotion + React Three
Fiber); gerçek CC0 fotogrametri gıda taramaları, dikey 9:16 kısa video üretir, GitHub Pages'te yayında.

Canlı site: **https://tardigradsoftware-design.github.io/3asmr/**

## 2. Hızlı komutlar

```bash
cd template
npm ci
npm run typecheck        # tsc --noEmit
npm run build:html       # → RainbowASMR001-Studio.html (tek dosya, ~1.1 MB)
npm run build:pages      # → template/dist-pages/ (index.html + assets/ + scans/ 54 MB)
npm run publish -- --plan out/publish-plan.json --dry-run
```

## 3. Okuma sırası

| Dosya | İçerik |
| --- | --- |
| `docs/DURUM.md` | **Asıl hafıza**: ne bitti, ne karar verildi, sıradaki iş, bilinen tuzaklar |
| `docs/KARARLAR.md` | Verilen kararlar ve gerekçeleri (reddedilen yollar dahil) |
| `SKILL.md` | Video fikri üretme akışı (10 fikir → süre/tema → render) |
| `references/*.md` | Referans analizi, fikir bankası, özelleştirme, render+QA |
| `README.md` | Kurulum, yayın, planlı paylaşım |
