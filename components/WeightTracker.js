// components/WeightTracker.js
// Profildeki "Kilo takibi" bölümü: güncel kilo, dönem içindeki değişim, hedef kilo ilerlemesi,
// tarihli grafik ve kayıt listesi. Kayıtlar profilin weightLog alanında tutulur ve hesapla eşitlenir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { saveProfile, saveWeight } from '../services/localStore';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { cleanWeightInput, dayKey, entriesInPeriod, formatChange, formatNumber, healthyWeightRange, isMinor, MAX_KG, MIN_KG, parseBodyWeight, shiftDay, targetError, targetProgress, weeklyTrend, weightEntries } from '../utils/bodyMetrics';
import { useDialog } from './DialogProvider';
import Tap from './TapPressable';
import WeightChart from './WeightChart';

/** @typedef {import('../utils/bodyMetrics').WeightEntry} WeightEntry */

const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const PERIODS = [{ days: 30, label: '30 gün' }, { days: 90, label: '90 gün' }, { days: 365, label: '1 yıl' }, { days: 0, label: 'Tümü' }];

/** "2026-12-23" → "23 Ara 2026" @param {string} day */
function dayLabel(day) {
  const [year, month, date] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}
/** Bugün ve dün için adıyla, diğerleri tarihle. @param {string} day @param {string} today */
const relativeDay = (day, today) => day === today ? 'Bugün' : day === shiftDay(today, -1) ? 'Dün' : dayLabel(day);

/**
 * @param {{
 *   uid: string,
 *   profile: import('../services/models').Profile,
 *   fatLoss: boolean,
 *   onChanged: () => void,
 * }} props fatLoss: tanıtımda "Yağ yakıp forma girmek" hedefini seçen kullanıcı
 */
export default function WeightTracker({ uid, profile, fatLoss, onChanged }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const alert = useDialog();
  const [days, setDays] = useState(90);
  const [selectedDay, setSelectedDay] = useState(/** @type {string | null} */ (null));
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState(/** @type {'weight' | 'target' | null} */ (null));
  const [text, setText] = useState('');
  const [day, setDay] = useState(() => dayKey());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const today = dayKey();
  const minor = isMinor(profile.age);
  const all = weightEntries(profile.weightLog);
  const shown = entriesInPeriod(all, days, today);
  const last = all.at(-1);
  const current = last?.kg ?? parseBodyWeight(profile.weight);
  // 18 yaşından küçüklere kilo hedefi koydurulmaz; yalnızca kayıt tutulur.
  const target = minor ? null : profile.targetWeight ?? null;
  const trend = weeklyTrend(all, today);
  const path = target !== null && current !== null ? targetProgress({ from: profile.targetFrom ?? current, current, target, trend }) : null;
  const change = shown.length > 1 ? shown[shown.length - 1].kg - shown[0].kg : null;
  // Yeşil yalnızca kullanıcının istediği yöndeki değişim için kullanılır.
  const wantsLoss = path ? path.losing : fatLoss && !minor;
  const wantsGain = path ? !path.losing : false;
  const good = change !== null && (wantsLoss && change <= -0.1 || wantsGain && change >= 0.1);
  const selected = shown.find(entry => entry.day === selectedDay);
  const rows = [...all].reverse().slice(0, showAll ? all.length : 5);
  const range = healthyWeightRange(profile.height);

  // Kilo ekleme penceresini bugünün tarihi ve son kiloyla açar.
  const openWeight = () => {
    setDay(today);
    setText(current !== null ? formatNumber(current) : '');
    setError('');
    setEditing('weight');
  };
  const openTarget = () => {
    setText(target !== null ? formatNumber(target) : '');
    setError('');
    setEditing('target');
  };
  const close = () => { if (!saving) setEditing(null); };

  /** @param {() => Promise<unknown>} action */
  const run = async action => {
    setSaving(true);
    try { await action(); setEditing(null); setSelectedDay(null); onChanged(); }
    catch (reason) { console.error('Kilo kaydı hatası:', reason); setError('Kaydedilemedi. Tekrar dene.'); }
    setSaving(false);
  };
  const submit = () => {
    if (saving) return;
    const kg = parseBodyWeight(text);
    if (editing === 'weight') {
      if (kg === null) { setError(`Kilonu ${MIN_KG}–${MAX_KG} kg arasında gir.`); return; }
      void run(() => saveWeight(uid, day, kg));
      return;
    }
    const problem = targetError({ target: kg, current, height: profile.height });
    if (problem) { setError(problem); return; }
    void run(() => saveProfile(uid, { targetWeight: kg, targetFrom: current }));
  };
  const removeTarget = () => { void run(() => saveProfile(uid, { targetWeight: null, targetFrom: null })); };

  // Onay sorup tek bir günün kaydını siler.
  const confirmRemove = (/** @type {WeightEntry} */ entry) => alert('Kayıt silinsin mi?', `${dayLabel(entry.day)} · ${formatNumber(entry.kg)} kg`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', icon: 'trash-can-outline', onPress: () => {
      setSelectedDay(null);
      saveWeight(uid, entry.day, null).then(onChanged).catch(() => alert('Silinemedi', 'Kaydın korunuyor. Tekrar dene.'));
    } },
  ], { icon: 'scale-bathroom' });

  return <View style={styles.card}>
    <View style={styles.heading}>
      <View style={styles.headingIcon}><MaterialCommunityIcons name="scale-bathroom" size={24} color={colors.red} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.eyebrow}>KİLO TAKİBİ</Text>
        <Text style={styles.title}>{fatLoss && !minor ? 'Yağ yakımını izle.' : 'Değişimini izle.'}</Text>
      </View>
    </View>

    {all.length === 0 ? <View style={styles.empty}>
      <Text style={styles.emptyTitle}>İlk tartınla başla.</Text>
      <Text style={[styles.small, { textAlign: 'center' }]}>Haftada bir iki kez, sabah aç karnına tartılıp buraya yaz. Kilonun zamanla nasıl değiştiğini grafikte görürsün.</Text>
    </View> : <>
      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>GÜNCEL KİLO</Text>
          <Text style={styles.heroValue} numberOfLines={1}>{formatNumber(last.kg)} <Text style={styles.unit}>kg</Text></Text>
          <Text style={styles.small}>{relativeDay(last.day, today)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.label}>{(PERIODS.find(period => period.days === days)?.label === 'Tümü' ? 'Toplam değişim' : `Son ${PERIODS.find(period => period.days === days)?.label}`).toLocaleUpperCase('tr-TR')}</Text>
          <View style={styles.changeRow}>
            {change !== null && <MaterialCommunityIcons name={change <= -0.05 ? 'trending-down' : change >= 0.05 ? 'trending-up' : 'minus'} size={20} color={good ? GOOD : colors.muted} />}
            <Text style={styles.changeValue}>{change === null ? '–' : `${formatChange(change)} kg`}</Text>
          </View>
          {trend !== null && <Text style={styles.small}>Haftada ort. {formatChange(trend)} kg</Text>}
        </View>
      </View>

      {path && target !== null && <View style={styles.target}>
        <View style={styles.targetRow}>
          <Text style={styles.targetText}>{path.reached ? 'Hedefine ulaştın!' : `Hedefe ${formatNumber(path.remaining)} kg kaldı`}</Text>
          <Text style={styles.targetPercent}>%{path.percent}</Text>
        </View>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: path.percent }} accessibilityLabel="Hedef kiloya ilerleme">
          <View style={[styles.fill, { width: `${path.percent}%` }]} />
        </View>
        <View style={styles.targetRow}>
          <Text style={styles.small}>Başlangıç {formatNumber(profile.targetFrom ?? last.kg)} kg</Text>
          <Text style={styles.small}>Hedef {formatNumber(target)} kg</Text>
        </View>
        {path.weeks !== null && <Text style={styles.small}>Bu tempoyla yaklaşık {path.weeks} hafta. Tahmindir, tempon değiştikçe güncellenir.</Text>}
      </View>}

      {trend !== null && trend < -1 && <View style={styles.warning}>
        <MaterialCommunityIcons name="alert-outline" size={20} color={WARN} />
        <Text style={styles.warningText}>Haftada 1 kg&apos;dan hızlı veriyorsun. Kas kaybetmemek için genelde haftada 0,5–1 kg önerilir. Böyle sürerse bir uzmana danış.</Text>
      </View>}

      <View style={styles.periods}>
        {PERIODS.map(period => <Pressable key={period.days} accessibilityRole="button" accessibilityState={{ selected: days === period.days }}
          onPress={() => { setDays(period.days); setSelectedDay(null); }} style={[styles.period, days === period.days && styles.periodOn]}>
          <Text style={[styles.periodText, days === period.days && styles.periodTextOn]}>{period.label}</Text>
        </Pressable>)}
      </View>
      {shown.length === 0 ? <Text style={[styles.small, styles.noData]}>Bu dönemde kayıt yok.</Text> : <>
        <Text style={styles.readout} accessibilityLiveRegion="polite">
          {selected ? <>{dayLabel(selected.day)} · <Text style={styles.readoutStrong}>{formatNumber(selected.kg)} kg</Text></>
            : shown.length > 1 ? 'Bir günü görmek için grafiğe dokun.' : 'İkinci kayıtla birlikte çizgi oluşacak.'}
        </Text>
        <WeightChart entries={shown} target={target} selectedDay={selected ? selected.day : null} onSelect={setSelectedDay} formatDay={entry => dayLabel(entry.day)} />
      </>}
    </>}

    <Tap onPress={openWeight} accessibilityRole="button" style={styles.primary}>
      <MaterialCommunityIcons name="plus" size={20} color="#FFF" />
      <Text style={styles.primaryText}>KİLO EKLE</Text>
    </Tap>
    {!minor && current !== null && <Tap haptic="selection" onPress={openTarget} accessibilityRole="button" style={styles.secondary}>
      <MaterialCommunityIcons name="flag-checkered" size={18} color={colors.text} />
      <Text style={styles.secondaryText}>{target === null ? 'Hedef kilo belirle' : 'Hedefi değiştir'}</Text>
    </Tap>}

    {all.length > 0 && <>
      <Text style={styles.listTitle}>Kayıtlar</Text>
      {rows.map(entry => {
        const previous = all[all.indexOf(entry) - 1];
        return <View key={entry.day} style={styles.row}>
          <Text style={styles.rowDay}>{relativeDay(entry.day, today)}</Text>
          <Text style={styles.rowChange}>{previous ? formatChange(entry.kg - previous.kg) : 'ilk kayıt'}</Text>
          <Text style={styles.rowValue}>{formatNumber(entry.kg)} kg</Text>
          <Pressable onPress={() => confirmRemove(entry)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${dayLabel(entry.day)} kaydını sil`}>
            <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.muted} />
          </Pressable>
        </View>;
      })}
      {all.length > 5 && <Pressable onPress={() => setShowAll(value => !value)} accessibilityRole="button" style={styles.more}>
        <Text style={styles.moreText}>{showAll ? 'Son 5 kaydı göster' : `Tüm kayıtları göster (${all.length})`}</Text>
      </Pressable>}
      <Text style={[styles.small, { marginTop: spacing.sm }]}>Kilon gün içinde su ve yemekle 1–2 kg oynayabilir. Tek tartıya değil, haftalık gidişe bak.</Text>
    </>}

    <Modal visible={editing !== null} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <ScrollView style={styles.sheet} contentContainerStyle={styles.sheetContent} bounces={false} keyboardShouldPersistTaps="handled">
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{editing === 'target' ? 'Hedef kilon' : 'Kilo ekle'}</Text>
            <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Kapat"><MaterialCommunityIcons name="close" size={26} color={colors.text} /></Pressable>
          </View>
          {editing === 'weight' && <View style={styles.dayRow}>
            <Tap haptic="selection" onPress={() => setDay(value => shiftDay(value, -1))} accessibilityRole="button" accessibilityLabel="Önceki gün" style={styles.dayButton}>
              <MaterialCommunityIcons name="chevron-left" size={24} color={colors.text} />
            </Tap>
            <Text style={styles.dayText} accessibilityLiveRegion="polite">{relativeDay(day, today)}</Text>
            <Tap haptic="selection" disabled={day >= today} onPress={() => setDay(value => shiftDay(value, 1))} accessibilityRole="button" accessibilityLabel="Sonraki gün" style={styles.dayButton}>
              <MaterialCommunityIcons name="chevron-right" size={24} color={day >= today ? colors.border : colors.text} />
            </Tap>
          </View>}
          <View style={styles.inputRow}>
            <TextInput style={styles.input} value={text} onChangeText={value => { setText(cleanWeightInput(value)); setError(''); }} keyboardType="decimal-pad" autoFocus selectTextOnFocus
              placeholder="72,5" placeholderTextColor={colors.muted} accessibilityLabel={editing === 'target' ? 'Hedef kilo (kg)' : 'Kilo (kg)'} onSubmitEditing={submit} />
            <Text style={styles.inputUnit}>kg</Text>
          </View>
          {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>
            : editing === 'target' && range ? <Text style={styles.hint}>Boyuna göre normal aralık {formatNumber(range.min)}–{formatNumber(range.max)} kg.</Text>
            : editing === 'weight' && all.some(entry => entry.day === day) ? <Text style={styles.hint}>Bu günün kaydı var; yenisi onun yerine geçer.</Text> : null}
          <Tap onPress={submit} disabled={saving} accessibilityRole="button" style={styles.primary}>
            {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryText}>KAYDET</Text>}
          </Tap>
          {editing === 'target' && target !== null && <Pressable onPress={removeTarget} disabled={saving} accessibilityRole="button" style={styles.more}>
            <Text style={styles.moreText}>Hedefi kaldır</Text>
          </Pressable>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}

// Durum renkleri; her zaman yazı ve simgeyle birlikte kullanılır.
const GOOD = '#1E9E74';
const WARN = '#D0912B';

// Bölümün stilleri.
const getStyles = (/** @type {any} */ colors) => StyleSheet.create({
  card: { marginHorizontal: spacing.lg, padding: spacing.md, marginBottom: spacing.xl, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  heading: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  headingIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.surfaceRaised, justifyContent: 'center', alignItems: 'center' },
  eyebrow: { color: colors.red, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 22, fontWeight: '900', marginTop: 2 },
  small: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  label: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  empty: { alignItems: 'center', gap: 8, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  hero: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  heroValue: { color: colors.text, fontSize: 40, lineHeight: 48, fontWeight: '900' },
  unit: { color: colors.muted, fontSize: 18, fontWeight: '500' },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 48 },
  changeValue: { color: colors.text, fontSize: 20, fontWeight: '800' },
  target: { marginTop: spacing.md, padding: 14, gap: 8, borderRadius: radius.md, backgroundColor: colors.background },
  targetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  targetText: { color: colors.text, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  targetPercent: { color: colors.text, fontSize: 15, fontWeight: '800' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.red },
  warning: { flexDirection: 'row', gap: 10, marginTop: spacing.md, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: WARN },
  warningText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 18 },
  periods: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: 12, padding: 4, marginTop: spacing.md },
  period: { flex: 1, minHeight: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 9 },
  periodOn: { backgroundColor: colors.surfaceRaised },
  periodText: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  periodTextOn: { color: colors.text, fontWeight: '800' },
  noData: { textAlign: 'center', paddingVertical: spacing.xl },
  readout: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 14, marginBottom: 6 },
  readoutStrong: { color: colors.text, fontWeight: '800' },
  primary: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: radius.md, backgroundColor: colors.red, marginTop: spacing.md },
  primaryText: { color: '#FFF', fontSize: 15, fontWeight: '900', letterSpacing: 1 },
  secondary: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised, marginTop: 10 },
  secondaryText: { color: colors.text, fontSize: 14, fontWeight: '800' },
  listTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: spacing.lg, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowDay: { flex: 1, color: colors.text, fontSize: 14 },
  rowChange: { color: colors.muted, fontSize: 13, fontVariant: ['tabular-nums'] },
  rowValue: { minWidth: 70, textAlign: 'right', color: colors.text, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  more: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: colors.red, fontSize: 14, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  sheet: { flexGrow: 0, backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  sheetContent: { padding: spacing.lg, paddingBottom: 36 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sheetTitle: { ...typography.display, fontSize: 24, color: colors.text },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.md, backgroundColor: colors.background, padding: 4, marginBottom: spacing.md },
  dayButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dayText: { color: colors.text, fontSize: 16, fontWeight: '800' },
  inputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  input: { width: 110, paddingVertical: 12, color: colors.text, fontSize: 34, fontWeight: '900', textAlign: 'right' },
  inputUnit: { color: colors.muted, fontSize: 18, fontWeight: '600', width: 110 },
  error: { color: colors.red, fontSize: 13, lineHeight: 18, marginTop: 10, textAlign: 'center' },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 10, textAlign: 'center' },
});
