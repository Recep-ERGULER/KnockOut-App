// data/legal.js
// Gizlilik Politikası ve Kullanım Koşulları. Mağazalar ayrıca herkese açık bir bağlantı ister:
// aynı metnin web sürümleri docs/gizlilik-politikasi.html ve docs/kullanim-kosullari.html dosyalarındadır.
// Yayından önce aşağıdaki iki değeri doldur.
export const DEVELOPER_NAME = 'Recep ERGÜLER';
export const CONTACT_EMAIL = 'rreceperguler@gmail.com'; 
export const LEGAL_UPDATED = '23 Aralık 2026';

// Gizlilik politikası metni.
export const PRIVACY = {
  title: "Gizlilik Politikası",
  sections: [
    { heading: "Biz kimiz", paragraphs: [
      "Bu politika Knockout mobil uygulamasını (\"Uygulama\") kapsar. Uygulamayı geliştiren ve kişisel verilerin veri sorumlusu olan kişi: {DEVELOPER}. Bize {CONTACT} adresinden ulaşabilirsin.",
      "Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamındaki aydınlatma yükümlülüğünü de karşılar.",
    ] },
    { heading: "Hangi verileri topluyoruz", paragraphs: [
      "Hesap bilgileri: e-posta adresin ve şifren. Şifren Google Firebase tarafından şifrelenmiş olarak saklanır; biz göremeyiz. Misafir olarak devam edersen yalnızca rastgele bir kullanıcı kimliği oluşturulur.",
      "Profil bilgileri: görünen adın ve isteğe bağlı olarak boyun, kilon, yaşın, tarihli kilo kayıtların ve hedef kilon. Kütle indeksin boy ve kilondan cihazında hesaplanır, ayrıca saklanmaz.",
      "Antrenman bilgileri: antrenman geçmişin (tarih, süre, setler, tekrarlar, ağırlıklar), kişisel rekorların ve kendi oluşturduğun programlar.",
      "Tanıtım cevapları ve kişisel planın: hedefin, deneyimin, ekipmanın, dikkat etmen gereken bölgeler ve antrenman günlerin gibi cevaplar yalnızca cihazında tutulur. Hesabın açıldığında adın, boyun, kilon ve yaşın profiline aktarılır. Antrenman günlerin, ağrı veya sakatlık bölgelerin ve önerilen programlar hesabına özel bir plan olarak yalnızca bu cihazda saklanır, buluta gönderilmez; diğer cevaplar silinir. Planını ana sayfadan değiştirebilirsin.",
      "Bildirimler: liderlik tablosunda bir kullanıcıyı bildirirsen senin kullanıcı kimliğin, bildirilen kullanıcının kimliği ve görünen adı kaydedilir.",
      "Toplamadıklarımız: konum, rehber, fotoğraf, mikrofon veya reklam kimliği toplamıyoruz. Uygulamada reklam ve analiz (izleme) aracı yoktur.",
    ] },
    { heading: "Verileri neden kullanıyoruz", paragraphs: [
      "Hesabını oluşturmak, giriş yapmanı sağlamak, e-posta doğrulama ve şifre sıfırlama göndermek.",
      "Kayıtlarını buluta yedeklemek ve aynı hesapla girdiğin cihazlar arasında eşitlemek.",
      "Paylaşımı açarsan seni liderlik tablosunda göstermek.",
      "Uygulamanın güvenliğini sağlamak, kötüye kullanımı ve uygunsuz içeriği önlemek.",
      "Hukuki sebepler (KVKK m.5): sözleşmenin kurulması ve ifası, liderlik tablosunda paylaşım için açık rızan ve güvenlik için meşru menfaatimiz.",
    ] },
    { heading: "Kimlerle paylaşıyoruz", paragraphs: [
      "Liderlik tablosu: yalnızca \"Rekorlarımı Herkese Aç\" seçeneğini açarsan görünen adın ve beş sıralama hareketindeki rekorların, e-postası doğrulanmış diğer kullanıcılara görünür. Tabloya yalnızca antrenmanda kaydettiğin set ağırlıkları gider; elle girdiğin veya düzelttiğin rekorlar ve kilona göre gerçekçi olmayan değerler gönderilmez. Kilon bu kontrol için kullanılır, tabloda görünmez. E-postan, boyun, kilon, yaşın ve antrenman geçmişin paylaşılmaz. Paylaşımı istediğin zaman kapatabilirsin.",
      "Hizmet sağlayıcı: veriler Google LLC'nin Firebase hizmetlerinde (Authentication ve Cloud Firestore) saklanır. Bu nedenle verilerin yurt dışındaki sunucularda işlenebilir.",
      "Verilerini satmayız ve reklam amacıyla kimseyle paylaşmayız. Yalnızca yasal bir zorunluluk olduğunda yetkili makamlarla paylaşabiliriz.",
    ] },
    { heading: "Ne kadar saklıyoruz", paragraphs: [
      "Verilerin hesabın açık olduğu sürece saklanır.",
      "Hesabını Ayarlar > Hesap Yönetimi > Hesabımı sil ile sildiğinde buluttaki profilin, antrenmanların, programların ve liderlik kaydın hemen silinir; cihazdaki kopyası ve kişisel planın da kaldırılır.",
      "Misafir oturumunu kapattığında misafir kayıtların bulut ve cihazdan silinir.",
      "Bildirim kayıtları inceleme tamamlandıktan sonra silinir.",
    ] },
    { heading: "Hakların", paragraphs: [
      "KVKK m.11 kapsamında verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini veya silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsin.",
      "Bunların çoğunu uygulamadan kendin yapabilirsin: profilini düzenle, rekorlarını düzelt, antrenman sil, paylaşımı kapat veya hesabını sil. Diğer talepler için {CONTACT} adresine yaz; en geç 30 gün içinde yanıtlarız.",
    ] },
    { heading: "Güvenlik", paragraphs: [
      "Veriler cihaz ile sunucu arasında şifreli bağlantıyla (HTTPS) aktarılır. Sunucudaki kayıtlarına yalnızca sen erişebilirsin; bu, Firebase güvenlik kurallarıyla sağlanır.",
    ] },
    { heading: "Çocuklar", paragraphs: [
      "Uygulama 13 yaş ve üzeri kullanıcılar içindir; 13 yaşından küçükler uygulamayı kullanamaz. 18 yaşından küçüksen uygulamayı ebeveyninin veya vasinin izniyle kullanmalısın. 13 yaşından küçük bir çocuğun uygulamaya veri girdiğini düşünüyorsan bize yaz, verilerini sileriz.",
    ] },
    { heading: "Değişiklikler", paragraphs: [
      "Bu politikayı güncelleyebiliriz. Önemli değişiklikleri uygulama içinde duyururuz. Son güncelleme: {UPDATED}.",
    ] },
  ],
};

// Kullanım koşulları metni.
export const TERMS = {
  title: "Kullanım Koşulları",
  sections: [
    { heading: "Kabul", paragraphs: [
      "Knockout'u kullanarak veya hesap oluşturarak bu koşulları ve Gizlilik Politikası'nı kabul etmiş olursun. Kabul etmiyorsan uygulamayı kullanma.",
      "Uygulamayı kullanmak için en az 13 yaşında olmalısın. 18 yaşından küçüksen ebeveyninin veya vasinin izniyle kullanmalısın.",
    ] },
    { heading: "Sağlık uyarısı", paragraphs: [
      "Uygulamadaki programlar ve öneriler genel bilgilendirme amaçlıdır; tıbbi tavsiye veya kişisel antrenör değerlendirmesi yerine geçmez.",
      "Bir sağlık sorunun, sakatlığın veya hamileliğin varsa antrenmana başlamadan önce doktoruna danış. Ağrı, baş dönmesi, nefes darlığı veya göğüs ağrısında hemen dur.",
      "Antrenmanları kendi sorumluluğunda yaparsın.",
    ] },
    { heading: "Hesabın", paragraphs: [
      "Hesap oluştururken doğru bir e-posta adresi kullanmalı ve şifreni gizli tutmalısın. Başkasına ait bir e-posta adresiyle hesap açmak yasaktır.",
      "Hesabında yapılan işlemlerden sen sorumlusun.",
    ] },
    { heading: "Liderlik tablosu ve kullanıcı içeriği", paragraphs: [
      "Görünen adın ve paylaştığın rekorlar diğer kullanıcılara görünür. Hakaret, küfür, nefret söylemi, cinsel içerik, şiddet, başkasının kimliğine bürünme veya yasa dışı içerik barındıran adlara sıfır tolerans gösteririz.",
      "Uygunsuz bir isim gördüğünde satıra basılı tutarak bildirebilir veya o kişiyi engelleyebilirsin. Bildirimleri inceler; uygunsuz içeriği kaldırır, gerekirse hesabı kapatırız.",
      "Rekorlar kullanıcı beyanıdır. Sıralamaya yalnızca antrenmanda tekrarıyla kaydedilen set ağırlıkları girer ve vücut ağırlığına göre makul sınırı aşan değerler gönderilmez. Gerçeği yansıtmadığı açık olan rekorları kaldırabiliriz.",
    ] },
    { heading: "Yasak kullanım", paragraphs: [
      "Uygulamayı veya sunucularını bozmaya, başkalarının verilerine erişmeye, otomatik araçlarla hesap veya kayıt oluşturmaya ve uygulamayı tersine mühendislikle kopyalamaya çalışmak yasaktır.",
    ] },
    { heading: "Fikri mülkiyet", paragraphs: [
      "Uygulamanın tasarımı, metinleri, programları ve logosu geliştiriciye aittir; izinsiz kopyalanamaz.",
    ] },
    { heading: "Sorumluluğun sınırı", paragraphs: [
      "Uygulama \"olduğu gibi\" sunulur. Kesintisiz veya hatasız çalışacağını garanti etmeyiz. Yasaların izin verdiği ölçüde, uygulamanın kullanımından doğan dolaylı zararlardan sorumlu değiliz.",
    ] },
    { heading: "Hesabın kapatılması", paragraphs: [
      "Hesabını istediğin zaman Ayarlar > Hesap Yönetimi > Hesabımı sil ile silebilirsin. Bu koşullara uymayan hesapları uyarmadan kapatabiliriz.",
    ] },
    { heading: "Değişiklikler ve uygulanacak hukuk", paragraphs: [
      "Bu koşulları güncelleyebiliriz; güncel metin uygulamada yayımlanır. Bu koşullara Türkiye Cumhuriyeti kanunları uygulanır.",
      "Sorular için: {CONTACT}. Son güncelleme: {UPDATED}.",
    ] },
  ],
};

/** Metindeki {DEVELOPER}, {CONTACT}, {UPDATED} yer tutucularını doldurur. @param {string} text */
export function fillLegal(text) {
  return text.replaceAll('{DEVELOPER}', DEVELOPER_NAME || 'Knockout geliştiricisi')
    .replaceAll('{CONTACT}', CONTACT_EMAIL || 'uygulama içindeki iletişim adresi')
    .replaceAll('{UPDATED}', LEGAL_UPDATED);
}
