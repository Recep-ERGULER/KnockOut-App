// screens/LegalScreen.js
// Gizlilik Politikası ve Kullanım Koşulları. Giriş yapmadan da açılabilir (kayıt ekranından).
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fillLegal, LEGAL_UPDATED, PRIVACY, TERMS } from '../data/legal';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

/** @param {{ navigation: any, route: { params?: { doc?: string } } }} props */
export default function LegalScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const doc = route.params?.doc === 'terms' ? TERMS : PRIVACY;
  return <SafeAreaView style={styles.container} edges={['top']}>
    <View style={styles.header}>
      <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={8}>
        <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>{doc.title}</Text>
      <View style={{ width: 28 }} />
    </View>
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <Text style={styles.updated}>Son güncelleme: {LEGAL_UPDATED}</Text>
      {doc.sections.map(section => <View key={section.heading} style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>{section.heading}</Text>
        {section.paragraphs.map((paragraph, index) => <Text key={index} style={styles.paragraph}>{fillLegal(paragraph)}</Text>)}
      </View>)}
    </ScrollView>
  </SafeAreaView>;
}

// Ekranın stilleri.
const getStyles = colors => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.title, fontSize: 20, color: colors.text, flex: 1, textAlign: 'center' },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  updated: { color: colors.muted, fontSize: 13, marginBottom: spacing.md },
  section: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm },
  heading: { ...typography.title, fontSize: 16, color: colors.text },
  paragraph: { color: colors.text, fontSize: 14, lineHeight: 21, opacity: 0.9 },
});
