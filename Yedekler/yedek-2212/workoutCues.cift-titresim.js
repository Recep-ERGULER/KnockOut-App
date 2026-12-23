// Antrenman sırasında ekrana bakmadan anlaşılsın diye titreşim sinyalleri.
// Telefon yerdeyken de hissedilsin diye zil, hafif dokunuştan daha uzun ve güçlüdür.
import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

const BELL_PATTERN = Platform.OS === 'android' ? [0, 350, 120, 350] : [0, 350];

/** Raunt başladı / bitti: güçlü çift titreşim ("zil"). */
export function bell() {
  if (Platform.OS === 'web') return;
  try { Vibration.vibrate(BELL_PATTERN); } catch { /* titreşim yoksa sessizce geç */ }
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Son 3 saniye: her saniye kısa bir tık. */
export function tick() {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
