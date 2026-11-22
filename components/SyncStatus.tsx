import { Text, View } from 'react-native';
import { useAccount } from './AccountProvider';
import { useTheme } from '../theme/ThemeContext';
export default function SyncStatus() {
  const { localError } = useAccount();
  const { colors } = useTheme();
  if (!localError) return null;
  return <View style={{ padding: 10, backgroundColor: colors.surface }}>
    <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>
      {localError}
    </Text>
  </View>;
}
