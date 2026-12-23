// components/GuestGate.js
// Misafir kullanıcıya kilitli bir bölümü anlatan ve hesap oluşturmaya çağıran kart.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

/**
 * @param {{ title: string, body: string, onCreate: () => void, compact?: boolean, icon?: string }} props
 */
export default function GuestGate({ title, body, onCreate, compact = false, icon = 'lock-outline' }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return <View style={[styles.card, compact && styles.compact]}>
    <View style={styles.iconWrap}><MaterialCommunityIcons name={/** @type {any} */ (icon)} size={compact ? 24 : 34} color={colors.red} /></View>
    <Text style={[styles.title, compact && { fontSize: 18 }]}>{title}</Text>
    <Text style={styles.body}>{body}</Text>
    <Pressable onPress={onCreate} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}>
      <MaterialCommunityIcons name="account-plus" size={20} color="#FFF" />
      <Text style={styles.buttonText}>ÜCRETSİZ HESAP OLUŞTUR</Text>
    </Pressable>
    <Text style={styles.small}>Şu ana kadarki antrenmanların hesabına taşınır.</Text>
  </View>;
}

// Kartın stilleri.
const getStyles = colors => StyleSheet.create({
  card: { alignItems: 'center', padding: spacing.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  compact: { padding: spacing.md },
  iconWrap: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, marginBottom: spacing.md },
  title: { ...typography.display, fontSize: 24, color: colors.text, textAlign: 'center' },
  body: { ...typography.body, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
  button: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.red, marginTop: spacing.lg },
  buttonText: { color: '#FFF', fontSize: 15, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 },
  small: { color: colors.muted, fontSize: 12, marginTop: spacing.sm, textAlign: 'center' },
});
