// screens/SettingsScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useEffect } from 'react';
import Animated, { Easing, interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import ThemeToggle from '../components/ThemeToggle';
import { SafeAreaView } from 'react-native-safe-area-context';
import { darkColors, lightColors, radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Çıkış yapmak için Firebase araçları
import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';

const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);

export default function SettingsScreen({ navigation }) {
  const { isDarkMode, setIsDarkMode, colors } = useTheme(); 
  const appearance = useSharedValue(isDarkMode ? 1 : 0);
  useEffect(() => {
    appearance.set(withTiming(isDarkMode ? 1 : 0, {
      duration: 100, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System,
    }));
  }, [isDarkMode, appearance]);
  const backgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(appearance.get(), [0, 1], [lightColors.background, darkColors.background]),
  }));
  
  const styles = getStyles(colors);

  // Çıkış yapma fonksiyonu
  const handleLogout = async () => {
    try {
      await signOut(auth);
      // Çıkış yaptıktan sonra Welcome (veya Login) ekranına dön
      // Expo Router's auth guard removes protected screens. Local data stays scoped to UID.
    } catch (error) {
      console.error("Çıkış hatası:", error);
    }
  };
  return (
    <AnimatedSafeAreaView style={[styles.container, backgroundStyle]} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Ayarlar</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>GÖRÜNÜM</Text>
        <View style={styles.settingRow}>
          <View style={styles.appearanceCopy}>
            <Text style={styles.settingText}>Karanlık Tema</Text>
            <Text style={styles.appearanceHint}>{isDarkMode ? 'Gece görünümü açık' : 'Aydınlık görünüm açık'}</Text>
          </View>
          <ThemeToggle
            value={isDarkMode} 
            onChange={value => setIsDarkMode(value).catch(() => Alert.alert('Kaydedilemedi', 'Tema tercihi kaydedilemedi.'))}
          />
        </View>
      </View>

      {/* YENİ EKLENEN BÖLÜM: DESTEK VE S.S.S */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>DESTEK</Text>
        <TouchableOpacity 
          style={styles.settingRow} 
          onPress={() => navigation.navigate('FAQ')}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="frequently-asked-questions" size={24} color={colors.red} />
            <Text style={styles.settingText}>Sıkça Sorulan Sorular</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
        </TouchableOpacity>
      </View>
      
      {/* Boşluğu doldurup butonu aşağı itiyoruz */}
      <View style={{ flex: 1 }} />

      {/* ÇIKIŞ BUTONU */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <MaterialCommunityIcons name="logout" size={24} color={colors.red} />
        <Text style={styles.logoutText}>HESAPTAN ÇIKIŞ YAP</Text>
      </TouchableOpacity>
      
      <Text style={styles.versionInfo}>Boks S&C v1.0.0</Text>
    </AnimatedSafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  title: { ...typography.display, fontSize: 32, color: colors.text },
  section: { marginTop: spacing.xl, paddingHorizontal: spacing.md },
  sectionTitle: { ...typography.body, fontSize: 13, fontWeight: 'bold', color: colors.muted, marginBottom: spacing.sm, marginLeft: spacing.sm, letterSpacing: 1 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  settingText: { ...typography.title, fontSize: 16, color: colors.text },
  appearanceCopy: { flex: 1, gap: 5, paddingRight: 12 },
  appearanceHint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  
  // Çıkış butonu stilleri
  logoutButton: { backgroundColor: colors.surface, marginHorizontal: spacing.md, marginBottom: spacing.md, flexDirection: 'row', padding: spacing.md, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.red },
  logoutText: { ...typography.title, color: colors.red, fontSize: 16 },
  
  versionInfo: { ...typography.body, textAlign: 'center', marginBottom: spacing.xl, color: colors.muted, opacity: 0.5 },
});
