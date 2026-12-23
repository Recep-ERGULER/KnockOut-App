// theme/snapshot.js
// Telefonda tema geçişi için ekranın anlık görüntüsünü alır (web sürümü snapshot.web.js).
// Ekranın fotoğrafı çekilir; eski tema bu fotoğrafla yeni temaya yumuşakça geçer.
import { captureRef, releaseCapture } from 'react-native-view-shot';

/** @param {import('react').RefObject<any>} ref @returns {Promise<string | null>} */

export async function captureScreen(ref) {
  if (!ref.current) return null;
  return captureRef(ref, { format: 'jpg', quality: 0.9, result: 'tmpfile' });
}

/** @param {string | null} uri */

export function releaseScreen(uri) {
  if (uri) { try { releaseCapture(uri); } catch { /* geçici dosya; uygulama kapanınca zaten silinir */ } }
}
