// components/CautionBadge.js
// Sakatlık/ağrı bölgesi uyarısı: sarı rozet ve kısa çalışma notu. Engellemez, yalnızca bilgi verir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

/** @param {boolean} isDarkMode */
export const cautionPalette = isDarkMode => isDarkMode
  ? { text: '#F4B740', background: 'rgba(244,183,64,0.14)', border: 'rgba(244,183,64,0.35)' }
  : { text: '#8A5A00', background: '#FFF3D6', border: '#F0D08A' };

/**
 * @param {{ cautions: { id: string, label: string, tip?: string }[], showTips?: boolean, compact?: boolean, note?: string }} props
 */
export default function CautionBadge({ cautions, showTips = true, compact = false, note }) {
  const { isDarkMode } = useTheme();
  if (!cautions?.length) return null;
  const palette = cautionPalette(isDarkMode);
  const label = `Dikkat: ${cautions.map(c => c.label).join(', ')}`;
  return (
    <View style={[styles.wrap, { backgroundColor: palette.background, borderColor: palette.border }, compact && styles.compact]}
      accessible accessibilityLabel={`${label}. ${note || ''} ${showTips ? cautions.map(c => c.tip).join(' ') : ''}`}>
      <View style={styles.row}>
        <MaterialCommunityIcons name="alert-outline" size={16} color={palette.text} />
        <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      </View>
      {!!note && <Text style={[styles.tip, { color: palette.text }]}>{note}</Text>}
      {showTips && cautions.map(c => !!c.tip && (
        <Text key={c.id} style={[styles.tip, { color: palette.text }]}>{c.tip}</Text>
      ))}
    </View>
  );
}

// Rozetin stilleri.
const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, gap: 4, marginTop: 10 },
  compact: { alignSelf: 'flex-start', paddingVertical: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 13, fontWeight: '800' },
  tip: { fontSize: 13, lineHeight: 18 },
});
