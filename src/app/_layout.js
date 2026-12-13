import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccountProvider, useAccount } from '../../components/AccountProvider';
import { DialogProvider } from '../../components/DialogProvider';
import { ThemeProvider, useTheme } from '../../theme/ThemeContext';
import { removeLegacyReminder } from '../../services/reminders';

function Routes() {
  const { user, ready } = useAccount();
  const { colors, isDarkMode } = useTheme();
  const navigationTheme = useMemo(() => {
    const base = isDarkMode ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: colors.background,
      card: colors.surface, text: colors.text, border: colors.border,
      primary: colors.red, notification: colors.red } };
  }, [colors, isDarkMode]);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background).catch(error => console.warn('Arka plan rengi güncellenemedi:', error));
  }, [colors.background]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center' }}><ActivityIndicator color={colors.red} /></View>;
  return <NavigationThemeProvider value={navigationTheme}>
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    <StatusBar style={isDarkMode ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      {/* redirectTo açıkça verilir. Verilmezse Expo Router korunan ekranı "/" adresine
          yönlendirir; "/" hem index.js'e hem (tabs)/index.js'e uyduğu için çıkışta
          kullanıcı (tabs) içindeyken yine korunan (tabs)'a düşer ve sonsuz döngü oluşur
          ("Maximum update depth exceeded"). */}
      <Stack.Protected guard={!user} redirectTo="/(tabs)">
        <Stack.Screen name="welcome" /><Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!user} redirectTo="/welcome">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout-detail" options={{
          animation: Platform.OS === 'ios' ? 'simple_push' : 'fade',
          // Android uses the native fade timing; this duration applies to iOS.
          animationDuration: 220,
        }} />
        <Stack.Screen name="active-workout" /><Stack.Screen name="create-workout" />
        <Stack.Screen name="leaderboard" /><Stack.Screen name="faq" />
        <Stack.Screen name="create-account" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      {/* Gizlilik ve koşullar: oturum açmadan da (kayıt ekranından) açılabilir. */}
      <Stack.Screen name="legal" />
      <Stack.Screen name="index" />
    </Stack>
    </View>
  </NavigationThemeProvider>;
}
export default function RootLayout() {
  useEffect(() => {
    void removeLegacyReminder().catch(error => console.warn('Eski hatırlatıcı kaldırılamadı:', error));
  }, []);
  return <SafeAreaProvider><ThemeProvider><DialogProvider><AccountProvider><Routes /></AccountProvider></DialogProvider></ThemeProvider></SafeAreaProvider>;
}
