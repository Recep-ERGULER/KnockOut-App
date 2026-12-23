// screens/CreateAccountScreen.js
// Misafir (anonim) oturumu e-posta/şifreli hesaba bağlar. linkWithCredential aynı UID'yi korur:
// misafirken kaydedilen antrenmanlar, rekorlar ve programlar yeni hesapta kalır.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EmailAuthProvider, linkWithCredential, sendEmailVerification } from 'firebase/auth';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '../components/AccountProvider';
import { useDialog } from '../components/DialogProvider';
import { auth } from '../firebaseConfig';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Hesap oluşturmanın faydaları (ekranda liste olarak gösterilir).
const PERKS = [
  { icon: 'trophy-outline', title: 'Liderlik tablosu', text: 'Rekorlarını paylaş, sıralamaya gir.' },
  { icon: 'cloud-check-outline', title: 'Güvenli yedek', text: 'Telefon değişse de kayıtların kaybolmaz.' },
  { icon: 'cellphone-link', title: 'Her cihazda', text: 'Başka cihazlardan da giriş yapabilirsin.' },
];
// Basit e-posta biçimi kontrolü.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** @param {number} i */
const enter = i => FadeInDown.delay(60 + i * 70).duration(320).reduceMotion(ReduceMotion.System);

/** @param {{ navigation: { goBack: () => void } }} props */
export default function CreateAccountScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const alert = useDialog();
  const { refreshUser, account } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(/** @type {'email' | 'password' | null} */ (null));
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const passwordRef = useRef(/** @type {TextInput | null} */ (null));

  const name = account?.profile?.displayName;
  const emailOk = EMAIL_RE.test(email.trim());
  const passwordOk = password.length >= 8;
  const canSubmit = emailOk && passwordOk && !busy;

  // Formu gönderir: alanları kontrol eder, misafir hesabı e-posta/şifreye bağlar.
  const submit = async () => {
    if (lock.current || !canSubmit) return;
    const user = auth.currentUser;
    if (!user) return;
    if (!user.isAnonymous) { navigation.goBack(); return; }
    lock.current = true; setBusy(true);
    try {
      await linkWithCredential(user, EmailAuthProvider.credential(email.trim(), password));
      // E-postanın gerçekten bu kişiye ait olduğunu doğrulamak için bağlantı gönderilir.
      await sendEmailVerification(user).catch(() => {});
      await user.reload().catch(() => {});
      refreshUser();
      alert('Hesabın hazır', `Antrenmanların hesabına taşındı. ${email.trim()} adresine bir doğrulama bağlantısı gönderdik; tıklayınca liderlik tablosu da açılır. Gelen kutunda yoksa spam (gereksiz) klasörüne bak.`, [{ text: 'Tamam', onPress: () => navigation.goBack() }], { icon: 'email-fast-outline' });
    } catch (error) {
      const code = /** @type {{ code?: string }} */ (error).code;
      const message = code === 'auth/email-already-in-use' || code === 'auth/credential-already-in-use'
        ? 'Bu e-postayla zaten bir hesap var. Misafir kayıtlarını korumak için farklı bir e-posta kullan.'
        : code === 'auth/invalid-email' ? 'Geçersiz bir e-posta adresi girdin.'
        : code === 'auth/weak-password' ? 'Şifren çok zayıf. En az 8 karakter kullan.'
        : code === 'auth/network-request-failed' ? 'İnternet bağlantısı yok. Hesap oluşturmak için bağlantı gerekir.'
        : 'Hesap oluşturulamadı. Tekrar dene.';
      alert('İşlem başarısız', message, undefined, { icon: 'alert-circle-outline' });
    }
    lock.current = false; setBusy(false);
  };

  return <SafeAreaView style={styles.container}>
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.close} accessibilityRole="button" accessibilityLabel="Kapat">
          <MaterialCommunityIcons name="close" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Hesap oluştur</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={enter(0)}>
          <Text style={styles.title}>Emeğini <Text style={{ color: colors.red }}>kaydet.</Text></Text>
          <Text style={styles.lead}>{name ? `${name}, misafir` : 'Misafir'} modundasın. Ücretsiz bir hesapla ilerlemen kalıcı olur.</Text>
        </Animated.View>

        <Animated.View entering={enter(2)} style={styles.perks}>
          {PERKS.map(perk => <View key={perk.icon} style={styles.perk}>
            <View style={styles.perkIcon}><MaterialCommunityIcons name={/** @type {any} */ (perk.icon)} size={20} color={colors.red} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.perkTitle}>{perk.title}</Text>
              <Text style={styles.perkText}>{perk.text}</Text>
            </View>
          </View>)}
        </Animated.View>

        <Animated.View entering={enter(3)} style={{ gap: 12 }}>
          <Text style={styles.label}>E-POSTA ADRESİN</Text>
          <View style={[styles.field, focused === 'email' && styles.fieldFocused]}>
            <MaterialCommunityIcons name="email-outline" size={20} color={focused === 'email' ? colors.red : colors.muted} />
            <TextInput style={styles.input} placeholder="E-posta" placeholderTextColor={colors.muted} value={email} onChangeText={setEmail}
              onFocus={() => setFocused('email')} onBlur={() => setFocused(null)} returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()}
              keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" accessibilityLabel="E-posta" />
            {emailOk && <MaterialCommunityIcons name="check-circle" size={18} color={colors.red} />}
          </View>
          <Text style={[styles.label, { marginTop: 4 }]}>BU UYGULAMA İÇİN YENİ ŞİFRE</Text>
          <View style={[styles.field, focused === 'password' && styles.fieldFocused]}>
            <MaterialCommunityIcons name="lock-outline" size={20} color={focused === 'password' ? colors.red : colors.muted} />
            <TextInput ref={passwordRef} style={styles.input} placeholder="Yeni bir şifre belirle" placeholderTextColor={colors.muted} value={password} onChangeText={setPassword}
              onFocus={() => setFocused('password')} onBlur={() => setFocused(null)} returnKeyType="done" onSubmitEditing={() => { void submit(); }}
              secureTextEntry={!showPassword} autoComplete="new-password" textContentType="newPassword" accessibilityLabel="Şifre" />
            <Pressable onPress={() => setShowPassword(v => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}>
              <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </Pressable>
          </View>
          <View style={styles.rule}>
            <MaterialCommunityIcons name={passwordOk ? 'check-circle' : 'circle-outline'} size={14} color={passwordOk ? colors.red : colors.muted} />
            <Text style={[styles.ruleText, passwordOk && { color: colors.text }]}>En az 8 karakter</Text>
          </View>
          <View style={styles.info}>
            <MaterialCommunityIcons name="information-outline" size={18} color={colors.muted} />
            <Text style={styles.infoText}>Buraya sadece bu uygulamaya girişte kullanacağın yeni bir şifre belirle. Kayıttan sonra e-postana bir doğrulama bağlantısı göndereceğiz.</Text>
          </View>
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={() => { void submit(); }} disabled={!canSubmit} accessibilityRole="button" accessibilityState={{ disabled: !canSubmit, busy }}
          style={({ pressed }) => [styles.button, !canSubmit && styles.buttonDisabled, pressed && canSubmit && { transform: [{ scale: 0.98 }] }]}>
          {busy ? <ActivityIndicator color="#FFF" /> : <>
            <Text style={[styles.buttonText, !canSubmit && { color: colors.muted }]}>HESABIMI OLUŞTUR</Text>
            <MaterialCommunityIcons name="arrow-right" size={22} color={canSubmit ? '#FFF' : colors.muted} />
          </>}
        </Pressable>
        <Text style={styles.privacy}>
          Hesap oluşturarak <Text style={styles.legalLink} onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })} accessibilityRole="link">Kullanım Koşulları</Text>{'\'nı ve '} <Text style={styles.legalLink} onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })} accessibilityRole="link">Gizlilik Politikası</Text>{'\'nı kabul edersin.'}
        </Text>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

// Ekranın stilleri.
const getStyles = colors => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  headerTitle: { color: colors.muted, fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg, gap: spacing.lg },
  title: { ...typography.display, fontSize: 36, lineHeight: 42, color: colors.text },
  lead: { ...typography.body, color: colors.muted, marginTop: spacing.sm },
  perks: { gap: 14 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  perkIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  perkTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  perkText: { color: colors.muted, fontSize: 13, marginTop: 1 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  fieldFocused: { borderColor: colors.red },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '900', letterSpacing: 1.4, marginBottom: -4 },
  info: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.surface },
  infoText: { flex: 1, color: colors.muted, fontSize: 12.5, lineHeight: 18 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 4 },
  ruleText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: 10 },
  button: { flexDirection: 'row', gap: 10, backgroundColor: colors.red, minHeight: 58, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { backgroundColor: colors.surfaceRaised },
  buttonText: { color: '#FFF', fontSize: 17, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1.2 },
  privacy: { color: colors.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  legalLink: { color: colors.text, fontWeight: '700', textDecorationLine: 'underline' },
});
