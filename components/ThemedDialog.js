// components/ThemedDialog.js
// Temaya uygun açılır pencere (Modal): simge, başlık, mesaj ve butonlar.
// DialogProvider ve diğer ekranlar bu bileşeni kullanır.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';

/**
 * @typedef {Object} DialogAction
 * @property {string} label
 * @property {() => void} onPress
 * @property {'primary' | 'secondary' | 'danger'} [variant]
 * @property {string} [icon] MaterialCommunityIcons adı
 */

/**
 * @param {{
 *   visible: boolean,
 *   onClose: () => void,
 *   icon?: string,
 *   eyebrow?: string,
 *   title: string,
 *   message?: string,
 *   children?: import('react').ReactNode,
 *   actions: DialogAction[],
 * }} props
 */
export default function ThemedDialog({ visible, onClose, icon = 'information-outline', eyebrow, title, message, children, actions }) {
  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors, isDarkMode);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Pencereyi kapat" accessibilityRole="button">
        <SafeAreaView style={styles.safe}>
          {/* Kartın içine dokunmak pencereyi kapatmaz. */}
          <Pressable onPress={() => {}} accessible={false}>
            <ScrollView bounces={false} contentContainerStyle={styles.card}>
              <View style={styles.topLine} />
              <View style={styles.iconOuter}>
                <View style={styles.iconInner}>
                  <MaterialCommunityIcons name={icon} size={34} color={colors.red} />
                </View>
              </View>
              {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {!!message && <Text style={styles.message}>{message}</Text>}
              {children}
              <View style={styles.actions}>
                {actions.map(action => {
                  const variant = action.variant || 'secondary';
                  return (
                    <Pressable key={action.label} onPress={action.onPress} accessibilityRole="button"
                      style={({ pressed }) => [styles.button, styles[variant], pressed && styles.pressed]}>
                      {!!action.icon && <MaterialCommunityIcons name={action.icon} size={19} color={variant === 'primary' ? '#FFFFFF' : variant === 'danger' ? colors.red : colors.text} />}
                      <Text style={[styles.buttonText, variant === 'primary' && styles.primaryText, variant === 'danger' && styles.dangerText]}>{action.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </Pressable>
        </SafeAreaView>
      </Pressable>
    </Modal>
  );
}

// Pencerenin stilleri.
const getStyles = (colors, isDarkMode) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 24 },
  safe: { width: '100%', maxWidth: 390, alignSelf: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 26, borderWidth: 1, borderColor: colors.border, padding: 24, alignItems: 'center', overflow: 'hidden' },
  topLine: { position: 'absolute', top: 0, width: 64, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: colors.red, alignSelf: 'center' },
  iconOuter: { width: 84, height: 84, borderRadius: 42, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 3, marginBottom: 18 },
  iconInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: colors.red, fontSize: 11, fontWeight: '800', letterSpacing: 1.8, textAlign: 'center', marginBottom: 8 },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  message: { color: isDarkMode ? '#B5B7C2' : '#55585F', fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 18 },
  actions: { width: '100%', gap: 10, marginTop: 6 },
  button: { width: '100%', minHeight: 48, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1 },
  primary: { backgroundColor: colors.red, borderColor: colors.red },
  secondary: { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
  danger: { backgroundColor: 'transparent', borderColor: colors.red },
  pressed: { opacity: 0.85 },
  buttonText: { color: colors.text, fontWeight: '800', fontSize: 15, flexShrink: 1, textAlign: 'center' },
  primaryText: { color: '#FFFFFF' },
  dangerText: { color: colors.red },
});
