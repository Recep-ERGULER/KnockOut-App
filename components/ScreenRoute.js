// components/ScreenRoute.js
// Rota dosyalarını ekranlara bağlayan köprü. Ekranlar navigation.navigate("Ekran") yazar;
// bu dosya o adı Expo Router adresine çevirir ve rota parametrelerini ekrana verir.
import { router, useLocalSearchParams } from 'expo-router';

/** @type {Object<string, string>} */
const paths = {
  Home: '/(tabs)', Welcome: '/welcome', Login: '/login', WorkoutDetail: '/workout-detail',
  ActiveWorkout: '/active-workout', Leaderboard: '/leaderboard', CreateWorkout: '/create-workout', FAQ: '/faq', CreateAccount: '/create-account', Legal: '/legal',
};
// Ekranlar alıştıkları navigation ve route proplarını almaya devam eder; asıl yönlendirmeyi Expo Router yapar.
// Adreste yalnızca kısa, basit değerler taşınır; ekranlar programı kimliğiyle (id) kendisi bulur.
const navigation = {
  /** @param {string} name @param {Object<string, unknown>} [params] */
  navigate(name, params) {
    const serialized = Object.fromEntries(Object.entries(params || {})
      .filter(([, v]) => v != null && typeof v !== 'object')
      .map(([k, v]) => [k, String(v)]));
    router.push({ pathname: paths[name] || '/(tabs)', params: serialized });
  },
  goBack() { if (router.canGoBack()) router.back(); else router.replace('/(tabs)'); },
  canGoBack() { return router.canGoBack(); },
  /** @param {{ routes: { name: string }[] }} options */
  reset({ routes }) {
    if (router.canDismiss()) router.dismissAll();
    router.replace(paths[routes[routes.length - 1].name] || '/(tabs)');
  },
};
/** @param {{ screen: import('react').ComponentType<any> }} props */
export default function ScreenRoute({ screen: Screen }) {
  const values = useLocalSearchParams();
  /** @type {Object<string, string>} */
  const params = {};
  for (const [key, value] of Object.entries(values)) {
    const text = Array.isArray(value) ? value[0] : value;
    if (typeof text === 'string' && text.length <= 200) params[key] = text;
  }
  return <Screen navigation={navigation} route={{ params }} />;
}
