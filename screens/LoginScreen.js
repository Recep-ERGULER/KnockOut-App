import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';

import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const authLock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

  const showCustomAlert = (title, message) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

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
        await createUserWithEmailAndPassword(auth, email.trim(), password);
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
    } finally { authLock.current = false; setBusy(false); }
  };

  // YENİ EKLENEN: ŞİFRE SIFIRLAMA FONKSİYONU
  const handleForgotPassword = async () => {
    if (email.trim() === '') {
      showCustomAlert("Eksik Bilgi", "Lütfen şifrenizi sıfırlamak için e-posta kutucuğunu doldurun.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      showCustomAlert("Bağlantı Gönderildi", "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu ve spam klasörünü kontrol edin.");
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
      <View style={styles.headerContainer}>
        <Text style={styles.title}>KNOCKOUT</Text>
        <Text style={styles.subtitle}>{isLogin ? 'Giriş Yap' : 'Yeni Hesap Oluştur'}</Text>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="E-posta"
          placeholderTextColor="#666"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Şifre"
          placeholderTextColor="#666"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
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

      {/* ÖZEL TEMALI UYARI PENCERESİ */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={alertVisible}
        onRequestClose={() => setAlertVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>{alertTitle}</Text>
            <Text style={styles.modalMessage}>{alertMessage}</Text>
            <TouchableOpacity 
              style={styles.modalButton} 
              onPress={() => setAlertVisible(false)}
            >
              <Text style={styles.modalButtonText}>TAMAM</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', padding: 20 },
  headerContainer: { marginBottom: 50, alignItems: 'center' },
  title: { fontSize: 42, fontWeight: '900', color: '#E53935', letterSpacing: 2, marginBottom: 10 },
  subtitle: { fontSize: 18, color: '#FFF', opacity: 0.8 },
  inputContainer: { marginBottom: 30 },
  input: { backgroundColor: '#1E1E1E', color: '#FFF', fontSize: 16, padding: 15, borderRadius: 8, marginBottom: 15, borderBottomWidth: 2, borderBottomColor: '#E53935' },
  
  // YENİ EKLENEN STİLLER
  forgotPasswordBtn: { alignSelf: 'flex-end', marginTop: -5, marginBottom: 15 },
  forgotPasswordText: { color: '#aaa', fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  
  mainButton: { backgroundColor: '#E53935', padding: 18, borderRadius: 8, alignItems: 'center', elevation: 5 },
  mainButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
  switchContainer: { marginTop: 40, alignItems: 'center' },
  switchInfoText: { color: '#aaa', fontSize: 15, marginBottom: 12 },
  switchScreenButton: { backgroundColor: 'transparent', padding: 15, borderRadius: 8, borderWidth: 1.5, borderColor: '#E53935', width: '100%', alignItems: 'center' },
  switchScreenButtonText: { color: '#E53935', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.75)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { width: '85%', backgroundColor: '#1E1E1E', borderRadius: 12, padding: 25, alignItems: 'center', borderWidth: 1, borderColor: '#E53935', elevation: 10 },
  modalTitle: { color: '#E53935', fontSize: 22, fontWeight: '900', marginBottom: 15, letterSpacing: 1 },
  modalMessage: { color: '#FFF', fontSize: 16, textAlign: 'center', marginBottom: 25, lineHeight: 22, opacity: 0.9 },
  modalButton: { backgroundColor: '#E53935', paddingVertical: 12, paddingHorizontal: 40, borderRadius: 8, width: '100%', alignItems: 'center' },
  modalButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 }
});