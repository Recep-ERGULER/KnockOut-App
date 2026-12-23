// components/OnboardingHero.js
// Karşılama ekranının görseli: uygulamanın kendisinden üç kart, hafif eğik ve üst üste.
// 1) Haftalık takip (çubuklar), 2) raunt sayacı (geri sayan halka), 3) sıradaki program.
// Kartlar sırayla kayarak gelir ve çok hafifçe süzülür. "Hareketi azalt" açıksa sabit durur.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { radius } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Animasyonlu SVG halka ve kartlardaki örnek değerler (raunt süresi, haftalık çubuklar).
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING = 60;
const R = 25;
const CIRC = 2 * Math.PI * R;
const ROUND_SECONDS = 180;
const DEMO_MS = 15000;
const WEEK = [{ d: 'Pt', h: 0.6, on: true }, { d: 'Sa', h: 0.9, on: true }, { d: 'Ça', h: 0.25 }, { d: 'Pe', h: 0.75, on: true }, { d: 'Cu', h: 0.2 }, { d: 'Ct', h: 0.2 }, { d: 'Pz', h: 0.2 }];

/** @param {number} s */
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** @param {number} i */
const enter = i => FadeInDown.delay(120 + i * 140).duration(420).easing(Easing.out(Easing.cubic)).reduceMotion(ReduceMotion.System);

// Üç kartı sırayla kaydırarak getiren görsel bileşen.
export default function OnboardingHero() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const reduced = useReducedMotion();
  const float = useSharedValue(0);
  const remaining = useSharedValue(0.74);
  const [tick, setTick] = useState(134);

  useEffect(() => {
    if (reduced) return;
    float.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
    let start = Date.now();
    const run = () => { remaining.value = 1; remaining.value = withTiming(0, { duration: DEMO_MS, easing: Easing.linear }); };
    run();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed >= DEMO_MS + 800) { start = Date.now(); run(); setTick(ROUND_SECONDS); return; }
      setTick(Math.max(0, Math.ceil(ROUND_SECONDS * (1 - elapsed / DEMO_MS))));
    }, 250);
    return () => clearInterval(timer);
  }, [reduced, float, remaining]);

  const seconds = reduced ? 134 : tick;
  const floatA = useAnimatedStyle(() => ({ transform: [{ translateY: float.value * -4 }, { rotate: '-6deg' }] }));
  const floatB = useAnimatedStyle(() => ({ transform: [{ translateY: float.value * 5 }, { rotate: '5deg' }] }));
  const floatC = useAnimatedStyle(() => ({ transform: [{ translateY: float.value * -3 }, { rotate: '-2deg' }] }));
  const arcProps = useAnimatedProps(() => ({ strokeDashoffset: CIRC * (1 - remaining.value) }));

  return <View style={styles.stage} accessible accessibilityLabel="Uygulama önizlemesi: haftalık takip, raunt sayacı ve sıradaki program">
    <Animated.View entering={enter(0)} style={[styles.card, styles.cardWeek]}>
      <Animated.View style={floatA}>
        <View style={styles.cardInner}>
          <Text style={styles.kicker}>BU HAFTA</Text>
          <Text style={styles.value}>3 / 4 antrenman</Text>
          <View style={styles.bars}>
            {WEEK.map(day => <View key={day.d} style={styles.barCol}>
              <View style={[styles.bar, { height: 44 * day.h, backgroundColor: day.on ? colors.red : colors.surfaceRaised }]} />
              <Text style={styles.barDay}>{day.d}</Text>
            </View>)}
          </View>
        </View>
      </Animated.View>
    </Animated.View>

    <Animated.View entering={enter(1)} style={[styles.card, styles.cardRound]}>
      <Animated.View style={floatB}>
        <View style={[styles.cardInner, styles.row]}>
          <View style={{ width: RING, height: RING }}>
            <Svg width={RING} height={RING}>
              <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.surfaceRaised} strokeWidth={5} fill="none" />
              <AnimatedCircle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.red} strokeWidth={5} fill="none" strokeLinecap="round"
                strokeDasharray={`${CIRC} ${CIRC}`} animatedProps={arcProps} transform={`rotate(-90 ${RING / 2} ${RING / 2})`} />
            </Svg>
            <View style={styles.ringCenter}><Text style={styles.ringText}>{clock(seconds)}</Text></View>
          </View>
          <View>
            <Text style={styles.kicker}>RAUNT</Text>
            <Text style={styles.value}>3 / 5</Text>
          </View>
        </View>
      </Animated.View>
    </Animated.View>

    <Animated.View entering={enter(2)} style={[styles.card, styles.cardNext]}>
      <Animated.View style={floatC}>
        <View style={[styles.cardInner, styles.row]}>
          <View style={styles.playDot}><View style={styles.playTri} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>SIRADAKİ</Text>
            <Text style={[styles.value, { fontSize: 18 }]}>Gölge Boksu</Text>
            <Text style={styles.meta}>Başlangıç–Orta · 21–25 dk</Text>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  </View>;
}

// Kartların stilleri.
const getStyles = colors => StyleSheet.create({
  stage: { width: 330, height: 330, alignSelf: 'center' },
  card: { position: 'absolute' },
  cardWeek: { left: 6, top: 0, width: 236 },
  cardRound: { right: 0, top: 118, width: 186 },
  cardNext: { left: 18, top: 222, width: 256 },
  cardInner: {
    backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.35, shadowRadius: 18, elevation: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  kicker: { color: colors.muted, fontSize: 10.5, fontWeight: '900', letterSpacing: 1.6 },
  value: { color: colors.text, fontSize: 21, fontWeight: '900', fontStyle: 'italic', marginTop: 3 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 3 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 7, marginTop: 12 },
  barCol: { flex: 1, alignItems: 'center', gap: 5, justifyContent: 'flex-end', height: 62 },
  bar: { width: '100%', borderRadius: 4 },
  barDay: { color: colors.muted, fontSize: 9.5, fontWeight: '700' },
  ringCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ringText: { color: colors.text, fontSize: 13, fontWeight: '900', fontStyle: 'italic', fontVariant: ['tabular-nums'] },
  playDot: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  playTri: { width: 0, height: 0, marginLeft: 3, borderTopWidth: 8, borderBottomWidth: 8, borderLeftWidth: 13, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: '#FFF' },
});
