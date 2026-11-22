# Çalışma düzeni ve geri dönüş

İlk giriş internet gerektirir. Oturumu bu cihazda açık olan kullanıcı antrenman, geçmiş, profil ve özel program işlemlerini internetsiz yapabilir. Kayıt önce cihazda, hesaba ayrılmış alana yazılır; aynı yazmada buluta aktarım kuyruğuna eklenir. Android/iOS SQLite, web AsyncStorage kullanır. Çıkış geçmişi silmez. İnternet geri gelince aktarım birkaç saniye içinde kendiliğinden başlar (expo-network). Ayrıca uygulama açıkken bekleyen iş varsa düzenli yeniden denenir; ön plana gelmek veya **Şimdi eşitle** seçmek de aktarımı tetikler. Uygulama tamamen kapalıyken aktarım yapılmaz.

Antrenman taslağı sadece cihazdadır. Sayaç arka plana geçince duraklar; geçişlerde ve yaklaşık 10 saniyede bir kontrol noktası alınır. Ani kapanışta son birkaç saniye kaybolabilir. Tamamlanmış antrenman sabit kimlikle kaydedilir; tekrar denemek ikinci kayıt üretmez.

Süreli hareketlerde raunt süresi, kuvvet hareketlerinde her setin sonunda girilen tekrar ve ağırlık tutulur; tekrar alanı boş bırakılan set kaydedilmez. Geçmişte özel programlar ve set detayları görünür. Her tamamlanmış antrenman 200 puandır; toplam ağırlık tekrar × kg toplamıdır. Silme toplamları yeniden hesaplar; elle girilmiş/eski buluttan taşınmış rekorları silmez. Profilde elle girilen rekor, o hareket için daha önceki antrenmanların yerine geçer; 0 rekoru kaldırır.

Sıralama ve paylaşım tercihini değiştirme internet ister. Çevrimdışı sıralama son kopyanın tarihini gösterir. Uygulama hatırlatıcı kurmaz; açılışta eski sürümlerin kurduğu günlük hatırlatıcıyı iptal eder. Tema cihazda saklanır.

## Eski veriler

Eski kişisel programlar hesap kimlikli anahtardan alınır. Eski ortak geçmiş otomatik atanmaz: İstatistikler ekranında sana ait olduğunu onaylayarak aktarabilirsin. Eski kopya silinmez. Eski bulut PR'ları elle girilmiş rekor gibi korunur. Detay kaydı bulunmayan antrenman veya tekrar sayısı uydurulmaz. Eski özetler `legacyStats` alanında arşivlenir; yeni toplamlar gerçek antrenmanlardan hesaplanır.

Uygulamayı kaldırmadan önce aktarım hatası/bekleyen işlem olmadığını kontrol et. Taslaklar ve aktarılmamış kayıtlar yalnızca cihazdadır.

## Beğenmezsen geri dönme

Git ile geri dönüş (2026-11-22 sonrası önerilen yol): `yedek/inceleme-oncesi-2026-11-22` dalı, düzeltmelerden önceki çalışma ağacının tamamını içerir. Bu dala geçmek için `git switch yedek/inceleme-oncesi-2026-11-22`, ardından `npm ci`.

Aşağıdaki eski yedek, çevrimdışı çalışmadan önceki duruma döner.

Değişikliklerden önceki 85 dosyanın doğrulanmış kopyası `.expo/checkpoints/before-offline-2026-10-31/files` altında. Kaydedilmemiş çalışma dosyalarını da kapsar; `node_modules`, Git geçmişi ve telefon veritabanı dahil değildir. Yerel yapılandırma içerdiğinden yedeği herkese açık paylaşma.

Proje klasöründe yalnızca kontrol:

```powershell
node scripts/restore-checkpoint.cjs
```

Gerçekten dönmek istediğinde geliştirme sunucusunu durdur:

```powershell
node scripts/restore-checkpoint.cjs --apply
npm ci
npx expo start --clear
```

Araç yedek bütünlüğünü doğrular; bu çalışma sonrasında ayrıca düzenlenmiş dosyaların üzerine yazmayı reddeder. Önce mevcut dosyaları `.expo/checkpoints/before-restore-...` altına yedekler. Ardından eski dosyaları geri koyar; sadece bu çalışmada eklenmiş ve değişmemiş dosyaları kaldırır. Bilinmeyen yeni dosyaları silmez. Bu çalışmada yalnızca önizlemesi yapıldı; geri dönüş uygulanmadı.

Telefon verileri ve Firebase bu işlemle geri alınmaz. Yeni SQLite kayıtları korunur ancak eski uygulama bunları göstermeyebilir. Gerekirse önceki güvenli Firebase kurallarını Console'da ayrıca yayımla; süreli herkese açık kurallara dönme.

## Kontroller ve sınırlar

- `npm test`: çift kayıt, hesap ayrımı, depolama/bağlantı hatası, aktarım sırasında değişiklik, gizlilik, eski veri aktarımı, sayaç ve doğrulama.
- `npm run lint`: aktif uygulama klasörlerinin tamamı.
- Proje JavaScript'e çevrildi; `typecheck` betiği ve `tsconfig.json` kaldırıldı. Tipler JSDoc ile belgelenir.
- Android ve web üretim paketleri oluşturuldu. Fiziksel cihazda bildirim izni, uçak modu, çıkış/giriş ve zorla kapatma ayrıca denenmeli.
- Firebase kuralları yayımlı (22 Kasım 2026'da Console ile aynı olduğu doğrulandı). Emülatör testi yapılmadı; `docs/firestore-setup.md` içindeki iki hesaplı kontrol listesini kullan.
- İki cihazda aynı profil/program aynı anda düzenlenirse son aktarım kazanır. Antrenmanlar ayrı kimlikle korunur; özetler eşitlemede hesaplanır.
- Tüm hesap verisi tek yerel belge olarak saklanır ve bulut geçmişi eşitlemede okunur. Çok büyük geçmişler için sayfalama/artımlı eşitleme sonraki ölçeklendirme işidir.
- Uygulama içinden hesap silme, Excel/PDF dışa aktarma ve rekorların gerçekliğini doğrulama henüz yok; yardım ekranı bunları mevcutmuş gibi göstermiyor.
