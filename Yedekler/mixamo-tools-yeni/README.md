# Mixamo egzersiz klipleri

`assets/exercises/mx_*.webp` dosyaları Mixamo'dan indirilen karakter (`Karakter.fbx`, T-pose, With Skin)
ve Mixamo animasyonlarıyla Blender'da render edildi. FBX kaynakları depoda değil; yedekleri
`Claude outputs/animasyon-yedek/Animasyonlar/` klasöründe.

Uygulamada yalnızca açıklamasına uyan bir Mixamo animasyonu olan hareketler bulunur.
Eşleme `data/exerciseClips.js` içindeki `CLIP_BY_NAME` tablosundadır.

| Klip | Mixamo animasyonu | Hareketler |
| --- | --- | --- |
| guard | Idle (boks gardı) | Duruş ve Gard |
| step_fb | Medium Step Forward + Step Backward | İleri–Geri Adım, İleri–Geri Denge |
| step_lr | Short Left Side Step + Short Right Side Step | Sağa–Sola Adım |
| step_4 | İleri + geri + sol + sağ adım | Dört Yön, Adım ve Gard |
| jab | Lead Jab | Jab ve Garda Dönüş, Jab · Mesafe |
| step_jab | İleri adım + Lead Jab + geri adım | Mesafeyi Jab ile Kur |
| double_jab | Lead Jab x2 + geri/ileri adım | Çift Jab |
| jab_cross | Jab Cross | Jab–Direkt, Jab–Direkt · Denge |
| jab_cross_out | Jab Cross + geri/ileri adım | Jab–Direkt ve Çıkış |
| double_jab_cross | Lead Jab + Jab Cross | Çift Jab–Direkt |
| combo_side | Jab Cross + yan adımlar | Kombinasyon ve Yan Adım |
| punch_combo | Punch Combo | Gölge boksu ve teknik rauntlar |
| shadow_controlled | Jab Cross + ileri/geri adım | Kontrollü Gölge Boksu |
| punching_bag | Punching Bag | Ağır Çuval · Kontrollü Raunt |
| jogging | Jogging | Hafif Koşu / Yürüyüş |
| walking | Walking | Tempolu Yürüyüş / Sabit Bisiklet |
| jump_rope | Jumping Rope | Rahat / Ritmik İp Atlama |

## Yeniden üretmek

Gereken: Python 3.13 + `pip install bpy` (başsız Blender 5.x), ffmpeg (libwebp).

```bash
FBX_DIR=Animasyonlar CHAR_FBX=Animasyonlar/Karakter.fbx bash tools/mixamo/batch.sh
```

- `render_clip.py`: karakteri ve animasyonları içe alır (farklı kemik öneklerini `mixamorig:`/`mixamorig1:` eşler),
  `+` ile verilen animasyonları arka arkaya bağlar, ortografik kamerayla şeffaf 420x350 kareler üretir (Cycles, CPU).
- `encode.sh`: kareleri döngüsel animasyonlu WebP'ye ve ortadaki kareyi poster WebP'ye çevirir.

Mixamo animasyonları Adobe'nin Mixamo kullanım koşullarına tabidir (ticari projelerde kullanım serbest,
ham animasyon dosyalarının tek başına yeniden dağıtımı değil).
