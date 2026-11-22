import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/** Thumb travel time; the theme switch waits for it (see ThemeContext). */
export const TOGGLE_MS = 180;

/** @param {{ value: boolean, onChange: (value: boolean) => void }} props */
export default function ThemeToggle({ value, onChange }) {
  const progress = useSharedValue(value ? 1 : 0);
  const animateTo = useCallback(next => {
    progress.set(withTiming(next ? 1 : 0, {
      duration: TOGGLE_MS, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System,
    }));
  }, [progress]);
  useEffect(() => { animateTo(value); }, [value, animateTo]);
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], ['#E5E5EA', '#7A1620']),
  }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: progress.get() * 32 }] }));
  return <Pressable accessibilityRole="switch" accessibilityLabel="Karanlık tema"
    accessibilityState={{ checked: value }} onPress={() => { animateTo(!value); onChange(!value); }}
    style={({ pressed }) => [styles.touch, pressed && { opacity: 0.85 }]}>
    <Animated.View style={[styles.track, track]}>
      <View style={styles.icons} pointerEvents="none">
        <MaterialCommunityIcons name="white-balance-sunny" size={17} color="#615A55" />
        <MaterialCommunityIcons name="moon-waning-crescent" size={17} color="#FFE5E5" />
      </View>
      <Animated.View pointerEvents="none" style={[styles.thumb, thumb]}>
        <MaterialCommunityIcons name={value ? 'moon-waning-crescent' : 'white-balance-sunny'} size={18} color={value ? '#D90429' : '#8A6117'} />
      </Animated.View>
    </Animated.View>
  </Pressable>;
}

const styles = StyleSheet.create({
  touch: { minWidth: 76, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  track: { width: 72, height: 38, borderRadius: 19, padding: 4 },
  icons: { position: 'absolute', top: 0, left: 10, right: 10, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  thumb: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
});
