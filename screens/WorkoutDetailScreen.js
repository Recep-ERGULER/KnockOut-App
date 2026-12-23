// screens/WorkoutDetailScreen.js
// Program detay ekranı: programın hareketlerini listeler, antrenmanı başlatır.
// Kullanıcının kendi programı burada silinebilir (CRUD: Delete, deleted: true işaretiyle).
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '../components/AccountProvider';
import CautionBadge from '../components/CautionBadge';
import { useDialog } from '../components/DialogProvider';
import Tap from '../components/TapPressable';
import ThemedDialog from '../components/ThemedDialog';
import { getWorkoutCategories } from '../data/workouts';
import { saveProgram } from '../services/localStore';
import { usePlan } from '../services/plan';
import { shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { exerciseCautions, programCautions } from '../utils/planLogic';

// Program detay ekranı bileşeni.
export default function WorkoutDetailScreen({ route, navigation }) {
  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors, isDarkMode);
  
  // Özel program hesaptan, hazır program veri dosyasından okunur.
  const { account, user } = useAccount();
  // Plandaki ağrı/sakatlık bölgeleri: zorlayan hareketlerde uyarı (engellemez).
  const { plan } = usePlan(user?.uid);
  const [resumePromptVisible, setResumePromptVisible] = useState(false);
  const alert = useDialog();
  const { categoryId } = route.params || {};
  const category = account?.programs.find(p => p.id === categoryId && !p.deleted)
    || getWorkoutCategories().find(c => c.id === categoryId);

  if (!category) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.red} />
        <Text style={{ color: colors.text, marginTop: 10, fontSize: 18 }}>Program bulunamadı.</Text>
        <Tap accessibilityRole="button" onPress={() => navigation.goBack()} style={{ marginTop: 20, padding: 10, minHeight: 44, justifyContent: 'center', backgroundColor: colors.surfaceRaised, borderRadius: 16 }}>
          <Text style={{ color: colors.text }}>Geri Dön</Text>
        </Tap>
      </SafeAreaView>
    );
  }

  // Silme: yalnızca kullanıcının kendi oluşturduğu program silinebilir
  const handleDeleteCustomWorkout = () => {
    alert('Programı sil', `“${category.title}” programı silinecek. Geçmişteki antrenman kayıtların korunur.`, [
      { text: 'İptal', style: 'cancel' },
      { 
        text: 'Sil', 
        style: 'destructive',
        icon: 'trash-can-outline',
        onPress: async () => {
          if (!user) { alert('Oturum bulunamadı', 'Tekrar giriş yap.'); return; }
          try {
            await saveProgram(user.uid, { ...category, deleted: true });
            navigation.goBack();
          } catch (error) {
            console.error("Silme hatası:", error);
            alert('Silinemedi', 'Program silinemedi. Tekrar dene.', undefined, { icon: 'cloud-alert' });
          }
        }
      }
    ], { icon: 'trash-can-outline', eyebrow: 'PROGRAMI SİL' });
  };

  // Yarım kalan antrenman varken yeni başlangıç taslağın üzerine yazar; önce sor.
  const draft = account?.draft;
  // Yeni antrenman başlatır.
  const startNew = () => { setResumePromptVisible(false); navigation.navigate('ActiveWorkout', { categoryId: category.id }); };
  // Yarım kalan antrenmana devam eder.
  const resumeDraft = () => { setResumePromptVisible(false); navigation.navigate('ActiveWorkout', { resume: 'true' }); };
  // Başlat butonu: yarım antrenman varsa önce sorar.
  const startWorkout = () => { if (draft) setResumePromptVisible(true); else startNew(); };
  const draftTotal = draft?.program?.exercises?.length || 0;
  const draftMinutes = Math.max(1, Math.round((draft?.elapsed || 0) / 60));

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <ThemedDialog
        visible={resumePromptVisible}
        onClose={() => setResumePromptVisible(false)}
        icon="progress-clock"
        eyebrow="YARIM KALAN ANTRENMAN"
        title="Kaldığın yerden devam et"
        message="Yeni antrenman başlatırsan yarım kalan antrenmandaki ilerleme silinir."
        actions={[
          { label: 'Yarım kalana devam et', onPress: resumeDraft, variant: 'primary', icon: 'play' },
          { label: 'Yeni antrenmanı başlat', onPress: startNew, variant: 'danger', icon: 'restart' },
          { label: 'Vazgeç', onPress: () => setResumePromptVisible(false) },
        ]}
      >
        {!!draft && <View style={styles.draftSummary}>
          <Text style={styles.draftTitle} numberOfLines={2}>{draft.program?.title || 'Antrenman'}</Text>
          <View style={styles.draftMetaRow}>
            {draftTotal > 0 && <View style={styles.draftChip}>
              <MaterialCommunityIcons name="format-list-numbered" size={14} color={colors.muted} />
              <Text style={styles.draftChipText}>Hareket {Math.min((draft.index || 0) + 1, draftTotal)}/{draftTotal}</Text>
            </View>}
            <View style={styles.draftChip}>
              <MaterialCommunityIcons name="timer-outline" size={14} color={colors.muted} />
              <Text style={styles.draftChipText}>{draftMinutes} dk</Text>
            </View>
            {!!draft.sets?.length && <View style={styles.draftChip}>
              <MaterialCommunityIcons name="check-circle-outline" size={14} color={colors.muted} />
              <Text style={styles.draftChipText}>{draft.sets.length} set</Text>
            </View>}
          </View>
        </View>}
      </ThemedDialog>
      {/* Üst Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Tap onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={8}>
            <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
          </Tap>
          <Text style={styles.headerTitle} numberOfLines={1}>{category.title}</Text>
        </View>
        
        {category.isCustom && (
          <Tap onPress={handleDeleteCustomWorkout} style={styles.deleteBtn} accessibilityRole="button" accessibilityLabel="Programı sil" hitSlop={8}>
            <MaterialCommunityIcons name="trash-can-outline" size={26} color={colors.red} />
          </Tap>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Üst Bilgi Alanı */}
        <View style={styles.topInfoSection}>
          <View style={styles.titleRow}>
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name={category.icon || 'dumbbell'} size={32} color={colors.red} />
            </View>
            <Text style={styles.taglineText} numberOfLines={2}>
              {category.goal || 'Sınırlarını zorla.'}
            </Text>
          </View>
          
          <Text style={styles.descText}>{category.description}</Text>
          
          <View style={styles.statsCard}>
            <View style={styles.statCol}>
              <Text style={styles.statVal}>{category.exercises?.length || 0}</Text>
              <Text style={styles.statLabel}>egzersiz</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statVal}>{category.duration?.replace(' dk', '') || '0'}</Text>
              <Text style={styles.statLabel}>süre</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statVal} numberOfLines={1}>{category.level}</Text>
              <Text style={styles.statLabel}>seviye</Text>
            </View>
          </View>
          {(() => {
            const cautions = programCautions(category, plan?.limits);
            const total = cautions.reduce((sum, c) => sum + c.count, 0);
            return cautions.length > 0 && <CautionBadge cautions={cautions} showTips={false}
              note={`Bu programda ${cautions.map(c => c.label).join(', ')} bölgeni zorlayabilecek ${total} hareket var. Hareketlerin altında nasıl hafifleteceğini görebilirsin.`} />;
          })()}
        </View>

        {(category.schedule || category.warmup) && <View style={styles.guideSection}>
          <Text style={styles.guideTitle}>PROGRAM REHBERİ</Text>
          {[
            ['calendar-week', 'Haftaya yerleştir', category.schedule],
            ['fire', 'Önce ısın', category.warmup],
            ['speedometer', 'Doğru efor', category.effort],
            ['trending-up', 'Nasıl ilerleyeceksin?', category.progression],
            ['walk', 'Seansı kapat', category.cooldown],
          ].filter(([, , text]) => !!text).map(([icon, title, text]) => <View key={title} style={styles.guideCard}>
            <View style={styles.guideHeading}><MaterialCommunityIcons name={icon} size={21} color={colors.red} /><Text style={styles.guideCardTitle}>{title}</Text></View>
            <Text style={styles.exerciseDesc}>{text}</Text>
          </View>)}
          <Text style={styles.guideNote}>Bir ana plan seç. Bütün programları aynı haftaya ekleme. Süreli hareketlerde ekrandaki sayacı hedef süreye kadar takip edip seti kendin bitir.</Text>
        </View>}

        {/* Hareketler Listesi */}
        <View style={styles.exercisesContainer}>
          {category.exercises?.map((ex, index) => (
            <View key={ex.id || index.toString()} style={styles.exerciseCard}>
              
              <View style={styles.exerciseHeading}><View style={styles.exerciseNumber}><Text style={styles.exerciseNumberText}>{String(index + 1).padStart(2, '0')}</Text></View><Text style={styles.exerciseName}>{ex.name}</Text></View>
              
              <View style={styles.purposeRow}>
                <MaterialCommunityIcons name="target" size={16} color={colors.red} />
                <Text style={styles.purposeText}>{ex.purpose}</Text>
              </View>
              
              <View style={styles.pillsRow}>
                <View style={styles.redPill}>
                  <Text style={styles.redPillText}>{ex.sets} x {ex.reps}</Text>
                </View>
                <View style={styles.darkPill}>
                  <MaterialCommunityIcons name="timer-sand" size={16} color={colors.muted} />
                  <Text style={styles.darkPillText}>Dinlenme {ex.rest}</Text>
                </View>
              </View>
              
              <Text style={styles.exerciseDesc}>{ex.description}</Text>
              <CautionBadge cautions={exerciseCautions(ex, category.id, plan?.limits)} />
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Yüzen Başlat Butonu */}
      <View style={styles.footer}>
        <Tap 
          style={({ pressed }) => [styles.startBtn, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          onPress={startWorkout}
        >
          <MaterialCommunityIcons name="play-circle" size={24} color="#FFF" />
          <Text style={styles.startBtnText}>Antrenmanı Başlat</Text>
        </Tap>
      </View>
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const getStyles = (colors, isDarkMode) => StyleSheet.create({
  draftSummary: { width: '100%', backgroundColor: colors.background, borderRadius: 16, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: colors.red, padding: 14, gap: 10, marginBottom: 14 },
  draftTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  draftMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  draftChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceRaised, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  draftChipText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  guideSection: { gap: 12, marginBottom: 28 },
  guideTitle: { color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.8 },
  guideCard: { padding: 18, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  guideHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  guideCardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  guideNote: { fontSize: 12, lineHeight: 19, color: colors.muted, padding: 4 },
  exerciseHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  exerciseNumber: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  exerciseNumberText: { color: colors.red, fontSize: 15, fontWeight: '900' },
  container: { flex: 1, backgroundColor: colors.background },
  
  // Üst başlık
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  headerTitle: { flex: 1, ...typography.display, fontSize: 24, color: colors.text, marginLeft: spacing.md },
  backBtn: { padding: 4, marginLeft: -4 },
  deleteBtn: { padding: 8 },
  
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.lg },
  
  // Üst bilgi alanı
  topInfoSection: { marginBottom: spacing.xl },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, gap: spacing.md },
  iconBox: { width: 60, height: 60, borderRadius: 16, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  taglineText: { ...typography.display, fontSize: 22, color: colors.text, flex: 1, lineHeight: 28 },
  descText: { ...typography.body, fontSize: 14, color: colors.muted, lineHeight: 22, marginBottom: spacing.lg },
  
  statsCard: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 16, paddingVertical: spacing.lg, borderWidth: 1, borderColor: colors.border },
  statCol: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  statVal: { ...typography.title, fontSize: 18, color: colors.text, marginBottom: 2 },
  statLabel: { color: colors.muted, fontSize: 12 },
  statDivider: { width: 1, backgroundColor: colors.border, marginVertical: 4 },
  
  // Hareketler
  exercisesContainer: { gap: spacing.lg },
  exerciseCard: { backgroundColor: colors.surface, borderRadius: 22, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  exerciseName: { flex: 1, ...typography.title, fontSize: 18, color: colors.text, marginBottom: 6 },
  
  purposeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.md },
  purposeText: { flex: 1, color: colors.red, fontSize: 13, fontWeight: '600' },
  
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  redPill: { backgroundColor: colors.red, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50 },
  redPillText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  darkPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceRaised, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50, borderWidth: 1, borderColor: colors.border },
  darkPillText: { color: colors.muted, fontWeight: '600', fontSize: 13 },
  
  exerciseDesc: { ...typography.body, fontSize: 14, color: colors.muted, lineHeight: 22 },
  
 // Alttaki başlat butonu
  footer: { padding: spacing.md, paddingBottom: spacing.lg, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
  startBtn: { flexDirection: 'row', backgroundColor: colors.red, paddingVertical: 14, borderRadius: 50, alignItems: 'center', justifyContent: 'center', gap: 8, ...shadows.card, elevation: 4 },
  startBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' }
});