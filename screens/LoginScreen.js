// screens/LoginScreen.js
// Giriş ve kayıt ekranı (Firebase Authentication):
// e-posta/şifre ile giriş, yeni hesap oluşturma, e-posta doğrulama, şifre sıfırlama ve misafir girişi.
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInAnonymously, signInWithEmailAndPassword } from 'firebase/auth';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDialog } from '../components/DialogProvider';
import Tap from '../components/TapPressable';
import { auth } from '../firebaseConfig';
import { applyOnboardingToProfile, discardOnboardingAnswers } from '../services/onboardingProfile';
import { useTheme } from '../theme/ThemeContext';

// Giriş/kayıt ekranı bileşeni. isLogin true ise giriş, false ise kayıt formu gösterilir.
export default function LoginScreen({ navigation, route }) {
  const [email, setEmail] = useState('');
  const authLock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(route?.params?.mode !== 'register');
  const [showPassword, setShowPassword] = useState(false);
  const [guestBusy, setGuestBusy] = useState(false);
  const passwordRef = useRef(/** @type {TextInput | null} */ (null));

  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors, isDarkMode);
  const alert = useDialog();
  // Temaya uygun uyarı penceresi gösterir.
  const showCustomAlert = (title, message, icon = 'alert-circle-outline') => alert(title, message, undefined, { icon });

  // Giriş veya kayıt: alanları kontrol eder, Firebase'e gönderir, hata kodunu Türkçe mesaja çevirir.
  const handleAuth = async () => {
    if(authLock.current) return;
    if (email.trim() === '' || password === '') {
      showCustomAlert("Eksik Bilgi", "Lütfen e-posta ve şifre alanlarını doldurun.");
      return;
    }
    
    if (!isLogin && password.length < 8) {
      showCustomAlert("Şifre çok kısa", "Güvenliğin için en az 8 karakterli bir şifre belirle.");
      return;
    }

    authLock.current = true; setBusy(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        await discardOnboardingAnswers();
      } else {
        // Yeni kayıt: hesap oluşturulur ve profil hazırlanır.
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        // Yeni hesap: tanıtımda girilen isim, boy, kilo ve yaş profile yazılır.
        await applyOnboardingToProfile(credential.user.uid);
        // E-postanın sahibine doğrulama bağlantısı; doğrulanana kadar liderlik tablosu kapalı.
        await sendEmailVerification(credential.user).catch(() => {});
        // Profili AccountProvider oluşturur veya onarır; işlem kalıcı eşitleme kuyruğuna yazılır.
      }
    } catch (error) {
      const errorCode = error.code;
      let errorMessage = "Bir sorun oluştu. Lütfen tekrar deneyin.";

      if (errorCode === 'auth/email-already-in-use') {
        errorMessage = "Bu e-posta adresiyle zaten bir hesap oluşturulmuş. Lütfen giriş yapın.";
      } else if (errorCode === 'auth/invalid-email') {
        errorMessage = "Geçersiz bir e-posta adresi girdiniz.";
      } else if (errorCode === 'auth/weak-password') {
        errorMessage = "Şifreniz çok zayıf. En az 8 karakterli bir şifre belirleyin.";
      } else if (errorCode === 'auth/user-not-found' || errorCode === 'auth/invalid-credential') {
        errorMessage = "Bu e-posta veya şifre ile eşleşen bir hesap bulunamadı.";
      } else if (errorCode === 'auth/network-request-failed') {
        errorMessage = "İnternet bağlantısı yok. İlk giriş için bağlantı gerekir.";
      } else if (errorCode === 'auth/too-many-requests') {
        errorMessage = "Çok fazla başarısız deneme yaptınız. Lütfen daha sonra tekrar deneyin.";
      }

      showCustomAlert("İşlem Başarısız", errorMessage);
    }
    authLock.current = false; setBusy(false);
  };

  // Şifre sıfırlama bağlantısını e-postaya gönderir.
  const handleForgotPassword = async () => {
    if (email.trim() === '') {
      showCustomAlert("Eksik Bilgi", "Lütfen şifrenizi sıfırlamak için e-posta kutucuğunu doldurun.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      showCustomAlert("Bağlantı Gönderildi", "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu ve spam klasörünü kontrol edin.", 'email-check-outline');
    } catch (error) {
      let errorMessage = "Şifre sıfırlama e-postası gönderilemedi. Lütfen tekrar deneyin.";
      
      if (error.code === 'auth/invalid-email') {
        errorMessage = "Lütfen geçerli bir e-posta adresi girin.";
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = "Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.";
      }

      showCustomAlert("İşlem Başarısız", errorMessage);
    }
  };

  // Hesap açmadan misafir (anonim) oturumla devam eder.
  const continueAsGuest = async () => {
    if (guestBusy || busy) return;
    setGuestBusy(true);
    try {
      const credential = await signInAnonymously(auth);
      await applyOnboardingToProfile(credential.user.uid);
    } catch (error) {
      const code = /** @type {{ code?: string }} */ (error).code;
      showCustomAlert('Giriş yapılamadı', code === 'auth/network-request-failed'
        ? 'İnternet bağlantısı yok. Misafir girişi için bir kez bağlantı gerekir.'
        : code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
          ? 'Misafir girişi şu an kapalı. Hesap oluşturarak devam edebilirsin.'
          : 'Misafir girişi yapılamadı. Tekrar dene.', 'account-alert-outline');
      setGuestBusy(false);
    }
  };

  // Geri tuşu: önceki ekran yoksa karşılama ekranına döner.
  const goBack = () => { if (router.canGoBack()) router.back(); else router.replace('/welcome'); };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.container}>
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <Tap onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Geri" style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
          </Tap>
        </View>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.cardIcon}>
              <MaterialCommunityIcons name={isLogin ? 'login' : 'account-plus'} size={28} color={colors.red} />
            </View>
            <Text style={styles.title} accessibilityRole="header">{isLogin ? 'Giriş yap' : 'Hesap oluştur'}</Text>

            <View style={styles.field}>
              <Text style={styles.label}>E-POSTA</Text>
              <View style={styles.inputBox}>
                <MaterialCommunityIcons name="email-outline" size={20} color={colors.muted} />
                <TextInput
                  style={styles.input}
                  placeholder="ornek@mail.com"
                  placeholderTextColor={colors.muted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoComplete="email"
                  textContentType="emailAddress"
                  accessibilityLabel="E-posta"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{isLogin ? 'ŞİFRE' : 'BU UYGULAMA İÇİN YENİ ŞİFRE'}</Text>
              <View style={styles.inputBox}>
                <MaterialCommunityIcons name="lock-outline" size={20} color={colors.muted} />
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  placeholder={isLogin ? '••••••••' : 'En az 8 karakter'}
                  placeholderTextColor={colors.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  textContentType={isLogin ? 'password' : 'newPassword'}
                  accessibilityLabel="Şifre"
                  returnKeyType="go"
                  onSubmitEditing={handleAuth}
                />
                <Tap haptic="selection" onPress={() => setShowPassword(v => !v)} hitSlop={10} accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                  <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
                </Tap>
              </View>
            </View>

            <Tap disabled={busy} onPress={handleAuth} accessibilityRole="button" accessibilityState={{ disabled: busy, busy }}
              style={[styles.mainButton, busy && { opacity: 0.7 }]}>
              {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.mainButtonText}>{isLogin ? 'GİRİŞ YAP' : 'KAYDINI TAMAMLA'}</Text>}
            </Tap>

            {isLogin && (
              <Tap haptic="selection" onPress={handleForgotPassword} accessibilityRole="button" style={styles.forgotBtn}>
                <Text style={styles.forgotText}>Şifremi unuttum</Text>
              </Tap>
            )}
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} /><Text style={styles.dividerText}>veya</Text><View style={styles.dividerLine} />
          </View>

          <Tap disabled={guestBusy} onPress={() => { void continueAsGuest(); }} accessibilityRole="button" accessibilityState={{ busy: guestBusy }} style={styles.ghostButton}>
            {guestBusy ? <ActivityIndicator color={colors.text} /> : <Text style={styles.ghostText}>Misafir olarak devam et</Text>}
          </Tap>

          {!isLogin && <Text style={styles.legalText}>
            Kayıt olarak <Text style={styles.legalLink} onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })} accessibilityRole="link">Kullanım Koşulları</Text>{'\'nı ve '} <Text style={styles.legalLink} onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })} accessibilityRole="link">Gizlilik Politikası</Text>{'\'nı kabul edersin.'}
          </Text>}

          <Tap haptic="selection" onPress={() => { setIsLogin(!isLogin); setShowPassword(false); }} accessibilityRole="button" style={styles.switchBtn}>
            <Text style={styles.switchText}>
              {isLogin ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? '}
              <Text style={styles.switchStrong}>{isLogin ? 'Kayıt ol' : 'Giriş yap'}</Text>
            </Text>
          </Tap>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// Ekranın stilleri.
const getStyles = (colors, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { paddingHorizontal: 12, paddingTop: 4 },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 24, gap: 16 },
  cardIcon: { width: 56, height: 56, borderRadius: 16, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', backgroundColor: isDarkMode ? 'rgba(230,57,70,0.14)' : 'rgba(217,4,41,0.08)' },
  title: { color: colors.text, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  field: { gap: 6 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: isDarkMode ? colors.surface : colors.background },
  input: { flex: 1, minWidth: 0, color: colors.text, fontSize: 16, paddingVertical: 0 },
  mainButton: { height: 56, borderRadius: 14, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  mainButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 },
  forgotBtn: { alignSelf: 'center', minHeight: 36, justifyContent: 'center' },
  forgotText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: { color: colors.muted, fontSize: 12 },
  ghostButton: { height: 54, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  ghostText: { color: colors.text, fontSize: 15, fontWeight: '800' },
  switchBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  switchText: { color: colors.muted, fontSize: 14 },
  legalText: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 16 },
  legalLink: { color: colors.text, fontWeight: '700', textDecorationLine: 'underline' },
  switchStrong: { color: colors.red, fontWeight: '800' },
});
