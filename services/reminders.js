// services/reminders.js
// Eski sürümlerin kurduğu günlük hatırlatma bildirimini kaldırır. Yeni hatırlatma kurulmaz.
import { Platform } from 'react-native';
// Eski hatırlatmanın kimliği.
const identifier = 'knockout-daily-reminder';
// Eski sürümlerin kurduğu zamanlanmış bildirimi iptal eder; yenisi kurulmaz.
/** @returns {Promise<void>} */
export async function removeLegacyReminder() {
  if (Platform.OS === 'web') return;
  // SDK 58: yalnızca yerel bildirim modülü yüklenir. Paketin tamamı uzaktan
  // bildirim kaydını da başlatır; bu Android Expo Go'da desteklenmez.
  // expo-notifications güncellenirse bu dosya yolu yeniden kontrol edilmeli.
  const { cancelScheduledNotificationAsync } = await import('expo-notifications/build/cancelScheduledNotificationAsync');
  await cancelScheduledNotificationAsync(identifier);
}
