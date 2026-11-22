// theme/ThemeContext.js
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { darkColors, lightColors } from './theme';

const ThemeContext = createContext();

// Theme switch: a veil in the new background colour fades in, the theme changes
// underneath it, then the veil fades out. Without it every surface snaps to its new
// colour at a slightly different moment while the app re-renders.
const VEIL_IN_MS = 140;
const VEIL_OUT_MS = 220;

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setDark] = useState(true);
  const [veilColor, setVeilColor] = useState(darkColors.background);
  const reduceMotion = useReducedMotion();
  const veil = useSharedValue(0);
  const switchTimer = useRef(undefined);
  const hasSelectedTheme = useRef(false);
  const pendingSave = useRef(Promise.resolve());
  const committedDark = useRef(true);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('@theme').then(value => {
      if (active && !hasSelectedTheme.current && value) setDark(value === 'dark');
    }).catch(() => {});
    return () => { active = false; clearTimeout(switchTimer.current); };
  }, []);
  // Runs after the new colours are committed: lift the veil.
  const liftVeil = useCallback(() => {
    veil.set(withTiming(0, { duration: VEIL_OUT_MS, easing: Easing.inOut(Easing.quad) }));
  }, [veil]);
  useEffect(() => {
    committedDark.current = isDarkMode;
    liftVeil();
  }, [isDarkMode, liftVeil]);
  const setIsDarkMode = useCallback(value => {
    hasSelectedTheme.current = true;
    clearTimeout(switchTimer.current);
    if (reduceMotion) setDark(value);
    else {
      setVeilColor((value ? darkColors : lightColors).background);
      veil.set(withTiming(1, { duration: VEIL_IN_MS, easing: Easing.out(Easing.quad) }));
      // Toggled back before the switch landed: nothing re-renders, so lift the veil here.
      switchTimer.current = setTimeout(() => { if (committedDark.current === value) liftVeil(); else setDark(value); }, VEIL_IN_MS);
    }
    // Serialize writes so rapid toggles preserve the last choice.
    const save = pendingSave.current.then(() => AsyncStorage.setItem('@theme', value ? 'dark' : 'light'));
    pendingSave.current = save.catch(() => {});
    return save;
  }, [reduceMotion, veil, liftVeil]);
  const colors = isDarkMode ? darkColors : lightColors;
  const value = useMemo(() => ({ isDarkMode, setIsDarkMode, colors }), [isDarkMode, setIsDarkMode, colors]);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));

  return (
    <ThemeContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        <Animated.View style={[StyleSheet.absoluteFill, styles.veil, { backgroundColor: veilColor }, veilStyle]} />
      </View>
    </ThemeContext.Provider>
  );
};

const styles = StyleSheet.create({ root: { flex: 1 }, veil: { pointerEvents: 'none' } });

export const useTheme = () => useContext(ThemeContext);
