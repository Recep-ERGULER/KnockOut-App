// components/BmiCard.js
// Vücut kütle indeksi (VKİ) kartı: değer, yetişkin aralığı, renkli çubuk ve boya göre normal kilo aralığı.
// Tanıtımdaki boy/kilo sorusunda (compact) ve profil ekranında kullanılır. 18 yaşından küçüklerde
// yetişkin aralıkları geçerli olmadığı için yalnızca değer gösterilir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { BMI_BANDS, bmiBand, bmiPosition, bodyMassIndex, formatNumber, healthyWeightRange, isMinor } from '../utils/bodyMetrics';

// Aralık renkleri; her zaman aralığın adıyla birlikte gösterilir.
const BAND_COLORS = { under: '#4C8DD6', normal: '#1E9E74', over: '#D0912B', obese: '#D9534F' };

/**
 * @param {{
 *   height?: string | number,
 *   weight?: string | number,
 *   age?: string | number,
 *   compact?: boolean,
 *   onAddInfo?: () => void,
 *   style?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 * }} props onAddInfo: boy veya kilo eksikse gösterilen "bilgilerini ekle" düğmesi
 */
export default function BmiCard({ height, weight, age, compact = false, onAddInfo, style }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const bmi = bodyMassIndex(height, weight);
  const missing = !height || !weight;

  if (bmi === null) return <View style={[styles.card, styles.emptyRow, style]}>
    <MaterialCommunityIcons name="human-male-height-variant" size={26} color={colors.muted} />
    <View style={{ flex: 1 }}>
      <Text style={styles.label}>KÜTLE İNDEKSİ (VKİ)</Text>
      <Text style={styles.note}>{missing ? 'Boyunu ve kilonu girince burada hesaplanır.' : 'Bu boy ve kiloyla hesaplanamadı. Değerleri kontrol et.'}</Text>
    </View>
    {onAddInfo && <Text style={styles.link} onPress={onAddInfo} accessibilityRole="button" suppressHighlighting>{missing ? 'Ekle' : 'Düzelt'}</Text>}
  </View>;

  const minor = isMinor(age);
  const band = bmiBand(bmi);
  const range = healthyWeightRange(height);
  return <View style={[styles.card, style]}>
    <View style={styles.top} accessible accessibilityLiveRegion="polite"
      accessibilityLabel={`Vücut kütle indeksin ${formatNumber(bmi)}${minor ? '' : `, ${band.label}`}`}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>KÜTLE İNDEKSİN (VKİ)</Text>
        <Text style={[styles.value, compact && styles.valueCompact]}>{formatNumber(bmi)}</Text>
      </View>
      {!minor && <View style={styles.pill}>
        <View style={[styles.pillDot, { backgroundColor: BAND_COLORS[band.id] }]} />
        <Text style={styles.pillText}>{band.label}</Text>
      </View>}
    </View>

    {!minor && <View style={styles.scale} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={styles.bar}>
        {BMI_BANDS.map((item, index) => <View key={item.id} style={[styles.segment, { flex: item.to - item.from, backgroundColor: BAND_COLORS[item.id], opacity: item.id === band.id ? 1 : 0.35 },
          index === 0 && styles.segmentFirst, index === BMI_BANDS.length - 1 && styles.segmentLast]} />)}
      </View>
      <View style={[styles.marker, { left: `${bmiPosition(bmi) * 100}%` }]} />
      <View style={styles.ticks}>
        {[18.5, 25, 30].map(limit => <Text key={limit} style={[styles.tick, { left: `${bmiPosition(limit) * 100}%` }]}>{formatNumber(limit)}</Text>)}
      </View>
    </View>}

    {minor
      ? <Text style={styles.note}>18 yaşından küçüklerde bu değer yaşa ve cinsiyete göre yorumlanır; yetişkin aralıkları kullanılmaz. Merak ettiğini doktoruna sorabilirsin.</Text>
      : <>
        {range && <Text style={styles.range}>Boyuna göre normal aralık: <Text style={styles.rangeStrong}>{formatNumber(range.min)}–{formatNumber(range.max)} kg</Text></Text>}
        <Text style={styles.note}>{compact
          ? 'Kas ve yağı ayırt etmez; genel bir göstergedir.'
          : 'VKİ yetişkinler için genel bir göstergedir, kas ile yağı ayırt etmez. Kaslı sporcularda olduğundan yüksek çıkabilir ve tıbbi değerlendirme yerine geçmez.'}</Text>
      </>}
  </View>;
}

// Kartın stilleri.
const getStyles = (/** @type {any} */ colors) => StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  value: { ...typography.display, fontSize: 44, lineHeight: 52, color: colors.text, fontVariant: ['tabular-nums'] },
  valueCompact: { fontSize: 34, lineHeight: 42 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  pillDot: { width: 9, height: 9, borderRadius: 5 },
  pillText: { color: colors.text, fontSize: 14, fontWeight: '800' },
  scale: { marginTop: spacing.sm, marginBottom: spacing.sm },
  bar: { flexDirection: 'row', gap: 2, height: 10 },
  segment: { height: 10 },
  segmentFirst: { borderTopLeftRadius: 5, borderBottomLeftRadius: 5 },
  segmentLast: { borderTopRightRadius: 5, borderBottomRightRadius: 5 },
  marker: { position: 'absolute', top: -4, marginLeft: -3, width: 6, height: 18, borderRadius: 3, backgroundColor: colors.text, borderWidth: 1, borderColor: colors.surface },
  ticks: { height: 16, marginTop: 5 },
  tick: { position: 'absolute', width: 40, marginLeft: -20, textAlign: 'center', color: colors.muted, fontSize: 11, fontVariant: ['tabular-nums'] },
  range: { color: colors.text, fontSize: 13, lineHeight: 19 },
  rangeStrong: { fontWeight: '800' },
  note: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  link: { color: colors.red, fontSize: 14, fontWeight: '800', padding: spacing.sm },
});
