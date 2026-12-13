// components/RankLadder.js
// Rütbeler ekranı: rütbe kartına dokununca tam ekran açılır. Her rütbe büyük bir kart;
// kartlar sağa sola kaydırılır. Kartın kenarındaki kırmızı şerit o rütbede ne kadar
// ilerlendiğini, alttaki liste sıradaki rütbelere ne kadar kaldığını gösterir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { formatXp, LEGACY_POINTS, rankSteps, WEEKLY_BONUS } from '../services/progress';
import { radius, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import Tap, { tapFeedback } from './TapPressable';

/** Kartlar arası boşluk ve iki yanda görünen komşu kart payı. */
const GAP = 12;
const PEEK = 38;

/** @param {{ visible: boolean, onClose: () => void, xp: number }} props */
export default function RankLadder({ visible, onClose, xp }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {/* İçerik her açılışta yeniden kurulur: kaydırma şu anki rütbeden başlar. */}
      {visible && <LadderContent xp={xp} onClose={onClose} colors={colors} />}
    </Modal>
  );
}

/** @param {{ xp: number, onClose: () => void, colors: any }} props */
function LadderContent({ xp, onClose, colors }) {
  const styles = getStyles(colors);
  const { width, height } = useWindowDimensions();
  const steps = rankSteps(xp);
  const currentIndex = Math.max(0, steps.findIndex(step => step.current));
  const [active, setActive] = useState(currentIndex);
  const listRef = useRef(/** @type {any} */ (null));

  const cardWidth = Math.min(340, width - 2 * (PEEK + GAP));
  const interval = cardWidth + GAP;
  const side = (width - interval) / 2;
  const cardHeight = Math.max(390, Math.min(440, height * 0.5));
  const upcoming = steps.filter(step => !step.reached);

  // Kaydırma konumu UI iş parçacığında izlenir: kartların büyüyüp küçülmesi parmakla
  // birlikte, gecikmesiz olur. Ortadaki kart değişince noktalar güncellenir ve hafif titrer.
  const count = steps.length;
  const scrollX = useSharedValue(currentIndex * interval);
  const centered = useSharedValue(currentIndex);
  // Titreşim yalnızca kart parmakla değiştirilince ya da noktaya basınca hedef karta varınca olur:
  // açılışta ve uzaktaki karta kayarken aradaki her kartta titremez.
  const openedAt = useRef(0);
  useEffect(() => { openedAt.current = Date.now(); }, []);
  const jumpTarget = useRef(-1);
  const changeActive = (/** @type {number} */ index) => {
    setActive(index);
    if (!openedAt.current || Date.now() - openedAt.current < 400) return;
    if (jumpTarget.current >= 0) {
      if (index !== jumpTarget.current) return;
      jumpTarget.current = -1;
    }
    tapFeedback('selection');
  };
  const clearJump = () => { jumpTarget.current = -1; };
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => { scheduleOnRN(clearJump); },
    onScroll: event => {
      scrollX.set(event.contentOffset.x);
      const index = Math.max(0, Math.min(count - 1, Math.round(event.contentOffset.x / interval)));
      if (index !== centered.get()) {
        centered.set(index);
        scheduleOnRN(changeActive, index);
      }
    },
  });
  const goTo = (/** @type {number} */ index) => {
    if (index === active) return;
    jumpTarget.current = index;
    listRef.current?.scrollToOffset({ offset: index * interval, animated: true });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Tap haptic="selection" onPress={onClose} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={8} style={styles.back}>
          <MaterialCommunityIcons name="chevron-left" size={26} color={colors.text} />
        </Tap>
        <Text accessibilityRole="header" style={styles.headerTitle}>Rütbeler</Text>
        <Text style={styles.headerXp}>{formatXp(xp)} XP</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.FlatList
          ref={listRef}
          data={steps}
          keyExtractor={step => step.title}
          renderItem={({ item }) => <RankCard step={item} count={count} xp={xp} interval={interval} height={cardHeight} scrollX={scrollX} styles={styles} colors={colors} />}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={interval}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          contentContainerStyle={{ paddingHorizontal: side }}
          getItemLayout={(_, index) => ({ length: interval, offset: interval * index, index })}
          initialScrollIndex={currentIndex}
          onScroll={onScroll}
          scrollEventThrottle={16}
          style={{ flexGrow: 0, marginTop: spacing.md }}
        />

        <View style={styles.dots}>
          {steps.map(step => (
            <Pressable key={step.title} onPress={() => goTo(step.index)} hitSlop={8}
              accessibilityRole="button" accessibilityLabel={`${step.title} kartına git`} accessibilityState={{ selected: step.index === active }}>
              <Dot index={step.index} interval={interval} scrollX={scrollX} base={step.reached ? colors.red : colors.border} active={colors.red} style={styles.dot} />
            </Pressable>
          ))}
        </View>
        <Text style={styles.swipeHint}>Diğer rütbeler için sağa sola kaydır</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SIRADAKİ HEDEFLER</Text>
          {upcoming.length === 0 ? (
            <View style={styles.goalRow}><Text style={styles.goalName}>Bütün rütbeleri tamamladın.</Text></View>
          ) : upcoming.map((step, index) => (
            <Pressable key={step.title} onPress={() => goTo(step.index)} accessibilityRole="button"
              accessibilityLabel={`${step.title}: ${formatXp(step.remaining)} XP kaldı`}
              style={({ pressed }) => [styles.goalRow, pressed && { opacity: 0.85 }]}>
              <Text style={[styles.goalName, index > 0 && { color: colors.muted }]} numberOfLines={1}>{step.title}</Text>
              <View style={styles.goalTrack}><View style={[styles.goalFill, { width: `${step.overall * 100}%` }]} /></View>
              <Text style={[styles.goalLeft, index > 0 && { color: colors.muted }]} numberOfLines={1}>{formatXp(step.remaining)} kaldı</Text>
            </Pressable>
          ))}
          <Text style={styles.howTo}>Tam antrenman {LEGACY_POINTS} puan, yarısı 125 puan. Planındaki gün sayısını tutturduğun her hafta +{WEEKLY_BONUS} bonus.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Tek rütbe kartı. Ölçeği ve opaklığı kaydırma konumundan anlık hesaplanır.
 * @param {{ step: ReturnType<typeof rankSteps>[number], count: number, xp: number, interval: number, height: number,
 *   scrollX: import('react-native-reanimated').SharedValue<number>, styles: any, colors: any }} props
 */
function RankCard({ step, count, xp, interval, height, scrollX, styles, colors }) {
  const index = step.index;
  // p: kartın ortaya uzaklığı (-1 sağda, 0 ortada, 1 solda). Kenardaki kartlar küçülür,
  // biraz aşağı iner ve soluklaşır; içerik kartın kendisinden yavaş kayar (paralaks).
  const motion = useAnimatedStyle(() => {
    const p = interpolate(scrollX.get(), [(index - 1) * interval, index * interval, (index + 1) * interval], [-1, 0, 1], Extrapolation.CLAMP);
    const near = 1 - Math.abs(p);
    return {
      opacity: 0.45 + 0.55 * near * near,
      transform: [{ translateY: 16 * (1 - near) }, { scale: 0.88 + 0.12 * near }],
    };
  });
  const parallax = useAnimatedStyle(() => {
    const p = interpolate(scrollX.get(), [(index - 1) * interval, index * interval, (index + 1) * interval], [-1, 0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateX: p * interval * 0.14 }] };
  });
  const last = index === count - 1;
  const percent = Math.floor(step.strip * 100);
  const range = step.nextMin ? `${formatXp(step.min)} – ${formatXp(step.nextMin)} XP` : `${formatXp(step.min)} XP ve üstü`;
  const big = step.current ? `%${last ? 100 : percent}` : step.reached ? 'Tamamlandı' : formatXp(step.remaining);
  const below = step.current ? (last ? 'Zirvedesin' : `${formatXp(xp)} / ${formatXp(step.nextMin || 0)} XP`)
    : step.reached ? (step.min === 0 ? 'Başlangıç rütbesi' : `${formatXp(step.min)} XP ile açıldı`) : 'XP kaldı';
  const boxTitle = step.current ? (last ? 'Bütün rütbeleri tamamladın' : `${step.nextTitle} için ${formatXp((step.nextMin || 0) - xp)} XP`)
    : step.reached ? 'Bu rütbeyi geçtin' : `Bu rütbeye ilerleme: %${Math.floor(step.overall * 100)}`;
  const boxText = step.current && !last ? 'Antrenman yaptıkça şerit dolar'
    : step.reached ? 'Devam et, sıradaki rütbe seni bekliyor' : `${formatXp(step.min)} XP'de açılır`;
  return (
    <View style={{ width: interval, paddingHorizontal: GAP / 2 }}>
      <Animated.View style={[styles.card, { height }, step.current && styles.cardCurrent, motion]}
        accessible accessibilityLabel={`Rütbe ${index + 1} / ${count}: ${step.title}. ${range}. ${big} ${below}. ${boxTitle}`}>
        {/* Kartın kenarındaki şerit: aşağıdan yukarı dolar. */}
        <View style={styles.strip}><View style={[styles.stripFill, { height: `${step.strip * 100}%` }]} /></View>

        <Animated.View style={[styles.content, parallax]}>
          <Text style={styles.eyebrow}>RÜTBE {index + 1} / {count}</Text>
          <View style={[styles.badge, step.reached && styles.badgeReached, step.current && styles.badgeCurrent]}>
            <MaterialCommunityIcons name={step.reached ? step.icon : 'lock-outline'} size={step.reached ? 42 : 34} color={step.reached ? '#FFF' : colors.muted} />
            {step.reached && !step.current && <View style={styles.check}><MaterialCommunityIcons name="check-bold" size={13} color="#FFF" /></View>}
          </View>
          <Text style={[styles.title, !step.reached && { color: colors.muted }]} numberOfLines={1} adjustsFontSizeToFit>{step.title}</Text>
          <Text style={styles.range}>{range}</Text>
          <Text style={[styles.big, step.current && { color: colors.red }, step.reached && !step.current && styles.bigDone]} numberOfLines={1} adjustsFontSizeToFit>{big}</Text>
          <Text style={styles.below}>{below}</Text>

          <View style={styles.box}>
            <Text style={styles.boxTitle} numberOfLines={1} adjustsFontSizeToFit>{boxTitle}</Text>
            <Text style={styles.boxText}>{boxText}</Text>
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/**
 * Sayfa noktası: ortadaki karta yaklaştıkça uzar ve kırmızılaşır (kaydırmayla birlikte).
 * @param {{ index: number, interval: number, scrollX: import('react-native-reanimated').SharedValue<number>, base: string, active: string, style: any }} props
 */
function Dot({ index, interval, scrollX, base, active, style }) {
  const animated = useAnimatedStyle(() => {
    const near = 1 - Math.abs(interpolate(scrollX.get(), [(index - 1) * interval, index * interval, (index + 1) * interval], [-1, 0, 1], Extrapolation.CLAMP));
    return { width: 8 + 16 * near, backgroundColor: interpolateColor(near, [0, 1], [base, active]) };
  });
  return <Animated.View style={[style, animated]} />;
}

const getStyles = (/** @type {any} */ colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: spacing.sm, height: 56 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  headerXp: { marginLeft: 'auto', color: colors.muted, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  scroll: { paddingBottom: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, paddingTop: 24, paddingBottom: 20, paddingLeft: 40, paddingRight: 20, overflow: 'hidden' },
  content: { flex: 1, alignItems: 'center' },
  cardCurrent: { borderColor: colors.red, borderWidth: 1.5 },
  strip: { position: 'absolute', left: 16, top: 24, bottom: 24, width: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden', justifyContent: 'flex-end' },
  stripFill: { width: '100%', borderRadius: 4, backgroundColor: colors.red },
  eyebrow: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  badge: { width: 92, height: 92, borderRadius: 46, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  badgeReached: { backgroundColor: colors.red, borderColor: colors.red },
  badgeCurrent: { borderColor: colors.redDark, borderWidth: 6 },
  check: { position: 'absolute', right: 0, bottom: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.redDark, borderWidth: 2, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 26, fontWeight: '900', fontStyle: 'italic', marginTop: 14, textAlign: 'center' },
  range: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: 4 },
  big: { color: colors.text, fontSize: 46, fontWeight: '900', marginTop: 14, fontVariant: ['tabular-nums'] },
  bigDone: { fontSize: 30, color: colors.red, marginTop: 22 },
  below: { color: colors.text, fontSize: 15, fontWeight: '800' },
  box: { marginTop: 'auto', alignSelf: 'stretch', paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.sm + 4, backgroundColor: colors.surfaceRaised, alignItems: 'center' },
  boxTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  boxText: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 2, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  swipeHint: { color: colors.muted, fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: spacing.sm },
  section: { paddingHorizontal: 20, marginTop: spacing.lg, gap: spacing.sm },
  sectionTitle: { color: colors.muted, fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 14, borderRadius: radius.sm + 4, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  goalName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '800' },
  goalTrack: { width: 80, height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  goalFill: { height: '100%', borderRadius: 3, backgroundColor: colors.red },
  goalLeft: { width: 92, textAlign: 'right', color: colors.text, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  howTo: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: spacing.sm },
});
