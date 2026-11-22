import { Platform } from 'react-native';
const identifier = 'knockout-daily-reminder';
// Cancel schedules created by older versions; no new reminders are scheduled.
/** @returns {Promise<void>} */
export async function removeLegacyReminder() {
  if (Platform.OS === 'web') return;
  // SDK 58: load only the local scheduler. The package index also initializes
  // remote push registration, which is unsupported in Android Expo Go.
  // Recheck this submodule path when upgrading expo-notifications.
  const { cancelScheduledNotificationAsync } = await import('expo-notifications/build/cancelScheduledNotificationAsync');
  await cancelScheduledNotificationAsync(identifier);
}
