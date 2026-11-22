// screens/WelcomeScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext'; // YENİ: Motoru çağırıyoruz

export default function WelcomeScreen({ navigation }) {
  const { colors } = useTheme(); // YENİ: Aktif renkleri alıyoruz
  const styles = getStyles(colors); // YENİ: Stilleri bu renklere göre oluşturuyoruz

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="boxing-glove" size={100} color={colors.red} />
        </View>
        
        <Text style={styles.title}>BOKS S&C</Text>
        <Text style={styles.subtitle}>
          Ringe hazırlıksız çıkma. Patlayıcı güç, dayanıklılık ve hız için ihtiyacın olan tüm kondisyon programları cebinde.
        </Text>
      </View>

      <View style={styles.bottom}>
        <Pressable 
          style={styles.button} // BU SATIRI EKLEDİK
          onPress={() => {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          }}
        >
          <Text style={styles.buttonText}>Ringe Çık</Text>
          <MaterialCommunityIcons name="arrow-right" size={24} color="#FFF" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// YENİ: Stiller artık dinamik. Colors motoruna göre şekil alıyor.
const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  iconWrap: { marginBottom: spacing.xl, ...shadows.card },
  title: { ...typography.display, fontSize: 42, marginBottom: spacing.sm, textAlign: 'center', color: colors.text },
  subtitle: { ...typography.body, fontSize: 16, textAlign: 'center', opacity: 0.8, color: colors.muted },
  bottom: { padding: spacing.xl, paddingBottom: spacing.xl * 2 },
  button: { flexDirection: 'row', backgroundColor: colors.red, paddingVertical: 18, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: 10, ...shadows.card },
  buttonText: { color: '#FFF', fontSize: 20, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 },
});