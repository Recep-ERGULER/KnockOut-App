# Çevrimdışı çalışma ve geri dönüş

İlk giriş internet gerektirir. Oturumu bu cihazda açık olan kullanıcı antrenman, geçmiş, profil ve özel program işlemlerini internetsiz yapabilir. Kayıt önce cihazda, hesaba ayrılmış alana yazılır; aynı yazmada buluta aktarım kuyruğuna eklenir. Android/iOS SQLite, web AsyncStorage kullanır. Çıkış geçmişi silmez. İnternet geri gelince aktarım birkaç saniye içinde kendiliğinden başlar (expo-network). Ayrıca uygulama açıkken bekleyen iş varsa düzenli yeniden denenir; ön plana gelmek veya **Şimdi eşitle** seçmek de aktarımı tetikler. Uygulama tamamen kapalıyken aktarım yapılmaz.

Antrenman taslağı sadece cihazdadır. Sayaç arka plana geçince duraklar; geçişlerde ve yaklaşık 10 saniyede bir kontrol noktası alınır. Ani kapanışta son birkaç saniye kaybolabilir. Tamamlanmış antrenman sabit kimlikle kaydedilir; tekrar denemek ikinci kayıt üretmez.

Süreli hareketlerde raunt süresi, kuvvet hareketlerinde her setin sonunda girilen tekrar ve ağırlık tutulur; tekrar alanı boş bırakılan set kaydedilmez. Geçmişte özel programlar ve set detayları görünür. Her tamamlanmış antrenman 200 puandır; toplam ağırlık tekrar × kg toplamıdır. Silme toplamları yeniden hesaplar; elle girilmiş/eski buluttan taşınmış rekorları silmez. Profilde elle girilen rekor, o hareket için daha önceki antrenmanların yerine geçer; 0 rekoru kaldırır.

Sıralama ve paylaşım tercihini değiştirme internet ister. Çevrimdışı sıralama son kopyanın tarihini gösterir. Uygulama hatırlatıcı kurmaz; açılışta eski sürümlerin kurduğu günlük hatırlatıcıyı iptal eder. Tema cihazda saklanır.

## Eski veriler

Eski kişisel programlar hesap kimlikli anahtardan alınır. Eski ortak geçmiş otomatik atanmaz: İstatistikler ekranında sana ait olduğunu onaylayarak aktarabilirsin. Eski kopya silinmez. Eski bulut PR'ları elle girilmiş rekor gibi korunur. Detay kaydı bulunmayan antrenman veya tekrar sayısı uydurulmaz. Eski özetler `legacyStats` alanında arşivlenir; yeni toplamlar gerçek antrenmanlardan hesaplanır.

Uygulamayı kaldırmadan önce aktarım hatası/bekleyen işlem olmadığını kontrol et. Taslaklar ve aktarılmamış kayıtlar yalnızca cihazdadır.

## Geri dönme

Güncel uygulama `main` dalındadır. 22 Kasım 2026'daki düzeltmelerden önceki hâl `db59624` commit'indedir ("Yedek: düzeltmeler öncesi çalışma ağacının tam durumu").

Eski hâli denemek için o commit'ten yerel bir dal oluştur:

```bash
git switch -c yedek/inceleme-oncesi db59624
npm ci
npx expo start --clear
```

Güncel hâle dönmek için: `git switch main`.

Telefon verileri ve Firebase bu işlemle geri alınmaz. Yeni yerel kayıtlar korunur, ancak eski sürüm bunları göstermeyebilir.

## Kontroller ve sınırlar

- `npm test`: çift kayıt, hesap ayrımı, depolama/bağlantı hatası, aktarım sırasında değişiklik, gizlilik, eski veri aktarımı, sayaç ve doğrulama.
- `npm run lint`: aktif uygulama klasörlerinin tamamı.
- Proje JavaScript'e çevrildi; `typecheck` betiği ve `tsconfig.json` kaldırıldı. Tipler JSDoc ile belgelenir.
- Android ve web üretim paketleri oluşturuldu. Fiziksel cihazda bildirim izni, uçak modu, çıkış/giriş ve zorla kapatma ayrıca denenmeli.
- Firebase kuralları yayımlı (22 Kasım 2026'da Console ile aynı olduğu doğrulandı). Emülatör testi yapılmadı; `docs/firestore-setup.md` içindeki iki hesaplı kontrol listesini kullan.
- İki cihazda aynı profil/program aynı anda düzenlenirse son aktarım kazanır. Antrenmanlar ayrı kimlikle korunur; özetler eşitlemede hesaplanır.
- Tüm hesap verisi tek yerel belge olarak saklanır ve bulut geçmişi eşitlemede okunur. Çok büyük geçmişler için sayfalama/artımlı eşitleme sonraki ölçeklendirme işidir.
- Uygulama içinden hesap silme, Excel/PDF dışa aktarma ve rekorların gerçekliğini doğrulama henüz yok; yardım ekranı bunları mevcutmuş gibi göstermiyor.
