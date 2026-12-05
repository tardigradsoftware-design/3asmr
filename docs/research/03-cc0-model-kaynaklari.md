# 03 — CC0 / ücretsiz 3D model kaynakları (gıda öncelikli)

> Tarih: 2026-12-05 · Görev: meyve, çikolata, yumurta vb. için hazır 3D model kaynakları.

## 1. Kaynak tablosu

| Kaynak | Ne var | Lisans | Not / tuzak |
| --- | --- | --- | --- |
| [Quaternius — Ultimate Food Pack](https://poly.pizza/bundle/Ultimate-Food-Pack-h3WC1gyRb4) (poly.pizza) / [OpenGameArt](https://opengameart.org/content/low-poly-food-pack) / [quaternius.com](https://quaternius.com/packs/ultimatefood.html) | **100+ gıda**: apple, egg, chocolate bar, cheese, avocado, banana, tomato, sushi, donut, bread, burger, croissant, pepper, broccoli… FBX/OBJ/**Blend** | **CC0** (sayfa metni) | İki sayfa farklı konuşuyor: FAQ "CC0", yeni lisans sayfası "yeniden satış yok" → **paket içindeki license dosyası esas** |
| [Poly Haven](https://polyhaven.com) | 521 model + 869 doku + 997 HDRI (API var) | **CC0** | Resmî Blender eklentisi ücretli; site + API ücretsiz |
| [ambientCG](https://ambientcg.com) | PBR doku, HDRI, bazı modeller | **CC0 1.0** | Ağırlıkla doku |
| [Kenney](https://kenney.nl) | Oyun asset paketleri (3D/2D/ses) | **CC0** | Kenney logosu kullanılmaz |
| [OpenGameArt](https://opengameart.org) | Topluluk yüklemeleri (Quaternius arşivi dahil) | **CC0** filtresi var | Lisans dosyayı baz al |
| [Sketchfab](https://sketchfab.com) (Downloadable + CC0 filtresi) | Dev kütüphane | Model bazlı: CC0 / CC-BY… | Yalnızca **CC0** al; BY telif ister |
| [BlendKit](https://blendermarket.com? hayır: blenderkit.com) | Model/doku/HDRI (Blender içi eklentiyle) | Royalty-Free **veya** CC0 | RF varlıkları yeniden satamazsın |
| [Blender demo files](https://www.blender.org/download/demo-files/) | Resmî demo sahneler + Human Base Meshes (CC0) | Dosya bazlı (CC0/CC-BY/CC-BY-SA) | Her dosyanın lisansına bak |

## 2. Kesme videosu için kritik içgörü

Düşük poli oyun modelleri (Quaternius vb.) **tek malzemeli katı gövde**dir: kesince iç yüzey
dış rengin aynısını gösterir — "içini göster" efekti (yumurta sarısı, çikolata çekirdeği) **yok**.
İki yol:

1. **Prosedürel katmanlı nesne (önerilen):** Bizim Remotion `foods.ts` mantığını bpy'a taşımak —
   iç içe ellipsoidler/kabuk (skin) + iç (inner) renk katmanları, boolean kesince doğru renk
   çıkar. Model indirmeye gerek yok; her nesne için yeniden kullanılabilir şablon → otomasyona en uygun.
2. **Hazır model + doku:** Quaternius Blend dosyaları siluet/şekil referansı veya sahne props'u
   (tabak, bıçak, masa) için; gıda gövdesi yine prosedürel.

## 3. Öneri

- **Gıda gövdesi:** prosedürel (kod) — katmanlı kesit + dürüst parçalama garantisi.
- **Sahne props / referans:** Quaternius CC0 paketi (FBX/OBJ/Blend).
- **Zemin/arka plan dokusu + HDRI:** Poly Haven CC0 API (Brunotet'in PROVENANCE.json
  lisans-kapısı fikri örnek alınabilir).
- Her indirilen paketin license dosyasını `assets/LICENSES.md` dosyasına kaydet.
