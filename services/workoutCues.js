// services/workoutCues.js
// Antrenman sırasındaki titreşim sinyalleri: son 3 saniyede kısa tıklar.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Son 3 saniye: her saniye kısa bir tık. */
export function tick() {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
