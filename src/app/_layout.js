// src/app/_layout.js
// Uygulamanın kök düzeni. Bütün ekranlar bu dosyanın içinde açılır.
// Sağlayıcıları sarar (güvenli alan, tema, diyalog, hesap) ve Stack.Protected ile
// giriş yapmamış kullanıcıyı karşılama/giriş ekranlarına, giriş yapmışı sekmelere yönlendirir.
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccountProvider, useAccount } from '../../components/AccountProvider';
import { DialogProvider } from '../../components/DialogProvider';
import { removeLegacyReminder } from '../../services/reminders';
import { ThemeProvider, useTheme } from '../../theme/ThemeContext';

// Oturum durumuna göre hangi ekranların açılabileceğini belirleyen yığın (Stack) gezinmesi.
function Routes() {
  const { user, ready } = useAccount();
  const { colors, isDarkMode } = useTheme();
  const navigationTheme = useMemo(() => {
    const base = isDarkMode ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: colors.background,
      card: colors.surface, text: colors.text, border: colors.border,
      primary: colors.red, notification: colors.red } };
  }, [colors, isDarkMode]);
  // Android gezinme çubuğunun arka planını temayla aynı renge boyar.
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
          // Android kendi geçiş süresini kullanır; bu süre yalnızca iOS'ta geçerlidir.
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
// Kök bileşen: sağlayıcılar dıştan içe sarılır; içteki her ekran onlara erişebilir.
export default function RootLayout() {
  // Eski sürümlerin kurduğu günlük hatırlatıcıyı bir kez kaldırır.
  useEffect(() => {void removeLegacyReminder().catch(error => console.warn('Eski hatırlatıcı kaldırılamadı:', error));}, []);
  return <SafeAreaProvider><ThemeProvider><DialogProvider><AccountProvider><Routes /></AccountProvider></DialogProvider></ThemeProvider></SafeAreaProvider>;
}
