// screens/SettingsScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { useNetworkState } from 'expo-network';
import { useAccount } from '../components/AccountProvider';
import { useDialog } from '../components/DialogProvider';
import ThemeToggle from '../components/ThemeToggle';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Çıkış yapmak için Firebase araçları
import { signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_KEY } from '../utils/onboardingPlan';
import { auth } from '../firebaseConfig';


export default function SettingsScreen({ navigation }) {
  const { isDarkMode, setIsDarkMode, colors } = useTheme(); 
  
  const styles = getStyles(colors);
  const { account, syncing, syncError, localError, retrySync, isGuest } = useAccount();
  const alert = useDialog();
  const pendingCount = account?.pending.length || 0;
  const version = Constants.expoConfig?.version || '1.0.0';
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const syncText = localError
    || (offline ? (pendingCount
      ? `İnternet yok. ${pendingCount} değişiklik bu cihazda güvende; bağlantı gelince otomatik aktarılacak.`
      : 'İnternet yok. Kayıtların bu cihazda; bağlantı gelince otomatik aktarılır.')
    : syncError || (syncing ? 'Aktarılıyor…' : pendingCount ? `${pendingCount} değişiklik buluta aktarılmayı bekliyor.` : 'Tüm kayıtlar buluta aktarıldı.'));

  const signOutNow = async () => {
    try {
      await signOut(auth);
      // Expo Router's auth guard removes protected screens. Local data stays scoped to UID.
    } catch (error) {
      console.error("Çıkış hatası:", error);
      alert('Çıkış yapılamadı', 'Tekrar dene.');
    }
  };
  // Çıkış yerel kayıtları silmez; ama aktarılmamış değişiklikler yalnızca bu cihazda kalır.
  const handleLogout = () => {
    // Misafir oturumu kapanınca o kimliğe bir daha dönülemez; önce hesap oluşturmayı öner.
    if (isGuest) {
      alert('Misafir oturumunu kapat', 'Hesap oluşturmadan çıkarsan bu misafir kaydına bir daha ulaşamazsın; antrenman geçmişin kaybolur.', [
        { text: 'Hesap oluştur', icon: 'account-plus', onPress: () => navigation.navigate('CreateAccount') },
        { text: 'Yine de çık', style: 'destructive', icon: 'logout', onPress: () => { void signOutNow(); } },
        { text: 'Vazgeç', style: 'cancel' },
      ], { icon: 'account-alert-outline', eyebrow: 'MİSAFİR' });
      return;
    }
    const unsynced = pendingCount > 0 || !!account?.draft;
    alert('Hesaptan çık', unsynced
      ? 'Buluta aktarılmamış değişikliklerin veya yarım kalan bir antrenmanın var. Bunlar yalnızca bu cihazda kalır; aynı hesapla tekrar giriş yaptığında açılır.'
      : 'Bu cihazdaki kayıtların korunur; aynı hesapla tekrar giriş yaptığında açılır.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkış yap', style: 'destructive', icon: 'logout', onPress: () => { void signOutNow(); } },
    ], { icon: unsynced ? 'cloud-upload-outline' : 'logout', eyebrow: 'HESAP' });
  };
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Ayarlar</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.lg }} showsVerticalScrollIndicator={false}>
      {isGuest && <View style={styles.section}>
        <Text style={styles.sectionTitle}>HESAP</Text>
        <TouchableOpacity style={styles.settingRow} onPress={() => navigation.navigate('CreateAccount')} accessibilityRole="button" activeOpacity={0.7}>
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="account-plus" size={24} color={colors.red} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.settingText}>Hesap oluştur</Text>
              <Text style={styles.appearanceHint}>Misafir modundasın. Kayıtların hesabına taşınır.</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
        </TouchableOpacity>
      </View>}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>GÖRÜNÜM</Text>
        <View style={styles.settingRow}>
          <View style={styles.appearanceCopy}>
            <Text style={styles.settingText}>Karanlık Tema</Text>
            <Text style={styles.appearanceHint}>{isDarkMode ? 'Gece görünümü açık' : 'Aydınlık görünüm açık'}</Text>
          </View>
          <ThemeToggle
            value={isDarkMode} 
            onChange={value => setIsDarkMode(value).catch(() => alert('Kaydedilemedi', 'Tema tercihi kaydedilemedi.'))}
          />
        </View>
      </View>

      {/* YENİ EKLENEN BÖLÜM: DESTEK VE S.S.S */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>DESTEK</Text>
        <TouchableOpacity 
          style={styles.settingRow} 
          onPress={() => navigation.navigate('FAQ')}
          accessibilityRole="button"
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="frequently-asked-questions" size={24} color={colors.red} />
            <Text style={styles.settingText}>Sıkça Sorulan Sorular</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
        </TouchableOpacity>
      </View>
      
      {/* Yalnızca geliştirme sürümünde: tanıtım sorularını yeniden görmek için. Mağaza sürümünde görünmez. */}
      {__DEV__ && <View style={styles.section}>
        <Text style={styles.sectionTitle}>GELİŞTİRİCİ</Text>
        <TouchableOpacity style={styles.settingRow} accessibilityRole="button" activeOpacity={0.7} onPress={() => {
          alert('Tanıtımı yeniden göster', 'Tanıtım soruları sıfırlanır ve oturum kapanır. Misafirsen bu misafir kaydı kaybolur.', [
            { text: 'Sıfırla ve çık', style: 'destructive', icon: 'restart', onPress: () => { void AsyncStorage.removeItem(ONBOARDING_KEY).then(signOutNow); } },
            { text: 'Vazgeç', style: 'cancel' },
          ], { icon: 'restart', eyebrow: 'GELİŞTİRİCİ' });
        }}>
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="restart" size={24} color={colors.red} />
            <Text style={styles.settingText}>Tanıtımı yeniden göster</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
        </TouchableOpacity>
      </View>}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>VERİLER</Text>
        <View style={[styles.settingRow, { flexDirection: 'column', alignItems: 'stretch', gap: spacing.sm }]}>
          <Text accessibilityLiveRegion="polite" style={[styles.appearanceHint, (localError || (syncError && !offline)) && { color: colors.red }]}>{syncText}</Text>
          <TouchableOpacity
            onPress={() => { void retrySync(); }}
            disabled={syncing}
            accessibilityRole="button"
            accessibilityState={{ disabled: syncing, busy: syncing }}
            style={[styles.syncButton, syncing && { opacity: 0.6 }]}
          >
            {syncing ? <ActivityIndicator color={colors.red} /> : <MaterialCommunityIcons name="cloud-sync-outline" size={20} color={colors.red} />}
            <Text style={styles.syncButtonText}>Şimdi eşitle</Text>
          </TouchableOpacity>
        </View>
      </View>
      </ScrollView>

      {/* ÇIKIŞ BUTONU */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} accessibilityRole="button">
        <MaterialCommunityIcons name="logout" size={24} color={colors.red} />
        <Text style={styles.logoutText}>{isGuest ? 'MİSAFİR OTURUMUNU KAPAT' : 'HESAPTAN ÇIKIŞ YAP'}</Text>
      </TouchableOpacity>
      
      <Text style={styles.versionInfo}>Boks S&C v{version}</Text>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  title: { ...typography.display, fontSize: 32, color: colors.text },
  section: { marginTop: spacing.xl, paddingHorizontal: spacing.md },
  sectionTitle: { ...typography.body, fontSize: 13, fontWeight: 'bold', color: colors.muted, marginBottom: spacing.sm, marginLeft: spacing.sm, letterSpacing: 1 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  settingText: { ...typography.title, fontSize: 16, color: colors.text },
  appearanceCopy: { flex: 1, gap: 5, paddingRight: 12 },
  appearanceHint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  
  // Çıkış butonu stilleri
  logoutButton: { backgroundColor: colors.surface, marginHorizontal: spacing.md, marginBottom: spacing.md, flexDirection: 'row', padding: spacing.md, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.red },
  logoutText: { ...typography.title, color: colors.red, fontSize: 16 },
  
  syncButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised },
  syncButtonText: { ...typography.title, fontSize: 15, color: colors.red },
  versionInfo: { ...typography.body, textAlign: 'center', marginBottom: spacing.xl, color: colors.muted },
});
