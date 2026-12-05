# 01 — Blender kesme / parçalama araçları (GitHub taraması)

> Tarih: 2026-12-05 · Görev: açık kaynak kesme, mesh parçalama, Geometry Nodes, rigid body araçları.
> Yöntem: GitHub Search API (repo araması) + web araştırması. Yıldız sayısı yazıldığı andadır.

## 1. Doğrudan kesme / dilimleme eklentileri

| Repo | ★ | Ne yapıyor |
| --- | --- | --- |
| [vkalyvayut-roboty-a-ne-chelovek/slice-object-blender-addon](https://github.com/vkalyvayut-roboty-a-ne-chelovek/slice-object-blender-addon) | 6 | Nesneyi düzlemle dilimleyen eklenti |
| [Neltulz/Neltulz_Symmetry](https://github.com/Neltulz/Neltulz_Symmetry) | 6 | Nesneyi kesme + simetri aynalama |
| [jmobley0429/chunk_slicer](https://github.com/jmobley0429/chunk_slicer) | 5 | Parça parça dilimleyici |
| [njanakiev/sliced-wave-addon](https://github.com/njanakiev/sliced-wave-addon) | 4 | Kesilmiş dalga heykeli üretimi |
| [emrgncr/blender_slicer_addon](https://github.com/emrgncr/blender_slicer_addon) | 3 | Basit dilimleyici |
| [haseebahmed295/Multi-Mesh-Slicer](https://github.com/haseebahmed295/Multi-Mesh-Slicer) | 2 | Birden çok mesh'i bounding box ile keser |
| [squarednob/fracture_cell](https://github.com/squarednob/fracture_cell) | 9 | Cell Fracture eklentisinin (hücre kırma) geliştirme çatalı |

## 2. Yıkım / rigid body

| Repo | ★ | Lisans | Son güncelleme | Not |
| --- | --- | --- | --- | --- |
| [KaiKostack/bullet-constraints-builder](https://github.com/KaiKostack/bullet-constraints-builder) | 185 | **GPL-2.0** | 2026-11-25 | Rigid body'leri fiziksel bağlantıyla birleştiren/tutan eklenti (BCB) — yıkım kurulumları için en olgun açık kaynak |
| [hanoixan/Smashing](https://github.com/hanoixan/Smashing) | 4 | **yok** | 2026-10-06 | Rigid body yıkım eklentisi — lisans yok = kullanıma almadan önce sor |
| [excifroge/H-Style-RBD-Nodes](https://github.com/excifroge/H-Style-RBD-Nodes) | 2 | — | — | Geometry Nodes ile rigid body yıkım (kırma, bake, FBX export) |
| [bmpq/structura](https://github.com/bmpq/structura) | 2 | — | — | Temas noktalarında rigid body bağlama |

## 3. Hazır "satisfying kesme" projesi → **YOK (fırsat)**

`blender asmr satisfying`, `blender geometry nodes cut slice`, `blender knife animation cut`
aramalarının **hepsi boş** döndü; `blender cutting simulation`/`blender cut food` sonuçları alakasız.
Yani: bu formatta (tek komutla gıda kesme videosu) hazır, olgun, açık kaynak bir proje **yok**.
Mevcut her şey ya tek amaçlı eklentiler ya da öğrenme amaçlı küçük sahneler. → Kendi üretim
şablonumuzu yazmamız doğru karar.

## 4. Kanıtlanmış kesme teknikleri (araştırma notları)

1. **Boolean cutter + rigid body (klasik yöntem)** — İnce kesici kutuları birleştirip hedef mesh'ten
   `Boolean → Difference` ile çıkar; parçalar rigid body ile kayıp ayrılır (Gleb Alexandrov yöntemi;
   [Vice/Blender Game özeti](https://www.vice.com/en/article/learn-how-to-create-digital-destruction-in-blender-tutorial/)).
2. **İki parça + Fix constraint** — Nesneyi önceden iki parçaya böl, aralarına `Rigid Body Constraint →
   Fix` koy, `Breakable` eşiğiyle çarpışmada patlat
   ([Blender Artists](https://blenderartists.org/t/how-to-split-object-in-half-and-animate-it-falling/1258951)).
3. **İlerleyen kesim** — Animasyonlu kesici düzlem (boolean cutter'ı X'te kaydır) + dilimlerin
   render-görünürlüğünü keyframe'le; yumuşak malzeme bükülmesi için armature
   ([Stack Exchange](https://blender.stackexchange.com/questions/336246/how-can-i-create-a-knife-cutting-slices-animation)).
4. **Mesh hazırlığı (başarısız kesimlerin %90'ı buradan)** — Scale uygula (Ctrl+A), mesh'i **manifold/
   su geçirmez** tut, boolean sonrası `Non-Manifold` kontrolü, `Merge by Distance` ile çift vertex
   temizle, normaller dışarı baksın; cutter da kapalı ve iç yüzeysiz olmalı
   ([nasıl yapılır rehberi](https://howtosolveanything.com/blender-how-to-cut-mesh-into-pieces/)).
5. **Hücre kırma (Cell Fracture)** — Resmi `blender/blender-addons` deposunda bu adla bir eklenti
   artık görünmüyor (depo son güncelleme 2025-06); `extensions.blender.org` uzantı platformundan
   doğrulanacak. Alternatif: yukarıdaki `fracture_cell` çatalı veya boolean grid.

## 5. Sonuç — prototip için seçilen yaklaşım

- **Kesim:** prosedürel katmanlı gıda nesnesi (bizim Remotion `foods.ts` mantığının bpy karşılığı:
  iç içe ellipsoidler/kabuk-iç renk katmanları) + animasyonlu boolean kesici ızgara.
- **Parçalar:** boolean sonrası ayrılmış dilimler → `Rigid Body` (active) + zemin passive.
- **Bıçak:** prosedürel mesh (sap + kolar), yukarıdan aşağı inen keyframe hareketi; kesim
  anında parçaları serbest bırak.
- Yıkımda gerekirse `bullet-constraints-builder` (GPL-2.0) devreye girer.
