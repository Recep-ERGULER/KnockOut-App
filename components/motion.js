// Shared, short transitions. They run on the UI thread (Reanimated), so a busy JS
// thread does not make them stutter, and they are skipped when the system
// "reduce motion" setting is on.
import { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

/** Content that appears (accordion body, new list item, workout phase). */
export const revealIn = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
/** Content that disappears. */
export const revealOut = FadeOut.duration(120).reduceMotion(ReduceMotion.System);
/** Siblings sliding into their new place when something above opens or closes. */
export const listLayout = LinearTransition.duration(200).reduceMotion(ReduceMotion.System);
