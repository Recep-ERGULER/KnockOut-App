// components/motion.js
// Ortak animasyon ayarları: görünme, kaybolma ve liste düzeni geçişleri.
// Telefonda "hareketi azalt" açıksa animasyonlar kendiliğinden kapanır.
import { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
export const revealIn = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
export const revealOut = FadeOut.duration(120).reduceMotion(ReduceMotion.System);
export const listLayout = LinearTransition.duration(200).reduceMotion(ReduceMotion.System);
