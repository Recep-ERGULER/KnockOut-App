// screens/FAQScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { listLayout, revealIn, revealOut } from '../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

const faqData = [
  {
    "question": "İnternet olmadan kullanabilir miyim?",
    "answer": "Bu cihazda hesabına önceden giriş yaptıysan antrenman yapabilir, geçmişini görebilir ve program hazırlayabilirsin. İlk giriş, parola sıfırlama, güncel sıralama ve buluta aktarım internet ister."
  },
  {
    "question": "Kayıtlarım nerede tutuluyor?",
    "answer": "Antrenmanların, programların ve profilin önce bu cihaza, hesabına özel olarak kaydedilir. Bağlantı olduğunda arka planda buluta aktarılır. Aktarım durumunu Ayarlar ekranında görebilir, Şimdi eşitle ile hemen deneyebilirsin."
  },
  {
    "question": "Çıkış yaparsam geçmişim silinir mi?",
    "answer": "Hayır. Bu cihazdaki kayıtların korunur ve aynı hesapla tekrar giriş yaptığında açılır. Başka bir hesap bu geçmişi göremez."
  },
  {
    "question": "Telefon değiştirirsem veya uygulamayı silersem ne olur?",
    "answer": "Buluta aktarılmış kayıtların aynı hesapla giriş yaptığında geri yüklenir. Henüz aktarılmamış kayıtlar ve devam eden antrenman taslağı sadece bu cihazdadır; uygulama verilerini silmeden önce aktarımın tamamlanmasını bekle."
  },
  {
    "question": "Eski geçmişimi nasıl taşırım?",
    "answer": "İstatistikler ekranındaki eski geçmişi aktar seçeneğini kullan. Önceki sürüm kayıtları hesaplara ayırmıyordu; yalnızca sana ait kayıtları hesabına aktar. Orijinal eski kopya korunur."
  },
  {
    "question": "Antrenmanı duraklatabilir miyim?",
    "answer": "Evet. Duraklat veya Sakla ve çık seçeneklerini kullanabilirsin. Uygulama arka plana geçtiğinde de sayaç durur. Ana sayfadan kaldığın antrenmana devam edebilirsin. Beklenmedik kapanışta son kontrol noktasından devam edilir; son birkaç saniye korunmamış olabilir."
  },
  {
    "question": "Boks ve ağırlık antrenmanları nasıl kaydediliyor?",
    "answer": "Süreli hareketlerde sayaç raundun süresini tutar; hedef süreye gelince raundu kendin bitirirsin. Dinlenme geri sayımla ilerler. Tekrarlı hareketlerde her setin sonunda gerçekleştirdiğin tekrarı ve varsa kullandığın ağırlığı girersin; tekrar alanını boş bırakırsan o set kaydedilmez. Geçmişte setler ve raunt süreleri gösterilir."
  },
  {
    "question": "Kendi programımı oluşturabilir miyim?",
    "answer": "Ana sayfadan özel program oluşturabilir, hareketleri seçip set, tekrar veya süre ve dinlenme değerlerini değiştirebilirsin. Programların hesabına kaydedilir."
  },
  {
    "question": "Geçmişten bir antrenman silersem ne değişir?",
    "answer": "O antrenmanın toplam süre, antrenman sayısı ve rekorlara katkısı kaldırılır. Silme internet geldiğinde diğer cihazlara da aktarılır. Elle girilmiş veya eski sürümden taşınmış rekorlar ayrıca korunur. Uygulamada geri al düğmesi bulunmuyor."
  },
  {
    "question": "Yanlış rekoru nasıl düzeltirim?",
    "answer": "Profil ekranında rekorun yanındaki kalemle doğru değeri gir. Girdiğin değer o hareketin rekoru olur; önceki antrenmanlardaki daha yüksek değerler onu geçersiz kılmaz, sonraki antrenmanlar ise rekoru yine yükseltebilir. Rekoru kaldırmak için 0 gir. Sıralama hareketlerinde rekorun yoksa artı düğmesiyle ekleyebilirsin."
  },
  {
    "question": "Puan ve toplam ağırlık nasıl hesaplanıyor?",
    "answer": "Tamamlayıp kaydettiğin her antrenman 200 puan kazandırır. Böylece boks antrenmanları da ilerlemeye katkı sağlar. Toplam ağırlık, kaydedilmiş setlerde tekrar × kullanılan kg toplamıdır; eski kayıtlarda tekrar bilgisi yoksa tahmin üretilmez."
  },
  {
    "question": "Sıralamada hangi bilgiler paylaşılır?",
    "answer": "Paylaşımı açarsan görünen adın ve beş sıralama hareketindeki rekorların giriş yapmış kullanıcılara görünür. E-posta, boy, kilo ve özel geçmişin paylaşılmaz. Paylaşımı kapatma internet bağlantısıyla doğrulanır. Rekorlar kullanıcı beyanıdır, doğrulanmış yarışma sonucu değildir."
  },
  {
    "question": "Sıralama internetsiz açılır mı?",
    "answer": "Önceden yüklenmiş bir sıralama varsa kayıt tarihiyle gösterilir. Bu listenin güncel olması için bağlantı gerekir."
  },
  {
    "question": "Temayı nasıl değiştirebilirim?",
    "answer": "Ayarlar ekranındaki Karanlık Tema seçeneğiyle temayı değiştirebilirsin; seçimin cihazda saklanır."
  },
  {
    "question": "Şifremi unuttum, ne yapmalıyım?",
    "answer": "Giriş ekranındaki Şifremi Unuttum seçeneğiyle e-posta adresine sıfırlama bağlantısı gönderebilirsin. Bu işlem internet gerektirir."
  },
  {
    "question": "Hangi özellikler henüz yok?",
    "answer": "Uygulama içinden hesap silme, e-posta değiştirme, Excel/PDF dışa aktarma ve doğrulanmış yarışma sıralaması henüz yok. Antrenman önerileri kişiye özel antrenör değerlendirmesinin yerini tutmaz."
  }
];

export default function FAQScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const [expandedIndex, setExpandedIndex] = useState(null);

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
