import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '../../../theme/ThemeContext';
import { tapFeedback } from '../../../components/TapPressable';
export default function TabLayout() {
  const { colors } = useTheme();
  // A short cross-fade between tabs; none when the system asks for reduced motion.
  const reduceMotion = useReducedMotion();
  return <Tabs screenListeners={{ tabPress: () => tapFeedback('tab') }} screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.red,
    animation: reduceMotion ? 'none' : 'fade',
    freezeOnBlur: true,
    sceneStyle: { backgroundColor: colors.background },
    tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border } }}>
    <Tabs.Screen name="index" options={{ title: 'Antrenman', tabBarIcon: ({ color }) => <MaterialCommunityIcons name="dumbbell" size={24} color={color || colors.muted} /> }} />
    <Tabs.Screen name="stats" options={{ title: 'İstatistikler', tabBarIcon: ({ color }) => <MaterialCommunityIcons name="chart-bar" size={24} color={color || colors.muted} /> }} />
    <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: ({ color }) => <MaterialCommunityIcons name="account" size={24} color={color || colors.muted} /> }} />
    <Tabs.Screen name="settings" options={{ title: 'Ayarlar', tabBarIcon: ({ color }) => <MaterialCommunityIcons name="cog" size={24} color={color || colors.muted} /> }} />
  </Tabs>;
}
