// screens/SettingsScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useState } from 'react';
import ThemedDialog from '../components/ThemedDialog';
import { deleteAccountEverywhere } from '../services/deleteAccount';
import Constants from 'expo-constants';
import { useNetworkState } from 'expo-network';
import { useAccount } from '../components/AccountProvider';
import { useDialog } from '../components/DialogProvider';
import Tap from '../components/TapPressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Çıkış yapmak için Firebase araçları
import { signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_KEY, ONBOARDING_SEEN_KEY } from '../utils/onboardingPlan';
import { discardOnboardingAnswers } from '../services/onboardingProfile';
import { auth } from '../firebaseConfig';


/** @type {{ mode: 'system' | 'light' | 'dark', label: string, icon: any }[]} */
const THEME_OPTIONS = [
  { mode: 'system', label: 'Sistem', icon: 'cellphone' },
  { mode: 'light', label: 'Açık', icon: 'white-balance-sunny' },
  { mode: 'dark', label: 'Koyu', icon: 'moon-waning-crescent' },
];

export default function SettingsScreen({ navigation }) {
  const { isDarkMode, themeMode, setThemeMode, colors } = useTheme();
  
  const styles = getStyles(colors);
  const { account, syncing, syncError, localError, retrySync, isGuest } = useAccount();
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const alert = useDialog();
  const pendingCount = account?.pending.length || 0;
  const version = Constants.expoConfig?.version || '1.0.0';
  const network = useNetworkState();
  // Yalnızca bağlantı tamamen yoksa çevrimdışı say. Android'de isInternetReachable, internet çalışırken
  // bile (bazı operatörler, VPN, özel DNS, paylaşılan bağlantı) yanlışlıkla false dönebiliyor.
  const offline = network.isConnected === false;
  const syncText = localError
    || (offline ? (pendingCount
      ? `İnternet yok. ${pendingCount} değişiklik bu cihazda güvende; bağlantı gelince otomatik aktarılacak.`
      : 'İnternet yok. Kayıtların bu cihazda; bağlantı gelince otomatik aktarılır.')
    : syncError || (syncing ? 'Aktarılıyor…' : pendingCount ? `${pendingCount} değişiklik buluta aktarılmayı bekliyor.` : 'Tüm kayıtlar buluta aktarıldı.'));

  const signOutNow = async () => {
    try {
      await signOut(auth);
      // Bekleyen tanıtım cevapları bir sonraki hesaba geçmesin.
      await discardOnboardingAnswers();
      // Expo Router's auth guard removes protected screens. Local data stays scoped to UID.
    } catch (error) {
      console.error("Çıkış hatası:", error);
      alert('Çıkış yapılamadı', 'Tekrar dene.');
    }
  };
  // Misafir çıkışı: kimsenin bir daha ulaşamayacağı kayıtlar bulutta sahipsiz kalmasın diye
  // misafir hesabı ve verileri silinir. İnternet yoksa yalnızca oturum kapatılabilir.
  const guestSignOut = async () => {
    try {
      await deleteAccountEverywhere({ keepOnboarding: true });
      await discardOnboardingAnswers();
    } catch {
      alert('Bulut kayıtları silinemedi', 'İnternet bağlantısı gerekiyor. Yine de çıkarsan misafir kayıtların bulutta kalır ve bir daha ulaşılamaz.', [
        { text: 'Yine de çık', style: 'destructive', icon: 'logout', onPress: () => { void signOutNow(); } },
        { text: 'Vazgeç', style: 'cancel' },
      ], { icon: 'cloud-off-outline', eyebrow: 'MİSAFİR' });
    }
  };
  // Çıkış yerel kayıtları silmez; ama aktarılmamış değişiklikler yalnızca bu cihazda kalır.
  const handleLogout = () => {
    // Misafir oturumu kapanınca o kimliğe bir daha dönülemez; önce hesap oluşturmayı öner.
    if (isGuest) {
      alert('Misafir oturumunu kapat', 'Hesap oluşturmadan çıkarsan misafir kayıtların bu cihazdan ve buluttan silinir; antrenman geçmişine bir daha ulaşamazsın.', [
        { text: 'Hesap oluştur', icon: 'account-plus', onPress: () => navigation.navigate('CreateAccount') },
        { text: 'Sil ve çık', style: 'destructive', icon: 'logout', onPress: () => { void guestSignOut(); } },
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
  const openDelete = () => { setDeletePassword(''); setDeleteError(''); setDeleteVisible(true); };
  const confirmDelete = async () => {
    if (deleting) return;
    if (!isGuest && !deletePassword) { setDeleteError('Devam etmek için şifreni gir.'); return; }
    setDeleting(true); setDeleteError('');
    try {
      await deleteAccountEverywhere({ password: deletePassword });
      // Oturum kapandı; yönlendirici karşılama ekranına götürür.
      setDeleteVisible(false);
    } catch (error) {
      const code = /** @type {{ code?: string }} */ (error).code || '';
      setDeleteError(code === 'auth/wrong-password' || code === 'auth/invalid-credential' ? 'Şifre yanlış. Tekrar dene.'
        : code === 'auth/too-many-requests' ? 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.'
        : code === 'auth/network-request-failed' || code === 'unavailable' ? 'İnternet bağlantısı gerekiyor.'
        : code.includes('permission-denied') ? 'Sunucu silmeye izin vermedi. Firebase kuralları güncellenmeli.'
        : 'Hesap silinemedi. Tekrar dene.');
    }
    setDeleting(false);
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
        <View style={[styles.settingRow, styles.themeRow]}>
          <View style={styles.appearanceCopy}>
            <Text style={styles.settingText}>Tema</Text>
            <Text style={styles.appearanceHint}>{themeMode === 'system'
              ? `Telefonunun temasına göre otomatik değişir. Şu an ${isDarkMode ? 'koyu' : 'açık'} tema kullanılıyor.`
              : `Telefonun ayarından bağımsız olarak hep ${isDarkMode ? 'koyu' : 'açık'} tema kullanılır.`}</Text>
          </View>
          <View style={styles.themeSegment} accessibilityRole="radiogroup">
            {THEME_OPTIONS.map(option => {
              const selected = themeMode === option.mode;
              return <Tap key={option.mode} haptic="selection" accessibilityRole="radio" accessibilityState={{ selected }}
                accessibilityLabel={option.label}
                onPress={() => { if (!selected) setThemeMode(option.mode).catch(() => alert('Kaydedilemedi', 'Tema tercihi kaydedilemedi.')); }}
                style={[styles.themeOption, selected && styles.themeOptionOn]}>
                <MaterialCommunityIcons name={option.icon} size={18} color={selected ? colors.red : colors.muted} />
                <Text style={[styles.themeOptionText, selected && styles.themeOptionTextOn]}>{option.label}</Text>
              </Tap>;
            })}
          </View>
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
        {[{ doc: 'privacy', label: 'Gizlilik Politikası', icon: 'shield-lock-outline' }, { doc: 'terms', label: 'Kullanım Koşulları', icon: 'file-document-outline' }].map(item => (
          <TouchableOpacity key={item.doc} style={[styles.settingRow, { marginTop: spacing.sm }]} onPress={() => navigation.navigate('Legal', { doc: item.doc })} accessibilityRole="button" activeOpacity={0.7}>
            <View style={styles.settingLeft}>
              <MaterialCommunityIcons name={item.icon} size={24} color={colors.red} />
              <Text style={styles.settingText}>{item.label}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
          </TouchableOpacity>
        ))}
      </View>
      
      {/* Yalnızca geliştirme sürümünde: tanıtım sorularını yeniden görmek için. Mağaza sürümünde görünmez. */}
      {__DEV__ && <View style={styles.section}>
        <Text style={styles.sectionTitle}>GELİŞTİRİCİ</Text>
        <TouchableOpacity style={styles.settingRow} accessibilityRole="button" activeOpacity={0.7} onPress={() => {
          alert('Tanıtımı yeniden göster', 'Tanıtım soruları sıfırlanır ve oturum kapanır. Misafirsen bu misafir kaydı kaybolur.', [
            { text: 'Sıfırla ve çık', style: 'destructive', icon: 'restart', onPress: () => { void AsyncStorage.multiRemove([ONBOARDING_KEY, ONBOARDING_SEEN_KEY]).then(signOutNow); } },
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

      {/* Hesap işlemleri en altta, tek bir kartta: önce çıkış, ayrı satırda kalıcı silme. */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>HESAP YÖNETİMİ</Text>
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.groupRow} onPress={handleLogout} accessibilityRole="button" activeOpacity={0.7}>
            <View style={styles.settingLeft}>
              <MaterialCommunityIcons name="logout" size={24} color={colors.text} />
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.settingText}>{isGuest ? 'Misafir oturumunu kapat' : 'Çıkış yap'}</Text>
                <Text style={styles.appearanceHint}>{isGuest ? 'Hesap oluşturmadan çıkarsan kayıtların kaybolur.' : 'Kayıtların korunur; tekrar giriş yapınca açılır.'}</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
          </TouchableOpacity>
          <View style={styles.groupDivider} />
          <TouchableOpacity style={styles.groupRow} onPress={openDelete} accessibilityRole="button" activeOpacity={0.7}>
            <View style={styles.settingLeft}>
              <MaterialCommunityIcons name="account-remove-outline" size={24} color={colors.red} />
              <View style={{ flexShrink: 1 }}>
                <Text style={[styles.settingText, { color: colors.red }]}>Hesabımı sil</Text>
                <Text style={styles.appearanceHint}>Bütün kayıtların kalıcı olarak silinir.</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.versionInfo}>Knockout v{version}</Text>
      </ScrollView>
      
      <ThemedDialog
        visible={deleteVisible}
        onClose={() => { if (!deleting) setDeleteVisible(false); }}
        icon="account-remove-outline"
        eyebrow="HESABI SİL"
        title="Hesabın kalıcı olarak silinsin mi?"
        message={isGuest
          ? 'Misafir kaydın, antrenman geçmişin ve rekorların silinir. Bu işlem geri alınamaz.'
          : 'Profilin, antrenman geçmişin, rekorların, kendi programların ve liderlik tablosundaki yerin silinir. Bu işlem geri alınamaz.'}
        actions={[
          { label: deleting ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil', onPress: () => { void confirmDelete(); }, variant: 'danger', icon: 'trash-can-outline' },
          { label: 'Vazgeç', onPress: () => { if (!deleting) setDeleteVisible(false); } },
        ]}
      >
        {!isGuest && <TextInput
          value={deletePassword}
          onChangeText={text => { setDeletePassword(text); setDeleteError(''); }}
          placeholder="Güvenlik için şifren"
          placeholderTextColor={colors.muted}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          accessibilityLabel="Şifre"
          editable={!deleting}
          style={styles.deleteInput}
        />}
        {deleting && <ActivityIndicator color={colors.red} style={{ marginBottom: 10 }} />}
        {!!deleteError && <Text accessibilityLiveRegion="polite" style={styles.deleteError}>{deleteError}</Text>}
      </ThemedDialog>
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
  themeRow: { flexDirection: 'column', alignItems: 'stretch', gap: spacing.md },
  themeSegment: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: radius.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  themeOption: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: 'transparent' },
  themeOptionOn: { backgroundColor: colors.surfaceRaised, borderColor: colors.red },
  themeOptionText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  themeOptionTextOn: { color: colors.text, fontWeight: '800' },
  
  // Çıkış butonu stilleri
  groupCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  groupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, minHeight: 64 },
  groupDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: spacing.md * 2 + 24 },
  
  syncButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised },
  syncButtonText: { ...typography.title, fontSize: 15, color: colors.red },
  deleteInput: { width: '100%', height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surfaceRaised, color: colors.text, paddingHorizontal: 14, fontSize: 16, marginBottom: 10 },
  deleteError: { color: colors.red, fontSize: 13, textAlign: 'center', marginBottom: 6 },
  versionInfo: { ...typography.body, fontSize: 13, textAlign: 'center', marginTop: spacing.xl, marginBottom: spacing.md, color: colors.muted },
});
