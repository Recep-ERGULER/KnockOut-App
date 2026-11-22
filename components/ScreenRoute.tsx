import { router, useLocalSearchParams } from 'expo-router';
import type { ComponentType } from 'react';

const paths: Record<string, string> = {
  Home: '/(tabs)', Welcome: '/welcome', Login: '/login', WorkoutDetail: '/workout-detail',
  ActiveWorkout: '/active-workout', Leaderboard: '/leaderboard', CreateWorkout: '/create-workout', FAQ: '/faq',
};
// Existing visual screens keep their props while all actual routing belongs to Expo Router.
const navigation = {
  navigate(name: string, params?: Record<string, unknown>) {
    const serialized = Object.fromEntries(Object.entries(params || {}).filter(([, v]) => v != null)
      .map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]));
    router.push({ pathname: paths[name] as never, params: serialized });
  },
  goBack() { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); },
  canGoBack() { return router.canGoBack(); },
  reset({ routes }: { routes: { name: string }[] }) {
    router.dismissAll(); router.replace((paths[routes[routes.length - 1].name] || '/(tabs)') as never);
  },
};
export default function ScreenRoute({ screen: Screen }: { screen: ComponentType<any> }) {
  const values = useLocalSearchParams();
  const params: Record<string, unknown> = { ...values };
  for (const key of ['customData', 'workoutData']) {
    if (typeof values[key] === 'string') {
      try { params[key] = JSON.parse(values[key]); } catch { params[key] = null; }
    }
  }
  return <Screen navigation={navigation} route={{ params }} />;
}
