// theme/ThemeContext.js
// Tema sağlayıcısı (React Context): koyu/açık tema, telefonun sistem temasını takip etme
// ve tema değişirken yumuşak geçiş. Ekranlar renklere useTheme() ile ulaşır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Appearance, Image, Platform, StyleSheet, useColorScheme, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { captureScreen, releaseScreen } from './snapshot';
import { darkColors, lightColors } from './theme';

// Tema bilgisi bu Context ile bütün ekranlara dağıtılır.
const ThemeContext = createContext();
// Geçiş süreleri (milisaniye).
const CROSSFADE_MS = 260;
const TOGGLE_SETTLE_MS = 200;
const SNAPSHOT_TIMEOUT_MS = 600;
const WEB_TRANSITION_CSS = '*{transition:background-color 260ms ease,border-color 260ms ease,color 260ms ease !important}';

/** @typedef {'system' | 'light' | 'dark'} ThemeMode */
// Telefon "açık" demedikçe koyu tema: uygulamanın varsayılanı koyudur.
const systemIsDark = (/** @type {string | null | undefined} */ scheme = Appearance.getColorScheme()) => scheme !== 'light';

// Temayı yöneten sağlayıcı bileşen.
export const ThemeProvider = ({ children }) => {
  // Varsayılan: telefonun sistem ayarı. Kullanıcı Ayarlar'dan Açık/Koyu seçerse o geçerli olur.
  const [themeMode, setThemeModeState] = useState(/** @type {ThemeMode} */ ('system'));
  const [isDarkMode, setDark] = useState(() => systemIsDark());
  const scheme = useColorScheme();
  // Son istenen tema; aynı temaya ikinci kez geçiş başlatılmaz.
  const target = useRef(isDarkMode);
  const [snapshot, setSnapshot] = useState(/** @type {{ uri: string, dark: boolean } | null} */ (null));
  const reduceMotion = useReducedMotion();
  const rootRef = useRef(null);
  const fade = useSharedValue(0);
  const busy = useRef(false);
  const activeUri = useRef(/** @type {string | null} */ (null));
  const queued = useRef(/** @type {boolean | null} */ (null));
  const timers = useRef(/** @type {ReturnType<typeof setTimeout>[]} */ ([]));
  const hasSelectedTheme = useRef(false);
  const pendingSave = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    const pending = timers.current;
    AsyncStorage.getItem('@theme').then(value => {
      if (!active || hasSelectedTheme.current || (value !== 'dark' && value !== 'light')) return;
      setThemeModeState(value);
      target.current = value === 'dark';
      setDark(value === 'dark');
    }).catch(() => {});
    return () => { active = false; pending.forEach(clearTimeout); };
  }, []);

  /** @param {boolean} value */
  const switchTheme = useCallback(async value => {
    if (reduceMotion) { setDark(value); return; }
    if (Platform.OS === 'web') {
      const style = document.createElement('style');
      style.textContent = WEB_TRANSITION_CSS;
      document.head.appendChild(style);
      setDark(value);
      timers.current.push(setTimeout(() => style.remove(), CROSSFADE_MS + 100));
      return;
    }
    if (busy.current) { queued.current = value; return; }
    busy.current = true;
    await new Promise(resolve => { timers.current.push(setTimeout(resolve, TOGGLE_SETTLE_MS)); });
    let uri = null;
    try { uri = await captureScreen(rootRef); } catch { uri = null; }
    if (!uri) { busy.current = false; setDark(value); return; }
    fade.set(1);
    // Tema, ekran görüntüsü ekrana çizildiğinde değişir (aşağıdaki onLoad). Görüntü hiç
    // haber vermezse yine de geçilir; böylece tema düğmesi takılı kalmaz.
    activeUri.current = uri;
    setSnapshot({ uri, dark: value });
    timers.current.push(setTimeout(() => { if (activeUri.current === uri) setDark(value); }, SNAPSHOT_TIMEOUT_MS));
  }, [reduceMotion, fade]);

  // Görüntü çizildi: altındaki temayı bir sonraki karede değiştir.
  const onSnapshotShown = useCallback(() => {
    if (snapshot) requestAnimationFrame(() => setDark(snapshot.dark));
  }, [snapshot]);

  // Yeni renkler uygulandı: görüntüyü soldurarak kaldır, sonra temizle.
  useEffect(() => {
    if (!snapshot || snapshot.dark !== isDarkMode) return;
    fade.set(withTiming(0, { duration: CROSSFADE_MS, easing: Easing.inOut(Easing.quad) }));
    timers.current.push(setTimeout(() => {
      releaseScreen(snapshot.uri);
      activeUri.current = null;
      setSnapshot(null);
      busy.current = false;
      const next = queued.current;
      queued.current = null;
      if (next !== null && next !== snapshot.dark) void switchTheme(next);
    }, CROSSFADE_MS + 40));
  }, [snapshot, isDarkMode, fade, switchTheme]);

  /** @param {boolean} value */
  const applyDark = useCallback(value => {
    if (target.current === value) return;
    target.current = value;
    void switchTheme(value);
  }, [switchTheme]);

  useEffect(() => {
    if (themeMode === 'system') applyDark(systemIsDark(scheme));
  }, [themeMode, scheme, applyDark]);

  /** @param {ThemeMode} mode */
  const setThemeMode = useCallback(mode => {
    hasSelectedTheme.current = true;
    setThemeModeState(mode);
    applyDark(mode === 'system' ? systemIsDark() : mode === 'dark');
    const save = pendingSave.current.then(() => AsyncStorage.setItem('@theme', mode));
    pendingSave.current = save.catch(() => {});
    return save;
  }, [applyDark]);
  /** @param {boolean} value */
  const setIsDarkMode = useCallback(value => setThemeMode(value ? 'dark' : 'light'), [setThemeMode]);
  const colors = isDarkMode ? darkColors : lightColors;
  const value = useMemo(() => ({ isDarkMode, setIsDarkMode, themeMode, setThemeMode, colors }), [isDarkMode, setIsDarkMode, themeMode, setThemeMode, colors]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }));

  return (
    <ThemeContext.Provider value={value}>
      <View ref={rootRef} collapsable={false} style={styles.root}>
        {children}
      </View>
      {snapshot && <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, fadeStyle]}>
        <Image source={{ uri: snapshot.uri }} style={StyleSheet.absoluteFill} fadeDuration={0} onLoad={onSnapshotShown} onError={onSnapshotShown} />
      </Animated.View>}
    </ThemeContext.Provider>
  );
};

// Sağlayıcının kök görünüm stilleri.
const styles = StyleSheet.create({ root: { flex: 1 }, overlay: { pointerEvents: 'none' } });

// Ekranların tema renklerine ulaştığı hook.
export const useTheme = () => useContext(ThemeContext);
