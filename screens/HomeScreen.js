// screens/HomeScreen.js
// Bu dosya uygulamanın ana ekranını oluşturur.
// Kullanıcının rütbesini, XP'sini, antrenman sayısını ve programlarını gösterir.

// Arayüzde kullanılan simgeleri içe aktarır.
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Telefonun yerel depolamasındaki özel antrenmanları okumak için kullanılır.
import { useState } from 'react';
import { useAccount } from '../components/AccountProvider';
import RankLadder from '../components/RankLadder';
import Tap from '../components/TapPressable';

// Ekran aktif olduğunda veri yükleme işlemini çalıştırmak için kullanılır.


// useCallback fonksiyon referansını korur.
// useState, değişen verileri saklar ve güncellendiğinde ekranı yeniden render eder.


// FlatList: Kaydırılabilir liste.
// Pressable: Basılabilir alan.
// StyleSheet: Stil tanımları.
// Text: Yazı gösterimi.
// View: Arayüz elemanlarını gruplama ve yerleştirme.
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

// İçeriğin ekranın çentik ve durum çubuğu alanıyla çakışmasını önlemeye yardımcı olur.
import { SafeAreaView } from 'react-native-safe-area-context';

// doc, Firestore belgesine referans oluşturur.
// getDoc, belirtilen belgeyi okur.


// Firebase oturum yönetimi ve veritabanı bağlantısını içe aktarır.


// Antrenman kategorilerini göstermek için kullanılan kart bileşenini alır.
import CategoryCard from '../components/CategoryCard';
import PlanCard from '../components/PlanCard';
import { usePlan } from '../services/plan';
import { computeProgress, formatXp } from '../services/progress';

// Hazır antrenman kategorilerini döndüren fonksiyonu alır.
import { getWorkoutCategories } from '../data/workouts';

// Ortak köşe yuvarlaklığı, gölge, boşluk ve yazı stili değerlerini alır.
import { radius, shadows, spacing, typography } from '../theme/theme';

// Aktif temanın renklerine erişmek için kullanılan hook'u alır.
import { useTheme } from '../theme/ThemeContext';


// Puan, XP ve rütbe kuralları services/progress.js içinde (bitiş ekranı da aynı kuralı kullanır).


// Ana ekran bileşenini tanımlar ve diğer dosyalarda kullanılabilmesi için dışa aktarır.
// navigation, ekranlar arasında geçiş yapmak için kullanılır.
export default function HomeScreen({ navigation }) {
  // Aktif temanın renklerini alır.
  const { colors } = useTheme();

  // Tema renklerini kullanarak ekranın stillerini oluşturur.
  const styles = getStyles(colors);

  const { account, user } = useAccount();
  const { plan, ready: planReady } = usePlan(user?.uid);
  // Rütbe kartına dokununca bütün rütbeleri gösteren rütbe yolu açılır.
  const [ladderVisible, setLadderVisible] = useState(false);
  const draft = account?.draft;
  const draftTotal = draft?.program?.exercises?.length || 0;
  const draftMinutes = Math.max(1, Math.round((draft?.elapsed || 0) / 60));
  // XP = yapılan set oranına göre antrenman puanları + haftalık hedef bonusu.
  // Haftalık hedef her antrenmana kaydedilir; XP plan değişince geriye dönük değişmez ve her cihazda aynıdır.
  const progress = computeProgress(account?.workouts || []);
  const workoutCount = progress.workoutCount;
  const xp = progress.xp;
  const customWorkouts = account?.programs.filter(p => !p.deleted) || [];
  const categories = getWorkoutCategories();

  // Mevcut XP'ye göre rütbe adı, sonraki eşik, simge, renk ve rütbe içindeki ilerleme.
  const currentRank = progress.rank;

  // Çubuk, mevcut rütbenin başlangıcından sonraki rütbeye kadar olan ilerlemeyi gösterir (Efsane'de %100).
  const progressPercent = currentRank.percent;

  // Bir antrenman kartına basıldığında detay ekranını açan fonksiyondur.
  const openCategory = (category) => {
    // WorkoutDetail ekranına geçer ve aşağıdaki parametreleri gönderir.
    navigation.navigate('WorkoutDetail', {
      // Seçilen kategorinin kimliğini gönderir.
      categoryId: category.id,

      // Seçilen kategorinin başlığını gönderir.
      categoryTitle: category.title,

      // Özel antrenmansa kategori nesnesinin tamamını gönderir.
      // Hazır kategoriyse null gönderir.
    });
  };

  // Listenin başındaki karşılama, rütbe ve buton alanlarını oluşturan fonksiyondur.
  const renderDashboard = () => (
    // Dashboard içeriğini tek kapsayıcıda toplar.
    <View style={styles.dashboardContainer}>
      {/* Karşılama başlığını gösterir. */}
      <Text style={styles.greetingTitle}>Hoş geldin.</Text>
      {/* Yarım kalan antrenman kartı: programın adı ve ilerlemesiyle devam etmeyi önerir. */}
      {draft && <Pressable
        onPress={() => navigation.navigate('ActiveWorkout', { resume: 'true' })}
        accessibilityRole="button"
        accessibilityLabel={`Yarım kalan antrenmana devam et: ${draft.program?.title || 'Antrenman'}`}
        style={({ pressed }) => [styles.resumeCard, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
      >
        <View style={styles.resumeIcon}>
          <MaterialCommunityIcons name="play" size={26} color="#FFF" />
        </View>
        <View style={styles.resumeCopy}>
          <Text style={styles.resumeEyebrow}>YARIM KALAN ANTRENMAN</Text>
          <Text style={styles.resumeTitle} numberOfLines={1}>{draft.program?.title || 'Antrenman'}</Text>
          <Text style={styles.resumeMeta} numberOfLines={1}>
            {draftTotal > 0 ? `Hareket ${Math.min((draft.index || 0) + 1, draftTotal)}/${draftTotal} · ` : ''}{draftMinutes} dk · Kaldığın yerden devam et
          </Text>
          {draftTotal > 0 && <View style={styles.resumeTrack}>
            <View style={[styles.resumeFill, { width: `${Math.round(Math.min(1, (draft.index || 0) / draftTotal) * 100)}%` }]} />
          </View>}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={26} color={colors.red} />
      </Pressable>}

      {/* Haftalık plan: planlı günler, bugünün programı, hedef. */}
      {!!user && <PlanCard uid={user.uid} plan={plan} ready={planReady} workouts={account?.workouts || []} onOpenProgram={openCategory} />}

      {/* Rütbe ve istatistik kartını oluşturur. Dokununca rütbe yolu açılır. */}
      <RankLadder visible={ladderVisible} onClose={() => setLadderVisible(false)} xp={xp} />
      <Tap
        haptic="selection"
        onPress={() => setLadderVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`Mevcut rütbe ${currentRank.title}, ${xp} XP`}
        accessibilityHint="Bütün rütbeleri ve ne kadar kaldığını gösterir"
        style={styles.rankCard}>
        {/* Rütbe yazılarıyla simgeyi yatay yerleştirir. */}
        <View style={styles.rankHeader}>
          {/* Rütbe etiketi ve adını gruplar. */}
          <View style={styles.rankInfo}>
            {/* Sabit rütbe etiketini ve rütbe yolunun açılabildiğini gösterir. */}
            <View style={styles.rankLabelRow}>
              <Text style={styles.rankLabel}>MEVCUT RÜTBE</Text>
              <Text style={styles.rankLabel}>·</Text>
              <Text style={styles.rankLink}>Tüm rütbeler</Text>
              <MaterialCommunityIcons name="chevron-right" size={16} color={colors.red} />
            </View>

            {/* XP'ye göre belirlenen rütbe adını gösterir. */}
            <Text style={styles.rankTitle}>{currentRank.title}</Text>
          </View>

          {/* Simgeye dairesel arka plan uygular.
              Renk koduna eklenen '20', yaklaşık %12,5 opaklık sağlar. */}
          <View style={[styles.rankIconWrap, { backgroundColor: currentRank.color + '20' }]}>
            {/* Rütbeye ait simgeyi belirtilen boyut ve renkte gösterir. */}
            <MaterialCommunityIcons name={currentRank.icon} size={36} color={currentRank.color} />
          </View>
        </View>

        {/* XP yazıları ve ilerleme çubuğunu gruplar. */}
        <View style={styles.xpSection}>
          {/* Mevcut XP ve hedef XP yazılarını yan yana yerleştirir. */}
          <View style={styles.xpHeader}>
            {/* Kullanıcının toplam XP'sini gösterir. */}
            <Text style={styles.xpText}>{formatXp(xp)} XP</Text>

            {/* En yüksek rütbede değilse sonraki rütbenin XP eşiğini gösterir. */}
            {currentRank.title !== 'Efsane' && (
              <Text style={styles.xpNextText}>Sonraki: {formatXp(currentRank.next || 0)} XP</Text>
            )}
          </View>

          {/* İlerleme çubuğunun boş arka planını oluşturur. */}
          <View style={styles.xpBarBackground}>
            {/* Çubuğun dolu bölümüne hesaplanan yüzdeyi ve rütbe rengini uygular. */}
            <View style={[styles.xpBarFill, { width: `${progressPercent}%`, backgroundColor: currentRank.color }]} />
          </View>
        </View>

        {/* Kartın altındaki istatistikleri yatay sıralar. */}
        <View style={styles.statsRow}>
          {/* Antrenman sayısı ve simgesini gruplar. */}
          <View style={styles.statMini}>
            {/* Ateş simgesini gösterir. */}
            <MaterialCommunityIcons name="fire" size={20} color={colors.red} />

            {/* Tamamlanan antrenman sayısını gösterir. */}
            <Text style={styles.statMiniText}>{workoutCount} Antrenman</Text>
          </View>

          {/* İki bilgi alanının arasına dikey çizgi yerleştirir. */}
          <View style={styles.statDivider} />

          {/* Motivasyon yazısını ve simgesini gruplar. */}
          <View style={styles.statMini}>
            {/* Haftalık hedefin tutturulduğu (+100 XP kazanılan) hafta sayısı. */}
            <MaterialCommunityIcons name="calendar-check" size={18} color={colors.muted} />
            <Text style={styles.statMiniText}>{progress.goalWeeks} Hedef Hafta</Text>
          </View>
        </View>
      </Tap>

      {/* Özel antrenman oluşturma butonunu oluşturur. */}
      <Pressable
        // Butona basılınca antrenman oluşturma ekranına geçer.
        onPress={() => navigation.navigate('CreateWorkout')}
        accessibilityRole="button"
        accessibilityLabel="Kendi antrenmanını yarat"

        // Normal buton stilini uygular.
        // Basılıyken opaklığı azaltır ve butonu %98 boyutuna küçültür.
        style={({ pressed }) => [
          styles.createBtn,
          pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }
        ]}
      >
        {/* Butonun artı simgesini gösterir. */}
        <MaterialCommunityIcons name="plus" size={24} color={colors.red} />

        {/* Butonun yazısını gösterir. */}
        <Text style={styles.createBtnText}>KENDİ ANTRENMANINI YARAT</Text>
      </Pressable>

      {/* Antrenman listesinin bölüm başlığını gösterir. */}
      <Text style={styles.sectionTitle}>PROGRAMLAR</Text>
    </View>
  );

  // Ana ekranın arayüzünü döndürür.
  return (
    // Güvenli alan boşluğunu yalnızca üst kenara uygular.
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Antrenmanları kaydırılabilir liste olarak gösterir. */}
      <FlatList
        // Özel antrenmanları öne, hazır kategorileri onların arkasına ekler.
        data={[...customWorkouts, ...categories]}

        // Her öğenin id değerini liste anahtarı olarak kullanır.
        // Bu değerlerin benzersiz string olması beklenir.
        keyExtractor={(item) => item.id}

        // Her liste öğesini bir kategori kartı olarak gösterir.
        renderItem={({ item }) => (
          // Kart seçildiğinde ilgili kategorinin detay ekranını açar.
          <CategoryCard category={item} onPress={() => openCategory(item)} />
        )}

        // Kartların arasına boşluk ekler.
        ItemSeparatorComponent={() => <View style={styles.separator} />}

        // Listenin üstüne dashboard bölümünü yerleştirir.
        ListHeaderComponent={renderDashboard}

        // Listenin içerik boşluklarını uygular.
        contentContainerStyle={styles.listContent}

        // Dikey kaydırma göstergesini gizler.
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}


// Aktif temanın renkleriyle ekranın stil tanımlarını oluşturur.
const getStyles = (colors) => StyleSheet.create({
  // Ana kapsayıcıyı kullanılabilir alana yayar ve arka plan rengini belirler.
  safeArea: { flex: 1, backgroundColor: colors.background },

  // Listeye sağ-sol iç boşluk ve altta geniş bir iç boşluk ekler.
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },

  // Liste kartları arasındaki boşluğun yüksekliğini belirler.
  separator: { height: spacing.md },

  // Dashboard alanının üst ve alt iç boşluklarını belirler.
  dashboardContainer: { paddingTop: spacing.lg, paddingBottom: spacing.sm },

  // Karşılama yazısına ortak büyük başlık stilini, metin rengini ve alt boşluğu uygular.
  greetingTitle: { ...typography.display, color: colors.text, marginBottom: spacing.lg },

  // Rütbe kartının arka planını, köşelerini, iç boşluğunu,
  // kenarlığını, gölgesini ve alt dış boşluğunu belirler.
  rankCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadows.card, marginBottom: spacing.lg },

  // Rütbe yazılarıyla simgeyi yatayda iki uca yerleştirir,
  // dikeyde ortalar ve altlarına boşluk ekler.
  rankHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },

  // Rütbe yazılarının satırda kalan alanı kaplamasını sağlar.
  rankInfo: { flex: 1 },

  // Rütbe etiketini küçük, kalın ve harf aralığı artırılmış biçimde gösterir.
  rankLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  rankLink: { color: colors.red, fontSize: 12, fontWeight: '800' },
  rankLabel: { color: colors.muted, fontSize: 12, fontWeight: 'bold', letterSpacing: 1, marginBottom: 2 },

  // Rütbe adına ortak başlık stilini uygular; yazı boyutunu 24 olarak belirler.
  rankTitle: { ...typography.title, fontSize: 24, color: colors.text },

  // Simge için 60x60 boyutunda dairesel, ortalanmış bir alan oluşturur.
  // Dairenin çevresine 2 birim kalınlığında yarı saydam beyaz kenarlık ekler.
  rankIconWrap: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)' },

  // XP bölümünün altına boşluk ekler.
  xpSection: { marginBottom: spacing.lg },

  // XP yazılarını yatayda iki uca yerleştirir ve alt kenarlarını hizalar.
  xpHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 6 },

  // XP yazısını büyük ve çok kalın gösterir.
  // Destekleyen fontlarda rakamların eşit genişlikte olmasını sağlar.
  xpText: { color: colors.text, fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] },

  // Sonraki XP eşiğini daha küçük, kalın ve ikincil renkte gösterir.
  xpNextText: { color: colors.muted, fontSize: 13, fontWeight: 'bold' },

  // İlerleme çubuğuna yükseklik, arka plan ve yuvarlak köşeler verir.
  // Çubuğun sınırları dışına taşan içeriği gizler.
  xpBarBackground: { height: 10, backgroundColor: colors.surfaceRaised, borderRadius: radius.pill, overflow: 'hidden' },

  // Dolu kısmın çubuğun tüm yüksekliğini kaplamasını ve uçlarının yuvarlanmasını sağlar.
  xpBarFill: { height: '100%', borderRadius: radius.pill },

  // İstatistikleri yatay dizer, dikey ortalar ve üstlerine ayırıcı çizgi ekler.
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },

  // İstatistik alanlarının genişliği eşit paylaşmasını sağlar.
  // Simge ve metni yan yana ortalar, aralarına 6 birim boşluk koyar.
  statMini: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },

  // İstatistik yazılarının rengini, boyutunu ve kalınlığını belirler.
  statMiniText: { color: colors.text, fontSize: 14, fontWeight: '600' },

  // İstatistikler arasında 1 birim genişliğinde, 20 birim yüksekliğinde çizgi oluşturur.
  statDivider: { width: 1, height: 20, backgroundColor: colors.border },

  // Antrenman oluşturma butonundaki simge ve yazıyı yatayda ortalar.
  // Arka plan, iç boşluk, yuvarlak köşe, kesikli kırmızı kenarlık
  // ve alt dış boşluk uygular.
  resumeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: colors.red, padding: spacing.md, marginBottom: spacing.lg, ...shadows.card },
  resumeIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  resumeCopy: { flex: 1, gap: 3 },
  resumeEyebrow: { color: colors.red, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  resumeTitle: { ...typography.title, fontSize: 17, color: colors.text },
  resumeMeta: { color: colors.muted, fontSize: 12 },
  resumeTrack: { height: 4, borderRadius: 2, backgroundColor: colors.surfaceRaised, overflow: 'hidden', marginTop: 6 },
  resumeFill: { height: 4, borderRadius: 2, backgroundColor: colors.red },
  createBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, paddingVertical: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.red, marginBottom: spacing.lg, borderStyle: 'dashed' },

  // Buton yazısını kırmızı ve kalın gösterir.
  // Simgeyle arasına soldan boşluk koyar ve harf aralığını artırır.
  createBtnText: { color: colors.red, fontWeight: 'bold', fontSize: 15, marginLeft: 8, letterSpacing: 1 },

  // Programlar başlığının rengini, boyutunu, kalınlığını,
  // harf aralığını ve çevresindeki boşluklarını belirler.
  sectionTitle: { color: colors.muted, fontSize: 13, fontWeight: 'bold', letterSpacing: 1.5, marginBottom: spacing.sm, marginLeft: 4 },
});