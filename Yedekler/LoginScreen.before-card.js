import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDialog } from '../components/DialogProvider';
import Tap from '../components/TapPressable';
import { auth } from '../firebaseConfig';
import { applyOnboardingToProfile } from '../services/onboardingProfile';
import { useTheme } from '../theme/ThemeContext';

export default function LoginScreen({ navigation, route }) {
  const [email, setEmail] = useState('');
  const authLock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(route?.params?.mode !== 'register');

  const { colors } = useTheme();
  const styles = getStyles(colors);
  const alert = useDialog();
  /** Hata ve bilgi pencereleri temaya uygun ortak pencereyle gösterilir. */
  const showCustomAlert = (title, message, icon = 'alert-circle-outline') => alert(title, message, undefined, { icon });

  const handleAuth = async () => {
    if(authLock.current) return;
    if (email.trim() === '' || password === '') {
      showCustomAlert("Eksik Bilgi", "Lütfen e-posta ve şifre alanlarını doldurun.");
      return;
    }

    authLock.current = true; setBusy(true);
    try {
      if (isLogin) {
        // --- SADECE GİRİŞ YAPMA ---
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        // --- YENİ KAYIT VE VERİTABANI PROFİLİ OLUŞTURMA ---
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        // Yeni hesap: tanıtımda girilen isim, boy, kilo ve yaş profile yazılır.
        await applyOnboardingToProfile(credential.user.uid);
        // E-postanın sahibine doğrulama bağlantısı; doğrulanana kadar liderlik tablosu kapalı.
        await sendEmailVerification(credential.user).catch(() => {});
        // AccountProvider creates or repairs the profile through its durable sync queue.
      }
    } catch (error) {
      const errorCode = error.code;
      let errorMessage = "Bir sorun oluştu. Lütfen tekrar deneyin.";

      if (errorCode === 'auth/email-already-in-use') {
        errorMessage = "Bu e-posta adresiyle zaten bir hesap oluşturulmuş. Lütfen giriş yapın.";
      } else if (errorCode === 'auth/invalid-email') {
        errorMessage = "Geçersiz bir e-posta adresi girdiniz.";
      } else if (errorCode === 'auth/weak-password') {
        errorMessage = "Şifreniz çok zayıf. En az 6 karakterli bir şifre belirleyin.";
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

  // YENİ EKLENEN: ŞİFRE SIFIRLAMA FONKSİYONU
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

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      {/* Geri: tanıtımdan gelindiyse plan ekranına döner (misafir seçeneği orada). */}
      <SafeAreaView edges={['top']} style={styles.backBar}>
        <Tap onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/welcome'); }}
          hitSlop={12} accessibilityRole="button" accessibilityLabel="Geri" style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </Tap>
      </SafeAreaView>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>KNOCKOUT</Text>
        <Text style={styles.subtitle}>{isLogin ? 'Giriş Yap' : 'Yeni Hesap Oluştur'}</Text>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="E-posta"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          accessibilityLabel="E-posta"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder={isLogin ? "Şifre" : "Bu uygulama için yeni bir şifre belirle"}
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={isLogin ? "current-password" : "new-password"}
          accessibilityLabel="Şifre"
        />
        
        {/* YENİ EKLENEN: ŞİFREMİ UNUTTUM BUTONU */}
        {isLogin && (
          <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPasswordBtn}>
            <Text style={styles.forgotPasswordText}>Şifremi Unuttum?</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity disabled={busy} style={[styles.mainButton, busy && {opacity:0.6}]} onPress={handleAuth}>
        <Text style={styles.mainButtonText}>
          {busy ? 'BEKLENİYOR…' : isLogin ? 'GİRİŞ YAP' : 'KAYDINI TAMAMLA'}
        </Text>
      </TouchableOpacity>

      <View style={styles.switchContainer}>
        <Text style={styles.switchInfoText}>
          {isLogin ? 'Hesabın yok mu?' : 'Zaten hesabın var mı?'}
        </Text>
        <TouchableOpacity 
          style={styles.switchScreenButton} 
          onPress={() => setIsLogin(!isLogin)}
        >
          <Text style={styles.switchScreenButtonText}>
            {isLogin ? 'KAYIT OL' : 'GİRİŞ EKRANINA DÖN'}
          </Text>
        </TouchableOpacity>
      </View>


    </KeyboardAvoidingView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 20 },
  backBar: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 12, paddingTop: 8 },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerContainer: { marginBottom: 50, alignItems: 'center' },
  title: { fontSize: 42, fontWeight: '900', color: colors.red, letterSpacing: 2, marginBottom: 10 },
  subtitle: { fontSize: 18, color: colors.text, opacity: 0.8 },
  inputContainer: { marginBottom: 30 },
  input: { backgroundColor: colors.surface, color: colors.text, fontSize: 16, padding: 15, borderRadius: 8, marginBottom: 15, borderBottomWidth: 2, borderBottomColor: colors.red },
  forgotPasswordBtn: { alignSelf: 'flex-end', marginTop: -5, marginBottom: 15, minHeight: 44, justifyContent: 'center' },
  forgotPasswordText: { color: colors.muted, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  mainButton: { backgroundColor: colors.red, padding: 18, borderRadius: 8, alignItems: 'center', elevation: 5 },
  mainButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
  switchContainer: { marginTop: 40, alignItems: 'center' },
  switchInfoText: { color: colors.muted, fontSize: 15, marginBottom: 12 },
  switchScreenButton: { backgroundColor: 'transparent', padding: 15, borderRadius: 8, borderWidth: 1.5, borderColor: colors.red, width: '100%', alignItems: 'center' },
  switchScreenButtonText: { color: colors.red, fontSize: 16, fontWeight: 'bold', letterSpacing: 1 },
});
