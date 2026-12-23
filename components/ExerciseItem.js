// components/ExerciseItem.js
// Program detayındaki tek hareket satırı: hareketin adı, set, tekrar, dinlenme ve açıklaması.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function ExerciseItem({ exercise }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const { name, purpose, sets, reps, rest, description } = exercise;

  return (
    <View style={styles.card}>
      <Text style={styles.name}>{name}</Text>

      <View style={styles.purposeRow}>
        <MaterialCommunityIcons name="target" size={15} color={colors.red} />
        <Text style={styles.purpose}>{purpose}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.setsPill}>
          <Text style={styles.setsText}>{sets} x {reps}</Text>
        </View>
        <View style={styles.restPill}>
          <MaterialCommunityIcons name="timer-sand" size={14} color={colors.muted} />
          <Text style={styles.restText}>Dinlenme {rest}</Text>
        </View>
      </View>

      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

// Tema renklerine göre satırın stilleri.
const getStyles = (colors) => StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.sm + 2 },
  name: { ...typography.title, fontSize: 18, color: colors.text },
  purposeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  purpose: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.red },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginVertical: 2 },
  setsPill: { backgroundColor: colors.red, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill },
  setsText: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  restPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  restText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  description: { ...typography.body, color: colors.muted },
});