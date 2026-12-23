// components/TapPressable.js
// Dokunma geri bildirimi olan Pressable: basınca hafif titreşim + küçülme.
import * as Haptics from 'expo-haptics';
import { Platform, Pressable } from 'react-native';

// Basış türüne göre Android ve iOS titreşim tipi.
const FEEL = {
  light: { android: Haptics.AndroidHaptics.Long_Press, ios: Haptics.ImpactFeedbackStyle.Heavy },       // ana butonlar
  selection: { android: Haptics.AndroidHaptics.Virtual_Key, ios: Haptics.ImpactFeedbackStyle.Medium }, // seçimler, +/−
  tab: { android: Haptics.AndroidHaptics.Keyboard_Tap, ios: Haptics.ImpactFeedbackStyle.Light },        // alt sekmeler (daha hafif)
};

/** @param {'light' | 'selection' | 'tab' | 'none'} kind */
export function tapFeedback(kind = 'light') {
  if (kind === 'none' || Platform.OS === 'web') return;
  const feel = FEEL[kind];
  const run = Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(feel.android)
    : Haptics.impactAsync(feel.ios);
  run.catch(() => {});
}

// Basılıyken görünüm: biraz soluk ve küçük.
const pressedStyle = { opacity: 0.85, transform: [{ scale: 0.97 }] };

/**
 * @param {import('react-native').PressableProps & { haptic?: 'light' | 'selection' | 'none' }} props
 */
export default function TapPressable({ haptic = 'light', onPress, style, ...rest }) {
  return <Pressable
    {...rest}
    onPress={event => { tapFeedback(haptic); onPress?.(event); }}
    style={state => {
      const base = typeof style === 'function' ? style(state) : style;
      return state.pressed && !rest.disabled ? [base, pressedStyle] : base;
    }}
  />;
}
