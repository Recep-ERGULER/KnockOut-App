// components/PlanCard.js
// Ana sayfadaki "Senin planın" kartı: haftanın planlı günleri, yapılanlar, bugünün önerisi
// ve haftalık hedef. Planı olmayan kullanıcıya gün seçme daveti gösterir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getCategoryById } from '../data/workouts';
import { savePlan } from '../services/plan';
import { countsForGoal, WEEKLY_BONUS } from '../services/progress';
import { radius, shadows, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { WEEKDAY_NAMES, WEEKDAYS } from '../utils/onboardingPlan';
import { LIMIT_IDS, LIMIT_LABELS, LIMIT_TITLES, planWeek, riskyProgram } from '../utils/planLogic';
import Tap from './TapPressable';
import ThemedDialog from './ThemedDialog';

/** @typedef {import('../utils/planLogic').StoredPlan} StoredPlan */

/**
 * @param {{
 *   uid: string,
 *   plan: StoredPlan | null,
 *   ready: boolean,
 *   workouts: import('../services/models').Workout[],
 *   onOpenProgram: (program: { id: string, title: string }) => void,
 * }} props
 */
export default function PlanCard({ uid, plan, ready, workouts, onOpenProgram }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [editing, setEditing] = useState(false);
  const [days, setDays] = useState(/** @type {number[]} */ ([]));
  const [limits, setLimits] = useState(/** @type {string[]} */ ([]));
  const [error, setError] = useState('');

  // Gün seçme penceresini mevcut plan günleriyle açar.
  const openEditor = () => {
    setDays(plan?.weekDays || [0, 2, 4]);
    setLimits(plan?.limits || []);
    setError('');
    setEditing(true);
  };
  const toggle = (/** @type {number} */ day) => setDays(list => list.includes(day) ? list.filter(d => d !== day) : [...list, day].sort((a, b) => a - b));
  const toggleLimit = (/** @type {string} */ id) => setLimits(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const save = async () => {
    if (days.length === 0) { setError('En az bir gün seç.'); return; }
    // Önerilen programlardan yeni seçilen hassas bölgeyi zorlayanlar çıkarılır.
    const safe = (plan?.programIds?.length ? plan.programIds : ['golge-boksu', 'boks-kondisyonu', 'zirh-ve-core'])
      .filter(id => !riskyProgram(id, limits));
    try {
      await savePlan(uid, { ...plan, programIds: safe.length ? safe : ['golge-boksu', 'zirh-ve-core'], weekDays: days, limits: /** @type {any} */ (limits) });
      setEditing(false);
    } catch {
      setError('Plan kaydedilemedi. Tekrar dene.');
    }
  };

  const editor = (
    <ThemedDialog
      visible={editing}
      onClose={() => setEditing(false)}
      icon="calendar-edit"
      eyebrow="SENİN PLANIN"
      title="Antrenman günlerin"
      message="Hangi günler antrenman yapacağını seç. Hedefini tuttursan hafta sonunda ek puan kazanırsın."
      actions={[
        { label: 'Planı Kaydet', onPress: save, variant: 'primary', icon: 'check' },
        { label: 'Vazgeç', onPress: () => setEditing(false) },
      ]}
    >
      <View style={styles.dayPicker}>
        {WEEKDAYS.map((label, index) => {
          const on = days.includes(index);
          return (
            <Pressable key={label} onPress={() => toggle(index)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              accessibilityLabel={WEEKDAY_NAMES[index]} style={[styles.dayChip, on && styles.dayChipOn]}>
              <Text style={[styles.dayChipText, on && styles.dayChipTextOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.pickerHint}>{days.length > 0 ? `Haftada ${days.length} gün` : 'Gün seçilmedi'}</Text>
      <Text style={styles.limitTitle}>Ağrı ya da sakatlık yaşadığın bölge</Text>
      <View style={styles.limitRow}>
        {LIMIT_IDS.map(id => {
          const on = limits.includes(id);
          return (
            <Pressable key={id} onPress={() => toggleLimit(id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              style={[styles.limitChip, on && styles.limitChipOn]}>
              <Text style={[styles.limitChipText, on && styles.dayChipTextOn]}>{LIMIT_TITLES[id]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.pickerHint}>Seçtiğin bölgeyi zorlayan hareketlerde uyarı gösterilir. Bu bilgi yalnızca bu cihazda tutulur.</Text>
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </ThemedDialog>
  );

  if (!ready) return null;

  if (!plan) {
    return (
      <View style={styles.card}>
        {editor}
        <View style={styles.ctaRow}>
          <View style={styles.ctaIcon}>
            <MaterialCommunityIcons name="calendar-check-outline" size={24} color={colors.red} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ctaTitle}>Haftalık planını kur</Text>
            <Text style={styles.ctaText}>Antrenman günlerini seç, haftanı buradan takip et. Hedefini tutturduğun her hafta +{WEEKLY_BONUS} XP.</Text>
          </View>
        </View>
        <Tap accessibilityRole="button" onPress={openEditor} style={styles.ctaButton}>
          <Text style={styles.ctaButtonText}>Günleri Seç</Text>
        </Tap>
      </View>
    );
  }

  // Haftalık hedefe yalnızca puan getiren ve en az 5 dakika süren antrenman sayılır (XP hesabıyla aynı kural).
  const week = planWeek(plan, workouts, new Date(), workout => (countsForGoal(workout) ? 1 : 0));
  const next = week.nextProgramId ? getCategoryById(week.nextProgramId) : undefined;
  const status = week.todayDone ? 'Bugünkü antrenman tamam'
    : week.todayPlanned ? 'Bugün antrenman günü'
    : week.nextPlannedDay !== undefined ? `Bugün dinlenme · Sıradaki: ${WEEKDAY_NAMES[week.nextPlannedDay]}`
    : 'Bugün dinlenme günü';
  const percent = Math.min(100, (week.done / Math.max(1, week.goal)) * 100);

  return (
    <View style={styles.card}>
      {editor}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>SENİN PLANIN</Text>
          <Text style={styles.status}>{status}</Text>
        </View>
        <Tap haptic="selection" accessibilityRole="button" accessibilityLabel="Planı düzenle" hitSlop={8} onPress={openEditor} style={styles.editButton}>
          <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.text} />
        </Tap>
      </View>

      <View style={styles.week}>
        {week.days.map(day => (
          <View key={day.index} style={styles.dayCol}
            accessible accessibilityLabel={`${WEEKDAY_NAMES[day.index]}${day.today ? ', bugün' : ''}: ${day.done ? 'antrenman yapıldı' : day.planned ? 'planlı' : 'dinlenme'}`}>
            <Text style={[styles.dayLabel, day.today && styles.dayLabelToday]}>{WEEKDAYS[day.index]}</Text>
            <View style={[styles.dot, day.planned && styles.dotPlanned, day.done && styles.dotDone, day.today && !day.done && styles.dotToday]}>
              {day.done && <MaterialCommunityIcons name="check" size={14} color="#FFF" />}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.progressRow}>
        <Text style={styles.progressText}>Bu hafta {Math.min(week.done, 7)}/{week.goal}</Text>
        <Text style={[styles.progressHint, week.goalMet && { color: colors.red }]}>
          {week.goalMet ? `Hedef tamam · +${WEEKLY_BONUS} XP` : `Hedefe ${week.goal - week.done} gün`}
        </Text>
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${percent}%` }]} /></View>

      {!!next && !week.todayDone && (
        <Tap accessibilityRole="button" accessibilityLabel={`Önerilen program: ${next.title}`} onPress={() => onOpenProgram(next)} style={styles.nextButton}>
          <MaterialCommunityIcons name="play-circle-outline" size={22} color={colors.red} />
          <View style={{ flex: 1 }}>
            <Text style={styles.nextEyebrow}>{week.todayPlanned ? 'BUGÜNÜN PROGRAMI' : 'SIRADAKİ PROGRAM'}</Text>
            <Text style={styles.nextTitle} numberOfLines={1}>{next.title}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </Tap>
      )}
      {plan.limits.length > 0 && (
        <Text style={styles.limitNote}>Dikkat edilen bölge: {plan.limits.map(id => LIMIT_LABELS[id]).join(', ')}. Zorlayan hareketlerde uyarı görürsün.</Text>
      )}
    </View>
  );
}

// Kartın stilleri.
const getStyles = (/** @type {any} */ colors) => StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.lg, ...shadows.card },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  eyebrow: { color: colors.red, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 2 },
  status: { color: colors.text, fontSize: 18, fontWeight: '800' },
  editButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
  dayCol: { alignItems: 'center', gap: 6, flex: 1 },
  dayLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  dayLabelToday: { color: colors.text, fontWeight: '900' },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  dotPlanned: { borderColor: colors.red, borderWidth: 2, backgroundColor: 'transparent' },
  dotDone: { backgroundColor: colors.red, borderColor: colors.red },
  dotToday: { borderWidth: 3 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
  progressText: { color: colors.text, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progressHint: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.red },
  nextButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, padding: spacing.sm + 2, borderRadius: radius.sm + 2, backgroundColor: colors.surfaceRaised },
  nextEyebrow: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  nextTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  limitNote: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: spacing.sm },
  ctaRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', marginBottom: spacing.md },
  ctaIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  ctaTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 2 },
  ctaText: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  ctaButton: { minHeight: 44, borderRadius: radius.sm + 2, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  ctaButtonText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  dayPicker: { flexDirection: 'row', gap: 6, width: '100%', justifyContent: 'center', marginBottom: 6 },
  dayChip: { flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  dayChipOn: { backgroundColor: colors.red, borderColor: colors.red },
  dayChipText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  dayChipTextOn: { color: '#FFF' },
  pickerHint: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', marginBottom: 12 },
  limitTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  limitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 6 },
  limitChip: { paddingHorizontal: 12, minHeight: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  limitChipOn: { backgroundColor: colors.red, borderColor: colors.red },
  limitChipText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  error: { color: colors.red, textAlign: 'center', marginBottom: 8 },
});
