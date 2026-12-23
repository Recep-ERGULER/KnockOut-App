// components/RankLadder.js
// Rütbe yolu: rütbe kartına dokununca alttan açılır. Bütün rütbeler sırayla listelenir;
// soldaki kırmızı şerit ne kadarının tamamlandığını, her satır kalan puanı gösterir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatXp, LEGACY_POINTS, rankSteps, WEEKLY_BONUS } from '../services/progress';
import { radius, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import Tap from './TapPressable';

/** @param {{ visible: boolean, onClose: () => void, xp: number }} props */
export default function RankLadder({ visible, onClose, xp }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const steps = rankSteps(xp);
  const currentIndex = steps.findIndex(step => step.current);
  const next = steps[currentIndex + 1];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Rütbe yolunu kapat" />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>RÜTBE YOLU</Text>
              <Text accessibilityRole="header" style={styles.title}>{formatXp(xp)} XP</Text>
              <Text style={styles.subtitle}>
                {next ? `${next.title} için ${formatXp(next.remaining)} XP kaldı` : 'Zirvedesin. Bütün rütbeleri tamamladın.'}
              </Text>
            </View>
            <Tap haptic="selection" onPress={onClose} accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={10} style={styles.close}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </Tap>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {steps.map(step => {
              const last = step.index === steps.length - 1;
              const status = step.current ? (last ? 'Şu an buradasın' : `Şu an buradasın · %${Math.floor(step.fill * 100)}`)
                : step.reached ? 'Tamamlandı'
                : `${formatXp(step.remaining)} XP kaldı · ≈ ${Math.ceil(step.remaining / LEGACY_POINTS)} tam antrenman`;
              return (
                <View key={step.title} style={styles.row}
                  accessible accessibilityLabel={`${step.title}, ${formatXp(step.min)} XP. ${status}`}>
                  {/* Sol sütun: rütbe düğümü ve bir sonraki rütbeye uzanan kırmızı şerit. */}
                  <View style={styles.rail}>
                    <View style={[styles.node, step.reached && styles.nodeReached, step.current && styles.nodeCurrent]}>
                      <MaterialCommunityIcons
                        name={step.reached && !step.current ? 'check-bold' : step.reached ? step.icon : 'lock-outline'}
                        size={step.current ? 22 : 18}
                        color={step.reached ? '#FFF' : colors.muted} />
                    </View>
                    {!last && <View style={styles.track}>
                      <View style={[styles.fill, { height: `${step.fill * 100}%` }]} />
                    </View>}
                  </View>

                  <View style={[styles.body, step.current && styles.bodyCurrent, last && { marginBottom: 0 }]}>
                    <View style={styles.titleRow}>
                      <MaterialCommunityIcons name={step.icon} size={18} color={step.reached ? step.color : colors.muted} />
                      <Text style={[styles.rankTitle, !step.reached && { color: colors.muted }]}>{step.title}</Text>
                      <Text style={styles.threshold}>{formatXp(step.min)} XP</Text>
                    </View>
                    <Text style={[styles.status, step.current && { color: colors.red }]}>{status}</Text>
                    {step.current && !last && <View style={styles.miniTrack}>
                      <View style={[styles.miniFill, { width: `${step.fill * 100}%` }]} />
                    </View>}
                  </View>
                </View>
              );
            })}

            <View style={styles.howTo}>
              <Text style={styles.howToTitle}>Puan nasıl kazanılır?</Text>
              <Text style={styles.howToText}>Tam bitirilen antrenman {LEGACY_POINTS} puan, yarısı 125 puan. Planındaki gün sayısını tutturduğun her hafta +{WEEKLY_BONUS} bonus.</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const NODE = 40;
const getStyles = (/** @type {any} */ colors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', backgroundColor: colors.background, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, marginTop: 10, marginBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  eyebrow: { color: colors.red, fontSize: 11, fontWeight: '800', letterSpacing: 1.8, marginBottom: 2 },
  title: { color: colors.text, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'] },
  subtitle: { color: colors.muted, fontSize: 14, fontWeight: '600', marginTop: 2 },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  list: { paddingBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  rail: { width: NODE, alignItems: 'center', marginRight: spacing.md },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  nodeReached: { backgroundColor: colors.red, borderColor: colors.red },
  nodeCurrent: { borderColor: colors.redDark, borderWidth: 4, transform: [{ scale: 1.08 }] },
  track: { flex: 1, width: 6, minHeight: 28, borderRadius: 3, backgroundColor: colors.surfaceRaised, marginVertical: 4, overflow: 'hidden' },
  fill: { width: '100%', backgroundColor: colors.red, borderRadius: 3 },
  body: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md },
  bodyCurrent: { borderColor: colors.red, borderWidth: 1.5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rankTitle: { color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 },
  threshold: { color: colors.muted, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  status: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: 4 },
  miniTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden', marginTop: 8 },
  miniFill: { height: '100%', borderRadius: 3, backgroundColor: colors.red },
  howTo: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginTop: spacing.sm },
  howToTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginBottom: 4 },
  howToText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
