// components/CategoryCard.js
// Ana sayfadaki program kartı: programın adı, hareket sayısı ve kısa bilgileri gösterir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useId, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

// Programa dokununca onPress çağrılır (ana sayfa detay ekranını açar).
export default function CategoryCard({ category = {}, onPress }) {
  const { colors, isDarkMode } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDarkMode), [colors, isDarkMode]);
  const gradientId = `card${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const accent = /^#[0-9a-f]{6}$/i.test(category.accent || '') ? category.accent : '#FF646C';
  const icon = Object.prototype.hasOwnProperty.call(MaterialCommunityIcons.glyphMap, category.icon || '') ? category.icon : 'dumbbell';
  const count = Array.isArray(category.exercises) ? category.exercises.length : 0;
  const title = category.title || 'Antrenman';

  return <Pressable onPress={onPress} accessibilityRole="button"
    accessibilityLabel={`${title}. ${category.duration || ''}. ${count} egzersiz. ${category.level || ''}.`}
    accessibilityHint="Programın ayrıntılarını açar"
    style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.985 }], borderColor: accent }]}>
      
    <View style={styles.clip}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" viewBox="0 0 400 165" preserveAspectRatio="xMidYMid slice">
          <Defs><LinearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor={colors.surface} /><Stop offset="0.6" stopColor={colors.surface} /><Stop offset="1" stopColor={accent} stopOpacity={isDarkMode ? 0.25 : 0.13} /></LinearGradient></Defs>
          <Rect width="400" height="165" fill={`url(#${gradientId})`} />
          <Path d="M270 -30 L180 200 M320 -30 L230 200 M370 -30 L280 200 M420 -30 L330 200" stroke={accent} strokeWidth="1" opacity="0.12" />
          <Circle cx="366" cy="65" r="83" stroke={accent} strokeWidth="1" fill="none" opacity="0.18" />
          <Circle cx="366" cy="65" r="60" stroke={accent} strokeWidth="10" fill="none" opacity="0.06" />
        </Svg>
        <MaterialCommunityIcons name={icon} size={105} color={accent} style={styles.watermark} />
      </View>
      <View style={[styles.tape, { backgroundColor: accent }]} />
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={[styles.iconWrap, { borderColor: accent + '50' }]}><MaterialCommunityIcons name={icon} size={25} color={isDarkMode ? accent : colors.red} /></View>
          <View style={styles.heading}>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <Text style={styles.goal} numberOfLines={2}>{category.goal || 'Kendi hedefin. Kendi ritmin.'}</Text>
          </View>
          <View style={styles.arrow}><MaterialCommunityIcons name="arrow-top-right" size={20} color={isDarkMode ? accent : colors.red} /></View>
        </View>
        <View style={styles.metaRow}>
          <Chip icon="dumbbell" label={`${count} egzersiz`} styles={styles} />
          <Chip icon="timer-outline" label={String(category.duration || '—')} styles={styles} />
          <Chip icon="signal" label={category.level || 'Özel'} styles={styles} />
        </View>
      </View>
    </View>
  </Pressable>;
}

// Kartın altındaki küçük bilgi etiketi (simge + yazı).
function Chip({ icon, label, styles }) {
  return <View style={styles.chip}><MaterialCommunityIcons name={icon} size={13} color={styles.chipText.color} /><Text style={styles.chipText}>{label}</Text></View>;
}

// Tema renklerine göre kartın stilleri.
const getStyles = (colors, dark) => StyleSheet.create({
  card: { borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: dark ? 0.15 : 0.06, shadowRadius: 7, elevation: 0 },
  clip: { borderRadius: 17, overflow: 'hidden', flexDirection: 'row' },
  tape: { width: 4, alignSelf: 'stretch' },
  content: { flex: 1, padding: 14, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 20, lineHeight: 25, fontWeight: '800', letterSpacing: -0.4 },
  goal: { color: dark ? '#B5B7C2' : '#626570', fontSize: 12, lineHeight: 17 },
  arrow: { width: 27, height: 32, alignItems: 'center', justifyContent: 'center' },
  watermark: { position: 'absolute', right: 1, top: 15, opacity: dark ? 0.08 : 0.055, transform: [{ rotate: '-16deg' }] },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%', backgroundColor: colors.surfaceRaised, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  chipText: { flexShrink: 1, color: colors.text, fontSize: 11, fontWeight: '600' },
});