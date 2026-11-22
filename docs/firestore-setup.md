# Firebase kurallarını yayımlama

1. Firebase Console'da `Firebase projen` → Firestore Database → Rules bölümünü aç.
2. Mevcut yayımlanmış kuralların kopyasını sakla.
3. Editörün tamamını proje kökündeki `firestore.rules` içeriğiyle değiştir. Kod bloğu işaretlerini yapıştırma.
4. Publish düğmesine bas. Uygulamada **Şimdi eşitle** seçeneğini kullan.

Yerel dosya Firebase'deki kuralları otomatik yayımlamaz. 22 Kasım 2026'da Console'daki yayımlanmış kurallar bu dosyayla birebir aynıydı; dosyayı değiştirirsen yukarıdaki adımlarla yeniden yayımla. Eski kurallar yeni alt koleksiyonlara izin vermiyorsa aktarım bekler; cihazdaki kayıt silinmez.

## Veri modeli

- `users/{uid}`: sahibinin özel profili, elle girilmiş rekorlar ve hesaplanmış özetler.
- `users/{uid}/workouts/{id}`: set/raunt detaylı antrenmanlar. Silme, diğer cihazlara ulaşması için `deleted: true` olarak tutulur.
- `users/{uid}/programs/{id}`: kişisel programlar; silmeler aynı yöntemle iletilir.
- `leaderboard/{uid}`: yalnızca görünen ad ve izin verilen beş sayısal rekor. Alanlar ASCII anahtarlıdır; ekranda Türkçe adlar gösterilir.

Profil özeti ve sıralama aynı atomik işlemle güncellenir. Antrenman belgeleri önce ayrı, tekrar denenebilir işlemlerle aktarılır. Paylaşımı kapatma sunucu onayı ister ve açık belgeyi aynı işlemde siler. Arka plan aktarımı paylaşımı yeniden açamaz. Eski `isPublic` tercihi korunur.

Kurallar başkasının özel belgelerine ve oturumsuz erişime izin vermez. Sıralama kullanıcı beyanıdır; bir ağırlığın gerçekten kaldırıldığını doğrulamaz. Eski hesapların sıralama alanları güncel sürümle ilk başarılı eşitlemelerinde yenilenir.

## Doğrulama

`npm test` yerel kayıt ve senkronizasyon mantığını sahte depolama/Firestore ile sınar. Güvenlik kurallarının veya gerçek cihazın yerine geçmez. Bu ortamda Java başlatılamadığı için Firestore emülatör testi çalıştırılamadı.

Yayımladıktan sonra iki test hesabıyla doğrula:

1. A kendi profilini, programını ve antrenmanını okuyup yazabilmeli; B bunlara erişememeli.
2. Oturumsuz erişim ve B'nin A adına yazması reddedilmeli.
3. A paylaşımı açınca B sadece adı ve beş izinli rekoru görebilmeli.
4. E-posta, boy, kilo, ek alan veya bilinmeyen rekor alanı sıralama belgesine yazılamamalı.
5. A paylaşımı kapatınca açık belge silinmeli; sonraki antrenman bunu yeniden açmamalı.
6. Çevrimdışı kayıt yapıp bağlanınca tek belge oluşmalı; başka cihazda aynı hesapla açılabilmeli.
7. Antrenman silme eşitlemeden sonra diğer cihazın geçmişinden ve toplamlarından kaldırılmalı.
