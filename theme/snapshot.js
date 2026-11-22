// Native: photograph the current screen so the old theme can cross-fade into the new one.
import { captureRef, releaseCapture } from 'react-native-view-shot';

/** @param {import('react').RefObject<any>} ref @returns {Promise<string | null>} */
export async function captureScreen(ref) {
  if (!ref.current) return null;
  return captureRef(ref, { format: 'jpg', quality: 0.9, result: 'tmpfile' });
}
/** @param {string | null} uri */
export function releaseScreen(uri) {
  if (uri) { try { releaseCapture(uri); } catch { /* temporary file; removed when the app closes */ } }
}
