// components/VerifyEmailCard.js
// E-postası doğrulanmamış hesaba gösterilen kart. Kayıtta gönderilen bağlantıya tıklanınca
// "Doğruladım" ile hesap yenilenir; Firebase'in yeni token'ı liderlik tablosu kuralını da açar.
// Böylece başkasının e-postasıyla açılan hesap, o e-postaya erişmeden doğrulanamaz.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { sendEmailVerification } from 'firebase/auth';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccount } from './AccountProvider';
import { useDialog } from './DialogProvider';
import { auth } from '../firebaseConfig';
import { radius, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

/** @param {{ reason?: string }} props */
export default function VerifyEmailCard({ reason = 'Liderlik tablosu ve hesap kurtarma için e-postanı doğrula.' }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const alert = useDialog();
  const { checkVerification } = useAccount();
  const [busy, setBusy] = useState(/** @type {'send' | 'check' | null} */ (null));
  const email = auth.currentUser?.email || '';

  const resend = async () => {
    const user = auth.currentUser;
    if (!user || busy) return;
    setBusy('send');
    try {
      await sendEmailVerification(user);
      alert('E-posta gönderildi', `${email} adresine doğrulama bağlantısı gönderdik. Gelen kutunu ve spam klasörünü kontrol et.`, undefined, { icon: 'email-fast-outline' });
    } catch (error) {
      const code = /** @type {{ code?: string }} */ (error).code;
      alert('Gönderilemedi', code === 'auth/too-many-requests' ? 'Çok sık denedin. Birkaç dakika sonra tekrar dene.' : 'Doğrulama e-postası gönderilemedi. İnternet bağlantını kontrol et.');
    }
    setBusy(null);
  };

  const check = async () => {
    if (busy) return;
    setBusy('check');
    const ok = await checkVerification();
    setBusy(null);
    if (!ok) alert('Henüz doğrulanmadı', 'E-postadaki bağlantıya tıkladıktan sonra tekrar dene.', undefined, { icon: 'email-alert-outline' });
  };

  return <View style={styles.card}>
    <View style={styles.row}>
      <View style={styles.icon}><MaterialCommunityIcons name="email-check-outline" size={22} color={colors.red} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>E-postanı doğrula</Text>
        <Text style={styles.body}>{reason}{email ? ` Bağlantıyı ${email} adresine gönderdik; görmezsen spam klasörüne bak.` : ''}</Text>
      </View>
    </View>
    <View style={styles.actions}>
      <Pressable onPress={() => { void check(); }} style={[styles.btn, styles.btnPrimary]} accessibilityRole="button">
        {busy === 'check' ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnPrimaryText}>Doğruladım</Text>}
      </Pressable>
      <Pressable onPress={() => { void resend(); }} style={styles.btn} accessibilityRole="button">
        {busy === 'send' ? <ActivityIndicator color={colors.text} /> : <Text style={styles.btnText}>Tekrar gönder</Text>}
      </Pressable>
    </View>
  </View>;
}

// Kartın stilleri.
const getStyles = colors => StyleSheet.create({
  card: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.redDark, gap: spacing.md },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 16, fontWeight: '900' },
  body: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: colors.red, borderColor: colors.red },
  btnText: { color: colors.text, fontWeight: '800' },
  btnPrimaryText: { color: '#FFF', fontWeight: '900' },
});
