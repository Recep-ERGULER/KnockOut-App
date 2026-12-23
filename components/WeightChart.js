// components/WeightChart.js
// Kilo grafiği: yatay eksen gerçek tarihtir (aralıklı kayıtlar eşit aralıklı görünmez).
// Hedef kilo kesikli çizgiyle gösterilir. Parmağı gezdirince en yakın kayıt seçilir.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { axisTicks, formatNumber } from '../utils/bodyMetrics';

/** @typedef {import('../utils/bodyMetrics').WeightEntry} WeightEntry */

const HEIGHT = 180;
const LEFT = 38;
const RIGHT = 14;
const TOP = 10;
const BOTTOM = 10;

/**
 * @param {{
 *   entries: WeightEntry[],
 *   target: number | null,
 *   selectedDay: string | null,
 *   onSelect: (day: string) => void,
 *   formatDay: (entry: WeightEntry) => string,
 * }} props
 */
export default function WeightChart({ entries, target, selectedDay, onSelect, formatDay }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const first = entries[0];
  const last = entries[entries.length - 1];
  const values = entries.map(entry => entry.kg);
  if (target !== null) values.push(target);
  const ticks = axisTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0], high = ticks[ticks.length - 1];
  const plotWidth = Math.max(1, width - LEFT - RIGHT);
  const x = (/** @type {number} */ time) => last.time === first.time ? LEFT + plotWidth / 2 : LEFT + (time - first.time) / (last.time - first.time) * plotWidth;
  const y = (/** @type {number} */ kg) => TOP + (high - kg) / (high - low) * (HEIGHT - TOP - BOTTOM);
  const line = entries.map((entry, i) => `${i ? 'L' : 'M'}${x(entry.time).toFixed(1)} ${y(entry.kg).toFixed(1)}`).join(' ');
  const area = `${line} L${x(last.time).toFixed(1)} ${HEIGHT - BOTTOM} L${x(first.time).toFixed(1)} ${HEIGHT - BOTTOM} Z`;
  const selected = entries.find(entry => entry.day === selectedDay) || last;

  const pick = (/** @type {import('react-native').GestureResponderEvent} */ event) => {
    const touch = event.nativeEvent.locationX;
    if (!Number.isFinite(touch)) return;
    const nearest = entries.reduce((best, entry) => Math.abs(x(entry.time) - touch) < Math.abs(x(best.time) - touch) ? entry : best, first);
    if (nearest.day !== selectedDay) onSelect(nearest.day);
  };

  return <View>
    <View style={styles.plot} onLayout={event => setWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true} onResponderGrant={pick} onResponderMove={pick}
      accessible accessibilityRole="image"
      accessibilityLabel={`Kilo grafiği. ${formatDay(first)} ${formatNumber(first.kg)} kilogram, ${formatDay(last)} ${formatNumber(last.kg)} kilogram.`}>
      {width > 0 && <View pointerEvents="none">
        <Svg width={width} height={HEIGHT}>
          {ticks.map(tick => <Line key={tick} x1={LEFT} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} stroke={colors.border} strokeWidth={1} />)}
          {entries.length > 1 && <Path d={area} fill={colors.red} opacity={0.1} />}
          {target !== null && <Line x1={LEFT} x2={width - RIGHT} y1={y(target)} y2={y(target)} stroke={colors.text} strokeWidth={1.5} strokeDasharray="5 5" />}
          {entries.length > 1 && <Path d={line} fill="none" stroke={colors.red} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
          {entries.length <= 20 && entries.map(entry => <Circle key={entry.day} cx={x(entry.time)} cy={y(entry.kg)} r={4} fill={colors.red} stroke={colors.surface} strokeWidth={2} />)}
          {selectedDay !== null && <Line x1={x(selected.time)} x2={x(selected.time)} y1={TOP} y2={HEIGHT - BOTTOM} stroke={colors.muted} strokeWidth={1} />}
          <Circle cx={x(selected.time)} cy={y(selected.kg)} r={6} fill={colors.red} stroke={colors.surface} strokeWidth={2.5} />
        </Svg>
        {ticks.map(tick => <Text key={tick} style={[styles.yLabel, { top: y(tick) - 8, color: colors.muted }]}>{formatNumber(tick)}</Text>)}
      </View>}
    </View>
    <View style={[styles.xLabels, entries.length === 1 && { justifyContent: 'center' }]}>
      <Text style={[styles.xLabel, { color: colors.muted }]}>{formatDay(first)}</Text>
      {entries.length > 1 && <Text style={[styles.xLabel, { color: colors.muted }]}>{formatDay(last)}</Text>}
    </View>
    {target !== null && <View style={styles.legend}>
      <View style={styles.dashes}>{[0, 1, 2].map(i => <View key={i} style={[styles.dash, { backgroundColor: colors.text }]} />)}</View>
      <Text style={[styles.xLabel, { color: colors.muted }]}>Hedef: {formatNumber(target)} kg</Text>
    </View>}
  </View>;
}

// Grafiğin stilleri.
const styles = StyleSheet.create({
  plot: { width: '100%', height: HEIGHT },
  yLabel: { position: 'absolute', left: 0, width: LEFT - 8, textAlign: 'right', fontSize: 11, lineHeight: 16, fontVariant: ['tabular-nums'] },
  xLabels: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: LEFT, paddingRight: RIGHT },
  xLabel: { fontSize: 11, lineHeight: 16 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: LEFT, marginTop: 6 },
  dashes: { flexDirection: 'row', gap: 3 },
  dash: { width: 5, height: 2 },
});
