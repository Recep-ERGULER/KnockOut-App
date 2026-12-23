// screens/FAQScreen.js
// Sıkça Sorulan Sorular (SSS / FAQ) ekranı. Ayarlar sekmesinden açılır.
// Her soruya dokununca cevabı açılır, tekrar dokununca kapanır.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { listLayout, revealIn, revealOut } from '../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Soru ve cevap listesi.
const faqData = [
  {
    "question": "İnternet olmadan kullanabilir miyim?",
    "answer": "Bu cihazda daha önce giriş yaptıysan antrenman yapabilir, geçmişini görebilir ve program hazırlayabilirsin. İlk giriş, misafir girişi, şifre sıfırlama, güncel sıralama ve buluta aktarım internet ister."
  },
  {
    "question": "Hesap açmadan kullanabilir miyim?",
    "answer": "Evet. Misafir olarak devam edebilirsin; antrenmanların kaydedilir. Liderlik tablosu için ücretsiz hesap gerekir. Ayarlar veya Profil ekranından hesap oluşturduğunda misafir kayıtların aynen hesabına taşınır."
  },
  {
    "question": "Kayıtlarım nerede tutuluyor?",
    "answer": "Antrenmanların, programların ve profilin önce bu cihaza, hesabına özel olarak kaydedilir. Bağlantı olduğunda arka planda buluta aktarılır. Aktarım durumunu Ayarlar ekranında görebilir, Şimdi eşitle ile hemen deneyebilirsin."
  },
  {
    "question": "Çıkış yaparsam geçmişim silinir mi?",
    "answer": "Hesabınla giriş yaptıysan hayır: kayıtların korunur ve aynı hesapla tekrar giriş yaptığında açılır. Misafirsen çıkış yapınca misafir kayıtların bu cihazdan ve buluttan silinir; önce hesap oluşturursan hiçbir şey kaybolmaz."
  },
  {
    "question": "Hesabımı nasıl silerim?",
    "answer": "Ayarlar > Hesap Yönetimi > Hesabımı sil. Profilin, antrenman geçmişin, rekorların, kendi programların ve liderlik tablosundaki yerin kalıcı olarak silinir. E-postalı hesapta güvenlik için şifren sorulur. Bu işlem geri alınamaz."
  },
  {
    "question": "Telefon değiştirirsem veya uygulamayı silersem ne olur?",
    "answer": "Buluta aktarılmış kayıtların aynı hesapla giriş yaptığında geri yüklenir. Henüz aktarılmamış kayıtlar ve devam eden antrenman sadece bu cihazdadır; uygulamayı silmeden önce aktarımın tamamlanmasını bekle."
  },
  {
    "question": "Eski geçmişimi nasıl taşırım?",
    "answer": "İstatistikler ekranındaki eski geçmişi aktar seçeneğini kullan. Önceki sürüm kayıtları hesaplara ayırmıyordu; yalnızca sana ait kayıtları hesabına aktar. Orijinal eski kopya korunur."
  },
  {
    "question": "Antrenmanı duraklatabilir miyim?",
    "answer": "Evet. Durdur düğmesiyle duraklatabilirsin. Sağ üstteki çarpıya basıp Evet, Çık dersen ilerlemen saklanır; ana sayfadaki yarım kalan antrenman kartından devam edersin. Uygulama arka plana geçtiğinde sayaç durur, antrenman sırasında ekran kararmaz."
  },
  {
    "question": "Boks ve ağırlık antrenmanları nasıl kaydediliyor?",
    "answer": "Süreli hareketlerde sayaç geri sayar; son 3 saniyede telefon kısa tıklarla uyarır, süre dolunca raunt kendiliğinden biter, istersen erken bitirebilirsin. \"20 sn / taraf\" gibi hareketlerde sürenin yarısında ekranda TARAF DEĞİŞTİR yazar. Tekrarlı hareketlerde her setin sonunda yaptığın tekrarı ve varsa ağırlığı girersin; tekrar alanını boş bırakırsan o set kaydedilmez. Mesafeli hareketlerde (ör. 30 m) yalnızca ağırlık sorulur."
  },
  {
    "question": "Kendi programımı oluşturabilir miyim?",
    "answer": "Ana sayfadaki Kendi antrenmanını yarat düğmesiyle hareketleri seçip set, tekrar veya süre ve dinlenme değerlerini değiştirebilirsin. Tekrar \"10\", \"8–12\", \"6–8 / taraf\" ya da \"30 m\" gibi yazılabilir. Programların hesabına kaydedilir."
  },
  {
    "question": "Geçmişten bir antrenman silersem ne değişir?",
    "answer": "O antrenmanın toplam süre, antrenman sayısı ve rekorlara katkısı kaldırılır. Silme internet geldiğinde diğer cihazlara da aktarılır. Elle girilmiş veya eski sürümden taşınmış rekorlar ayrıca korunur. Uygulamada geri al düğmesi bulunmuyor."
  },
  {
    "question": "Yanlış rekoru nasıl düzeltirim?",
    "answer": "Profil ekranında rekorun yanındaki kalemle doğru değeri gir. Girdiğin değer o hareketin rekoru olur; önceki antrenmanlardaki daha yüksek değerler onu geçersiz kılmaz, sonraki antrenmanlar ise rekoru yine yükseltebilir. Rekoru kaldırmak için 0 gir. Elle düzelttiğin rekor liderlik tablosuna sayılmaz; tablo antrenmanda kaydettiğin setlerden hesaplanır."
  },
  {
    "question": "Puan ve rütbe nasıl hesaplanıyor?",
    "answer": "Her antrenman 50 puanla başlar; yaptığın set oranına göre en fazla 200 puana çıkar. Programın tamamını bitirirsen 200, yarısını yaparsan 125 puan alırsın. Hiç set yapmadan kaydedilen antrenman puan getirmez. Tam puan için antrenman en az 10 dakika sürmeli; daha kısa antrenmanın puanı süreye göre azalır. Planındaki gün sayısı kadar farklı günde en az 5 dakikalık antrenman yaptığın her hafta +100 puan bonus kazanırsın (plan yoksa haftada 3 gün). Haftanın hedefi o hafta antrenman kaydederken geçerli olan plandır; planı sonradan değiştirmek geçmiş haftaları etkilemez. Rütbeler: Amatör 2.000, Profesyonel 8.000, Şampiyon 20.000, Efsane 50.000 puan. Toplam ağırlık, kaydedilmiş setlerde tekrar × kg toplamıdır."
  },
  {
    "question": "Haftalık plan nedir, nasıl değiştiririm?",
    "answer": "Ana sayfadaki Senin planın kartı antrenman günlerini, bu hafta yaptıklarını ve bugünün önerilen programını gösterir. Kalem simgesiyle günlerini ve ağrı ya da sakatlık yaşadığın bölgeleri değiştirebilirsin. Plan yalnızca bu cihazda, hesabına özel saklanır; başka cihazda yeniden kurman gerekir."
  },
  {
    "question": "Sakatlık uyarıları ne işe yarar?",
    "answer": "Planında omuz, bilek, diz veya bel seçtiysen o bölgeyi zorlayan hareketlerde sarı bir Dikkat rozeti ve hafifletme önerisi görürsün; önerilen programlar da buna göre seçilir. Uyarılar seni engellemez ve doktor tavsiyesinin yerini tutmaz. Ağrı olursa dur."
  },
  {
    "question": "Sıralamada hangi bilgiler paylaşılır?",
    "answer": "Paylaşımı açarsan görünen adın ve beş sıralama hareketindeki rekorların, e-postası doğrulanmış kullanıcılara görünür. Tabloya yalnızca antrenmanda tekrarıyla kaydettiğin set ağırlıkları gider; Profil'den veya bitiş ekranındaki Günün Rekorları'ndan elle girdiğin değerler sadece sende görünür. Kilona göre gerçekçi olmayan değerler (ör. vücut ağırlığının 4 katından fazla squat) gönderilmez; kilonu girmediysen 100 kg esas alınır. E-posta, boy, kilo ve geçmişin paylaşılmaz."
  },
  {
    "question": "Sıralamada kimler görünüyor?",
    "answer": "Her harekette ilk 100 kişi listelenir. İlk 500'deysen listede olmasan bile kendi sıranı görürsün. Uygunsuz bir isim görürsen satıra basılı tutup bildirebilir veya o kişiyi engelleyebilirsin; engellediğin kişiler senin listende görünmez."
  },
  {
    "question": "Sıralama internetsiz açılır mı?",
    "answer": "Önceden yüklenmiş bir sıralama varsa kayıt tarihiyle gösterilir. Bu listenin güncel olması için bağlantı gerekir."
  },
  {
    "question": "Temayı nasıl değiştirebilirim?",
    "answer": "Ayarlar > Görünüm > Tema. Sistem seçiliyse uygulama telefonunun açık/koyu ayarını izler. Açık veya Koyu seçersen telefonun ayarından bağımsız olarak hep o tema kullanılır."
  },
  {
    "question": "Şifremi unuttum, ne yapmalıyım?",
    "answer": "Giriş ekranındaki Şifremi unuttum seçeneğiyle e-posta adresine sıfırlama bağlantısı gönderebilirsin. Bu işlem internet gerektirir. Gelen kutunda yoksa spam klasörüne bak."
  },
  {
    "question": "Hangi özellikler henüz yok?",
    "answer": "E-posta değiştirme, Excel/PDF dışa aktarma ve doğrulanmış yarışma sıralaması henüz yok. Antrenman önerileri kişiye özel antrenör değerlendirmesinin yerini tutmaz."
  }
];

// SSS ekranı bileşeni.
export default function FAQScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const [expandedIndex, setExpandedIndex] = useState(null);

  // Dokunulan soruyu açar; açıksa kapatır.
  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={8} style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}>
          <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Sıkça Sorulan Sorular</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons name="frequently-asked-questions" size={80} color={colors.red} />
          <Text style={styles.subtitle}>Rehber</Text>
          <Text style={styles.description}>
            Uygulama hakkında merak ettiğin tüm soruların cevaplarını burada bulabilirsin.
          </Text>
        </View>

        {faqData.map((item, index) => {
          const isExpanded = expandedIndex === index;
          return (
            <Animated.View key={index} style={styles.faqCard} layout={listLayout}>
              <Pressable 
                onPress={() => toggleExpand(index)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                style={({ pressed }) => [
                  styles.questionRow,
                  isExpanded && styles.questionRowActive,
                  pressed && { opacity: 0.8 }
                ]}
              >
                <Text style={[styles.questionText, isExpanded && { color: '#FFF' }]}>
                  {item.question}
                </Text>
                <MaterialCommunityIcons 
                  name={isExpanded ? "chevron-up" : "chevron-down"} 
                  size={24} 
                  color={isExpanded ? '#FFF' : colors.red} 
                />
              </Pressable>
              
              {isExpanded ? (
                <Animated.View style={styles.answerBox} entering={revealIn} exiting={revealOut}>
                  <Text style={styles.answerText}>{item.answer}</Text>
                </Animated.View>
              ) : null}
            </Animated.View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.title, fontSize: 20, color: colors.text },
  backButton: { padding: 4 },
  
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  
  iconContainer: { alignItems: 'center', marginBottom: spacing.xl, marginTop: spacing.md },
  subtitle: { ...typography.display, fontSize: 24, color: colors.text, marginTop: spacing.md, marginBottom: 4 },
  description: { ...typography.body, fontSize: 14, color: colors.muted, textAlign: 'center', paddingHorizontal: spacing.md },

  faqCard: { marginBottom: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadows.card },
  questionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface },
  questionRowActive: { backgroundColor: colors.red },
  questionText: { ...typography.title, fontSize: 15, color: colors.text, flex: 1, paddingRight: spacing.sm, lineHeight: 22 },
  
  answerBox: { padding: spacing.md, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
  answerText: { ...typography.body, fontSize: 15, color: colors.text, lineHeight: 24 },
});
