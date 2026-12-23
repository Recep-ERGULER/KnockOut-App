// screens/ProfileScreen.js
// Profil ekranı: isim, kilo, boy, yaş, kütle indeksi, kilo takibi, kişisel rekorlar, gelişim grafiği ve liderlik tablosu paylaşımı.
// Profil saveProfile ile güncellenir (CRUD: Update).
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNetworkState } from 'expo-network';
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '../components/AccountProvider';
import BmiCard from '../components/BmiCard';
import { useDialog } from '../components/DialogProvider';
import GuestGate from '../components/GuestGate';
import VerifyEmailCard from '../components/VerifyEmailCard';
import WeightTracker from '../components/WeightTracker';
import { auth } from '../firebaseConfig';
import { saveProfile } from '../services/localStore';
import { usePlan } from '../services/plan';
import { confirmPrivacy } from '../services/sync';
import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { cleanWeightInput, formatNumber, parseBodyWeight } from '../utils/bodyMetrics';
import { canonicalLeaderboardExercise, LEADERBOARD_EXERCISES, leaderboardRecord, leaderboardStatus } from '../utils/leaderboard';
import { validAge, validHeight, validName } from '../utils/onboardingPlan';
import { acceptWeightInput, isValidWeight, WEIGHT_HINT, } from '../utils/weightValidation';

// Türkçe aylar
const trMonths = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

// Profil ekranı bileşeni.
export default function ProfileScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const { user, account, retrySync, isGuest, needsVerification } = useAccount();
  const alert = useDialog();
  const { plan } = usePlan(user?.uid);
  const userData = account?.profile || {};
  const loading = !account;
  const isPublic = userData.isPublic === true;
  // Silinmemiş antrenmanlar (grafik ve rekorlar için).
  const historyData = (account?.workouts || []).filter(w => !w.deleted);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [pendingPublic, setPendingPublic] = useState(/** @type {boolean | null} */ (null));
  const shownPublic = pendingPublic ?? isPublic;
  const network = useNetworkState();
  const offline = network.isConnected === false;

  if (pendingPublic !== null && !savingPrivacy && isPublic === pendingPublic) setPendingPublic(null);

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editAge, setEditAge] = useState('');
  const [saving, setSaving] = useState(false);

  const [isPrModalVisible, setIsPrModalVisible] = useState(false);
  const [selectedPrExercise, setSelectedPrExercise] = useState('');
  const [editPrWeight, setEditPrWeight] = useState('');
  const [savingPr, setSavingPr] = useState(false);
  const [weightError, setWeightError] = useState('');

  // Kilo alanına yalnızca geçerli değer (0–600) yazılabilir.
  const changeWeight = (value, previous, setter) => {
    setWeightError(isValidWeight(value) ? '' : WEIGHT_HINT);
    setter(acceptWeightInput(previous, value));
  };

  // Liderlik tablosunda görünme tercihini değiştirir (sunucu onayıyla).
  const handleTogglePublic = async (newValue) => {
    if (savingPrivacy) return;
    if (offline) {
      alert('İnternet gerekiyor', 'Paylaşım ayarı sunucuda onaylanarak değişir. Bağlantı gelince tekrar dene.', undefined, { icon: 'cloud-off-outline' });
      return;
    }
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    setPendingPublic(newValue);
    setSavingPrivacy(true);
    try {
      await confirmPrivacy(currentUser.uid, newValue);
    } catch (error) {
      setPendingPublic(null);
      console.error("Gizlilik güncellenirken hata oluştu:", error);
      const permissionDenied = error?.code === 'permission-denied' || error?.code === 'firestore/permission-denied';
      const unreachable = error?.code === 'unavailable' || error?.code === 'auth/network-request-failed';
      alert('Değişiklik kaydedilemedi', permissionDenied
        ? 'Sunucu bu değişikliğe izin vermedi. Firebase erişim kuralları kontrol edilmeli. Gizlilik ayarın değişmedi.'
        : unreachable ? 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene. Gizlilik ayarın değişmedi.'
        : 'Gizlilik ayarın değişmedi. Tekrar dene.');
    }
    setSavingPrivacy(false);
  };

  // Profil formunu doğrular ve kaydeder.
  const handleSaveProfile = async () => {
  // Tanıtımla aynı kural: 2–40 karakter.
  if (!validName(editName)) {
    alert('Adını kontrol et', 'Adın 2–40 karakter olmalı.'); return;
  }
  if (editHeight.trim() && !validHeight(editHeight.trim())) {
    alert('Boyunu kontrol et', 'Boyunu 50–250 cm arasında gir veya alanı boş bırak.'); return;
  }
  if (editAge.trim() && !validAge(editAge.trim())) {
    alert('Yaşını kontrol et', 'Knockout 13 yaş ve üzeri içindir. Yaşını 13–90 arasında gir veya alanı boş bırak.'); return;
  }
  const newWeight = parseBodyWeight(editWeight);
  if (editWeight.trim() && newWeight === null) {
    alert('Kilonu kontrol et', 'Kilonu 30–250 kg arasında gir veya alanı boş bırak.'); return;
  }

  setSaving(true);

  try {
    const currentUser = auth.currentUser;

    if (currentUser) {
      await saveProfile(
        currentUser.uid,
        {
          displayName: editName.trim(),
          weight: newWeight === null ? '' : String(newWeight),
          height: editHeight,
          age: editAge.trim(),
        }
      );

      void retrySync();

      setIsEditModalVisible(false);
    }
  } catch (error) {
    console.error('Güncelleme hatası:', error);
    alert('Kaydedilemedi', 'Değişiklikler kaydedilemedi. Tekrar dene.');
  }
  setSaving(false);
};
  // Elle düzenlenen kişisel rekoru kaydeder.
  const handleSavePr = async () => {
  if (!isValidWeight(editPrWeight, { required: true })) {
    setWeightError(WEIGHT_HINT);
    return;
  }

  setSavingPr(true);

  try {
    const currentUser = auth.currentUser;

    if (currentUser) {
      await saveProfile(
        currentUser.uid,
        {
          prs: {
            [selectedPrExercise]: Number(editPrWeight),
          },
        }
      );

      void retrySync();

      setIsPrModalVisible(false);
    }
  } catch (error) {
    console.error('PR Güncelleme hatası:', error);
    alert('Kaydedilemedi', 'Rekor kaydedilemedi. Tekrar dene.');
  }
  setSavingPr(false);
};

  // Profil düzenleme penceresini mevcut bilgilerle açar.
  const openProfileEditor = () => {
    const weight = parseBodyWeight(userData?.weight);
    setWeightError('');
    setEditName(userData?.displayName || '');
    setEditWeight(weight === null ? '' : formatNumber(weight));
    setEditHeight(userData?.height != null ? String(userData.height) : '');
    setEditAge(userData?.age != null ? String(userData.age) : '');
    setIsEditModalVisible(true);
  };

  // Rekor düzenleme penceresini açar.
  const openPrEditModal = (exercise, weight) => {
  setWeightError('');
  setSelectedPrExercise(exercise);
  setEditPrWeight(weight.toString());
  setIsPrModalVisible(true);
};

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.red} />
      </SafeAreaView>
    );
  }

  // Sıralama hareketlerinin rekoru elle eklenmez: antrenmanda kaydedilen setlerden gelir.
  // Henüz kaydı olmayan hareketler tek bir bilgi kartında listelenir.
  const renderMissingLeaderboardPrs = () => {
    const missing = LEADERBOARD_EXERCISES.filter(exercise => leaderboardRecord(userData?.prs, exercise) === 0);
    if (missing.length === 0) return null;
    return (
      <View key="board-missing" style={styles.prBoardInfo}>
        <MaterialCommunityIcons name="trophy-outline" size={22} color={colors.muted} />
        <View style={{ flex: 1 }}>
          <Text style={styles.prBoardInfoTitle}>Liderlik hareketleri</Text>
          <Text style={styles.prBoardInfoText}>{missing.join(' · ')}</Text>
          <Text style={styles.prBoardInfoText}>Bu hareketleri içeren bir antrenmanda setini ağırlığıyla kaydettiğinde rekorun burada ve liderlik tablosunda görünür.</Text>
        </View>
      </View>
    );
  };

  // Sıralama hareketlerinde rekorun tabloya gidip gitmediğini kısaca söyler.
  const renderBoardStatus = (/** @type {string} */ name) => {
    const exercise = canonicalLeaderboardExercise(name);
    if (!exercise) return null;
    const { status, value } = leaderboardStatus(userData, exercise);
    const text = status === 'cap' ? 'Kilona göre çok yüksek · tabloya gönderilmez'
      : status === 'manual' ? (value > 0 ? `Elle girildi · tabloda ${value} kg (antrenmandan)` : 'Elle girildi · tabloda görünmez')
      : status === 'published' ? (userData.isPublic === true ? 'Liderlik tablosunda' : 'Paylaşım kapalı · tabloda görünmez') : '';
    return text ? <Text style={styles.prBoardStatus} numberOfLines={2}>{text}</Text> : null;
  };

  // Kişisel rekorlar listesini çizer.
  const renderPRs = () => {
    const prs = userData?.prs;
    const prArray = Object.entries(prs || {}).filter(([exercise]) => !exercise.toLowerCase().includes('mk-'));
    if (prArray.length === 0) return <><View style={styles.emptyPrContainer}><Text style={styles.emptyPrText}>Henüz rekor kaydedilmedi.</Text></View>{renderMissingLeaderboardPrs()}</>;

    prArray.sort((a, b) => a[0].localeCompare(b[0]));

    return [...prArray.map(([exercise, weight]) => (
      <View key={exercise} style={styles.prBox}>
        <View style={styles.prLeft}>
           <MaterialCommunityIcons name="crown" size={24} color={colors.red} />
           <View style={{ flex: 1 }}>
             <Text style={styles.prExerciseName} numberOfLines={1}>{exercise.toUpperCase()}</Text>
             {renderBoardStatus(exercise)}
           </View>
        </View>
        <View style={styles.prRight}>
          <Text style={styles.prWeightText}>{weight} <Text style={styles.prUnit}>kg</Text></Text>
          <TouchableOpacity onPress={() => openPrEditModal(exercise, weight)} style={styles.prEditBtn}
            accessibilityRole="button" accessibilityLabel={`${exercise} rekorunu düzenle`} hitSlop={8}>
            <MaterialCommunityIcons name="pencil-outline" size={20} color={colors.muted} />
          </TouchableOpacity>
        </View>
      </View>
    )), ...renderMissingLeaderboardPrs()];
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Savaşçı Profili</Text>
        <TouchableOpacity onPress={openProfileEditor} style={styles.editButtonIcon} accessibilityRole="button" accessibilityLabel="Profili düzenle">
          <MaterialCommunityIcons name="pencil" size={24} color={colors.red} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xl * 2 }}>
          <View style={styles.profileCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarLetter}>
                {userData?.displayName ? userData.displayName.charAt(0).toUpperCase() : 'B'}
              </Text>
            </View>
            <Text style={styles.nameText}>{userData?.displayName || (isGuest ? 'Misafir Savaşçı' : 'İsimsiz Savaşçı')}</Text>
            <Text style={styles.emailText}>{isGuest ? 'Misafir modu' : (auth.currentUser?.email || userData?.email)}</Text>

            <View style={styles.physicalStatsRow}>
                <View style={styles.physicalStat}>
                    <MaterialCommunityIcons name="human-male-height" size={20} color={colors.muted} />
                    <Text style={styles.physicalStatText}>{userData?.height ? `${userData.height} cm` : '--'}</Text>
                </View>
                <View style={styles.physicalStatDivider} />
                <View style={styles.physicalStat}>
                    <MaterialCommunityIcons name="weight-kilogram" size={20} color={colors.muted} />
                    <Text style={styles.physicalStatText}>{userData?.weight ? `${String(userData.weight).replace('.', ',')} kg` : '--'}</Text>
                </View>
                <View style={styles.physicalStatDivider} />
                <View style={styles.physicalStat}>
                    <MaterialCommunityIcons name="cake-variant-outline" size={20} color={colors.muted} />
                    <Text style={styles.physicalStatText}>{userData?.age ? `${userData.age} yaş` : '--'}</Text>
                </View>
            </View>
          </View>

          {/* VÜCUT KÜTLE İNDEKSİ VE KİLO TAKİBİ */}
          <BmiCard height={userData?.height} weight={userData?.weight} age={userData?.age} onAddInfo={openProfileEditor}
            style={{ marginHorizontal: spacing.lg, marginBottom: spacing.lg }} />
          {!!user && <WeightTracker uid={user.uid} profile={userData} fatLoss={plan?.goalLabel === 'Yağ yakımı'} onChanged={() => { void retrySync(); }} />}

          {needsVerification && <View style={{ marginHorizontal: spacing.lg, marginBottom: spacing.md }}><VerifyEmailCard /></View>}

          {/* LİDERLİK TABLOSU AYARLARI (misafire kapalı) */}
          {needsVerification ? null : isGuest ? <View style={{ marginHorizontal: spacing.lg, marginBottom: spacing.xl }}>
            <GuestGate compact icon="trophy-outline" title="Liderlik tablosuna katıl"
              body="Misafir modundasın. Rekorlarını paylaşmak ve sıralamayı görmek için hesap oluştur."
              onCreate={() => navigation.navigate('CreateAccount')} />
          </View> : <View style={styles.leaderboardCard}>
            <View style={styles.publicToggleRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.publicToggleTitle}>Rekorlarımı Herkese Aç</Text>
                <Text style={styles.publicToggleDesc}>Yalnızca görünen adın ve rekorların paylaşılır. E-posta, boy ve kilon gizli kalır.</Text>
                {savingPrivacy && <View style={styles.privacyStatus} accessibilityLiveRegion="polite">
                  <ActivityIndicator size="small" color={colors.muted} />
                  <Text style={styles.privacyStatusText}>{pendingPublic ? 'Paylaşım açılıyor…' : 'Paylaşım kapatılıyor…'}</Text>
                </View>}
              </View>
              <Switch
                value={shownPublic}
                onValueChange={handleTogglePublic}
                accessibilityLabel="Rekorlarımı herkese aç"
                accessibilityState={{ busy: savingPrivacy }}
                trackColor={{ false: colors.border, true: colors.redDark }}
                thumbColor={shownPublic ? colors.red : colors.muted}
              />
            </View>
            <TouchableOpacity style={styles.leaderboardBtn} onPress={() => navigation.navigate('Leaderboard')}>
              <MaterialCommunityIcons name="trophy-outline" size={22} color="#FFF" />
              <Text style={styles.leaderboardBtnText}>LİDERLİK TABLOSUNU GÖR</Text>
            </TouchableOpacity>
          </View>}

          <ProgressPanel history={historyData} colors={colors} />

          {/* KİŞİSEL REKORLAR */}
          <View style={styles.prSection}>
              <View style={styles.sectionHeader}>
                  <MaterialCommunityIcons name="weight-lifter" size={24} color={colors.red} />
                  <Text style={styles.sectionTitleText}>KİŞİSEL REKORLAR · EN AĞIR KALDIRIŞ</Text>
              </View>
              <Text style={styles.prHint}>Liderlik tablosuna yalnızca antrenmanda kaydettiğin set ağırlıkları gider. Elle düzelttiğin rekorlar sadece profilinde görünür.</Text>
              {renderPRs()}
          </View>
      </ScrollView>

      {/* PROFİL DÜZENLEME MODALI */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent={true} onRequestClose={() => setIsEditModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Profili Düzenle</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>İsim Soyisim</Text>
              <TextInput style={styles.input} value={editName} onChangeText={text => setEditName(text.slice(0, 40))} maxLength={40} placeholder="Adın veya takma adın" placeholderTextColor={colors.muted} />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                <Text style={styles.inputLabel}>Boy (cm)</Text>
                <TextInput style={styles.input} value={editHeight} onChangeText={text => setEditHeight(text.replace(/[^0-9]/g, '').slice(0, 3))} keyboardType="number-pad" maxLength={3} placeholder="50–250" placeholderTextColor={colors.muted} />
              </View>
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                <Text style={styles.inputLabel}>Kilo (kg)</Text>
               <TextInput
                    style={styles.input}
                    value={editWeight}
                    onChangeText={value => setEditWeight(cleanWeightInput(value))}
                    maxLength={5}
                    keyboardType="decimal-pad"
                    placeholder="30–250"
                    placeholderTextColor={colors.muted}
                  />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Yaş</Text>
              <TextInput style={styles.input} value={editAge} onChangeText={text => setEditAge(text.replace(/[^0-9]/g, '').slice(0, 2))} keyboardType="number-pad" maxLength={2} placeholderTextColor={colors.muted} />
            </View>

            {!!weightError && (
              <Text accessibilityLiveRegion="polite" style={{ color: colors.red }}>
                {weightError}
              </Text>
            )}

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                KAYDET
              </Text>
            )}
</TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* REKOR DÜZENLEME PENCERESİ */}
      <Modal visible={isPrModalVisible} animationType="fade" transparent={true} onRequestClose={() => setIsPrModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rekoru Düzenle</Text>
              <TouchableOpacity onPress={() => setIsPrModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{selectedPrExercise.toUpperCase()} (kg)</Text>
              <TextInput 
                style={[styles.input, { fontSize: 24, textAlign: 'center', paddingVertical: 15 }]} 
                value={editPrWeight} 
                onChangeText={value => changeWeight(value, editPrWeight, setEditPrWeight)}
                maxLength={3} 
                keyboardType="numeric" 
                autoFocus={true}
                placeholderTextColor={colors.muted} 
              />
            </View>
            <Text accessibilityLiveRegion="polite" style={{ color: weightError ? colors.red : colors.muted }}>
              {weightError || WEIGHT_HINT}
            </Text>
            <Text style={{ color: colors.muted, marginTop: 6 }}>
              Girdiğin değer bu hareketin rekoru olur; daha önceki antrenmanlar onu geçersiz kılmaz. Rekoru kaldırmak için 0 gir.
              {canonicalLeaderboardExercise(selectedPrExercise) ? ' Bu değer liderlik tablosuna gitmez; tablo antrenmanda kaydettiğin setlerden hesaplanır.' : ''}
            </Text>
            <TouchableOpacity style={styles.saveButton} onPress={handleSavePr} disabled={savingPr} accessibilityRole="button">
              {savingPr ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveButtonText}>KAYDET</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

// Ekranın stilleri.
const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerContainer: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  header: { padding: spacing.lg, paddingBottom: spacing.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.display, fontSize: 32, color: colors.text },
  editButtonIcon: { padding: spacing.sm },

  profileCard: { backgroundColor: colors.surface, marginHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.lg, borderRadius: radius.md, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  avatarCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.red, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  avatarLetter: { fontSize: 40, fontWeight: 'bold', color: '#FFF' },
  nameText: { ...typography.display, fontSize: 24, color: colors.text, marginBottom: 4 },
  emailText: { ...typography.body, fontSize: 14, color: colors.muted, marginBottom: spacing.lg },

  physicalStatsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.pill, marginBottom: spacing.sm, marginHorizontal: -spacing.md },
  physicalStat: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  physicalStatText: { color: colors.text, fontWeight: 'bold', fontSize: 13 },
  physicalStatDivider: { width: 1, height: 20, backgroundColor: colors.border, marginHorizontal: spacing.sm },

  leaderboardCard: { backgroundColor: colors.surface, marginHorizontal: spacing.lg, marginBottom: spacing.xl, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  publicToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  publicToggleTitle: { ...typography.title, fontSize: 16, color: colors.text },
  privacyStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  privacyStatusText: { color: colors.muted, fontSize: 12 },
  publicToggleDesc: { ...typography.body, fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 18 },
  leaderboardBtn: { backgroundColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: radius.sm, gap: spacing.sm },
  leaderboardBtnText: { color: '#FFF', fontSize: 15, fontWeight: 'bold', letterSpacing: 1 },

  // Grafik stilleri
  chartSection: { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xl, ...shadows.card },
  chartChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  chartChipActive: { backgroundColor: colors.red, borderColor: colors.red },
  chartChipText: { color: colors.muted, fontWeight: 'bold', fontSize: 13 },
  chartChipTextActive: { color: '#FFF' },
  chartWrapper: { alignItems: 'center', marginTop: spacing.sm, paddingTop: spacing.md, paddingRight: 10 },

  prSection: { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, paddingBottom: 0, ...shadows.card },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  sectionTitleText: { ...typography.title, fontSize: 15, color: colors.text, letterSpacing: 1 },

  prBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.background, padding: spacing.md, borderRadius: radius.sm, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  prLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, paddingRight: 15 },
  prExerciseName: { ...typography.body, fontSize: 16, color: colors.text, fontWeight: 'bold' },
  prBoardStatus: { color: colors.muted, fontSize: 12, marginTop: 2 },
  prBoardInfo: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radius.sm, marginBottom: spacing.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, backgroundColor: colors.background },
  prBoardInfoTitle: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  prBoardInfoText: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  prHint: { color: colors.muted, fontSize: 13, lineHeight: 18, marginBottom: spacing.md },
  prRight: { flexDirection: 'row', alignItems: 'center' },
  prWeightText: { ...typography.display, fontSize: 26, color: colors.red },
  prUnit: { fontSize: 14, color: colors.muted },
  prEditBtn: { padding: 4, marginLeft: spacing.sm, backgroundColor: colors.surfaceRaised, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },

  emptyPrContainer: { paddingVertical: spacing.xl, alignItems: 'center', marginBottom: spacing.md },
  emptyPrText: { color: colors.muted, textAlign: 'center', fontStyle: 'italic' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg ?? 24, borderTopRightRadius: radius.lg ?? 24, padding: spacing.xl, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  modalTitle: { ...typography.display, fontSize: 24, color: colors.text },
  inputGroup: { marginBottom: spacing.lg },
  rowInputs: { flexDirection: 'row', justifyContent: 'space-between' },
  inputLabel: { ...typography.body, color: colors.muted, marginBottom: spacing.sm, marginLeft: 4 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, color: colors.text, padding: spacing.md, fontSize: 16 },
  saveButton: { backgroundColor: colors.red, padding: spacing.md, borderRadius: radius.md, alignItems: 'center', marginTop: spacing.md },
  saveButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 }
});
// Her nokta bir antrenmanın kaydedilen maksimum ağırlığıdır; tahmini 1RM değildir.
export function progressRecords(history, exercise, days = 0, now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setHours(0, 0, 0, 0);
  if (days) cutoff.setDate(cutoff.getDate() - days + 1);
  return (Array.isArray(history) ? history : []).flatMap((workout, index) => {
    const raw = workout?.weights?.[exercise];
    if (raw == null || raw === '' || typeof raw === 'boolean') return [];
    const value = Number(raw);
    const date = new Date(workout.date);
    if (!Number.isFinite(value) || value <= 0 || value > 600 ||
        !Number.isFinite(date.getTime()) || date > now || (days && date < cutoff)) return [];
    return [{ value, date, key: `${workout.id || index}-${index}`,
      label: `${date.getDate()} ${trMonths[date.getMonth()]}`,
      fullDate: `${date.getDate()} ${trMonths[date.getMonth()]} ${date.getFullYear()}` }];
  }).sort((a, b) => a.date - b.date);
}

// Kilo değerini Türkçe sayı biçiminde yazar (ör. 72,5).
const formatKg = value => Number(value.toFixed(2)).toLocaleString('tr-TR');

// Gelişim grafiği: seçilen hareketin ağırlığının zaman içindeki değişimi.
function ProgressPanel({ history, colors }) {
  const styles = progressStyles(colors);
  const [selected, setSelected] = useState(null);
  const [days, setDays] = useState(0);
  const [width, setWidth] = useState(0);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const exercises = useMemo(() => [...new Set(history.flatMap(workout => Object.keys(workout?.weights || {})))].filter(name => progressRecords(history, name).length > 0)
    .sort((a, b) => a.localeCompare(b, 'tr')), [history]);
  const exercise = exercises.includes(selected) ? selected : exercises[0];
  const records = useMemo(() => progressRecords(history, exercise, days), [history, exercise, days]);

  const first = records[0];
  const last = records[records.length - 1];
  const best = records.reduce((max, row) => Math.max(max, row.value), 0);
  const change = records.length > 1 ? last.value - first.value : null;
  const percent = change == null ? null : change / first.value * 100;
  const tint = change > 0 ? '#168A65' : change < 0 ? colors.red : colors.muted;
  const yMax = Math.max(20, Math.ceil(best * 1.15 / 20) * 20);
  const plotWidth = Math.max(80, width - 54);
  const point = records.find(row => row.key === selectedPoint) || last;
  const chart = records.map(row => ({ ...row,
    dataPointWidth: 44,
    dataPointHeight: 44,
    
    customDataPoint: () => <View pointerEvents="none" style={styles.pointTarget}>
      <View style={[styles.pointHalo, row.key === selectedPoint && styles.pointHaloSelected]}>
        <View style={[styles.pointDot, { backgroundColor: row.value === best ? '#B78016' : colors.red },
          row.value === best && styles.pointDotSelected,
          row.key === selectedPoint && styles.pointDotSelected]} />
      </View>
    </View>,
    onPress: () => setSelectedPoint(row.key),
  }));
  const recent = [...records].reverse().slice(0, showAll ? records.length : 5);

  return <View style={styles.card}>
    <View style={styles.heading}>
      <View style={styles.headingIcon}><MaterialCommunityIcons name="chart-line" size={24} color={colors.red} /></View>
      <View style={{ flex: 1 }}><Text style={styles.eyebrow}>ANTRENMAN GÜNLÜĞÜ</Text>
        <Text style={styles.title}>Gücünün izini sür.</Text></View>
    </View>
    <Text style={styles.description}>Her antrenmanda kaydettiğin maksimum ağırlığı karşılaştır.</Text>
    {exercises.length === 0 ? <View style={styles.empty}>
      <MaterialCommunityIcons name="chart-timeline-variant" size={44} color={colors.red} />
      <Text style={styles.emptyTitle}>İlk nokta senden.</Text>
      <Text style={styles.description}>Antrenman sonunda bir hareket için ağırlık kaydet. Gelişim grafiğin burada oluşacak.</Text>
    </View> : <>
      <Text style={styles.label}>HAREKET SEÇ</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {exercises.map(name => <TouchableOpacity key={name} accessibilityRole="button"
          accessibilityState={{ selected: exercise === name }} onPress={() => { setSelected(name); setSelectedPoint(null); }}
          style={[styles.chip, exercise === name && { backgroundColor: colors.red, borderColor: colors.red }]}>
          <Text style={[styles.chipText, exercise === name && { color: '#FFF' }]}>{name}</Text>
        </TouchableOpacity>)}
      </ScrollView>
      <View style={styles.periods}>{[[30, '30 gün'], [90, '90 gün'], [180, '6 ay'], [0, 'Tümü']].map(([value, label]) =>
        <TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{ selected: days === value }}
          onPress={() => { setDays(value); setSelectedPoint(null); }} style={[styles.period, days === value && { backgroundColor: colors.surfaceRaised }]}>
          <Text style={{ color: days === value ? colors.text : colors.muted, fontWeight: days === value ? '800' : '500', fontSize: 12 }}>{label}</Text>
        </TouchableOpacity>)}
      </View>
      {days === 180 && <Text style={styles.small}>* Son 180 gün</Text>}
      {records.length === 0 ? <View style={styles.empty}>
        <MaterialCommunityIcons name="calendar-blank-outline" size={36} color={colors.muted} />
        <Text style={styles.emptyTitle}>Bu dönemde kayıt yok.</Text>
        <TouchableOpacity onPress={() => setDays(0)} style={styles.chip}><Text style={styles.chipText}>Tüm geçmişi göster</Text></TouchableOpacity>
      </View> : <>
        <View style={styles.hero}>
          <Text style={styles.label}>SON KAYIT · {last.fullDate}</Text>
          <Text style={styles.heroValue}>{formatKg(last.value)} <Text style={styles.unit}>kg</Text></Text>
          <View style={styles.change}>
            <MaterialCommunityIcons name={change > 0 ? 'trending-up' : change < 0 ? 'trending-down' : 'minus'} size={20} color={tint} />
            <Text style={{ color: tint, fontSize: 14, fontWeight: '700', flexShrink: 1 }}>{change == null ? 'Karşılaştırma için bir kayıt daha gerekli' :
              `${change > 0 ? '+' : ''}${formatKg(change)} kg (${percent > 0 ? '+' : ''}${formatKg(percent)}%) · dönemin ilk kaydına göre`}</Text>
          </View>
        </View>
        <View style={styles.metrics}>
          {[['Dönem rekoru', `${formatKg(best)} kg`, 'trophy-outline'], ['İlk kayıt', `${formatKg(first.value)} kg`, 'flag-outline'], ['Kayıt', String(records.length), 'calendar-check-outline']].map(([label, value, icon]) =>
            <View key={label} style={styles.metric}><MaterialCommunityIcons name={icon} size={18} color={colors.red} />
              <Text style={styles.metricValue}>{value}</Text><Text style={styles.small}>{label}</Text></View>)}
        </View>
        <View style={styles.legend}><Text style={styles.small}>AĞIRLIK (kg)</Text><Text style={[styles.small, { color: '#B78016' }]}>● Dönem rekoru</Text></View>
        <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={styles.plot}>
          {width > 0 && <LineChart key={`${exercise}-${days}-${width}-${records.length}`}
            data={chart} width={plotWidth} height={190} maxValue={yMax} noOfSections={4}
            color={colors.red} thickness={3} curved={false} areaChart
            startFillColor={colors.red} endFillColor={colors.red} startOpacity={0.16} endOpacity={0.01}
            dataPointsColor={colors.red} dataPointsRadius={4} yAxisLabelWidth={40}
            spacing={Math.max(66, (plotWidth - 44) / Math.max(1, records.length - 1))}
            initialSpacing={22} endSpacing={22} scrollToEnd scrollAnimation={false}
            yAxisColor="transparent" xAxisColor={colors.border} rulesColor={colors.border} rulesType="dashed"
            yAxisTextStyle={{ color: colors.muted, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: colors.muted, fontSize: 10 }}
            focusEnabled
            focusedDataPointIndex={records.findIndex(row => row.key === selectedPoint)}
            onFocus={item => item?.key && setSelectedPoint(item.key)}
            unFocusOnPressOut={false}
            showStripOnFocus={false}
            onPress={item => item?.key && setSelectedPoint(item.key)}
          />}
        </View>
        <View accessibilityLiveRegion="polite" style={styles.readout}>
          <Text style={styles.small}>{selectedPoint ? 'SEÇİLİ KAYIT' : 'SON KAYIT'} · {point.fullDate}</Text>
          <Text style={styles.readoutValue}>{formatKg(point.value)} kg</Text>
        </View>
        <Text style={styles.small}>Noktaya dokun; önceki kayıtlar için grafiği yatay kaydır. Noktalar antrenman sırasındadır; aralarındaki gün sayısı eşit olmayabilir.</Text>
        {records.length === 1 && <Text style={styles.note}>İlk kaydın hazır. İkinci kayıtla birlikte değişimi karşılaştırabileceksin.</Text>}
        <View style={styles.logHeading}><Text style={styles.logTitle}>Kayıt detayları</Text><Text style={styles.small}>{records.length} kayıt</Text></View>
        {recent.map(row => <TouchableOpacity key={row.key} accessibilityRole="button"
          accessibilityLabel={`${row.fullDate}, ${formatKg(row.value)} kilogram`}
          onPress={() => setSelectedPoint(row.key)}
          style={[styles.logRow, selectedPoint === row.key && { backgroundColor: colors.surfaceRaised }]}>
          <Text style={{ color: colors.text, flex: 1, fontSize: 13 }}>{row.fullDate}</Text>
          {row.value === best && <MaterialCommunityIcons name="trophy-outline" size={16} color="#B78016" />}
          <Text style={styles.logValue}>{formatKg(row.value)} kg</Text>
        </TouchableOpacity>)}
        {records.length > 5 && <TouchableOpacity onPress={() => setShowAll(value => !value)} style={styles.more}>
          <Text style={{ color: colors.red, fontWeight: '700' }}>{showAll ? 'Son 5 kaydı göster' : `Tüm kayıtları göster (${records.length})`}</Text>
        </TouchableOpacity>}
        <Text style={styles.note}>Bu grafik girilen ağırlıkları gösterir; tekrar ve teknik bilgisi olmadan tek başına güç artışını ya da 1RM değerini ölçmez.</Text>
      </>}
    </>}
  </View>;
}

// Grafik panelinin stilleri.
const progressStyles = colors => StyleSheet.create({
  card: { marginHorizontal: spacing.lg, padding: 16, marginBottom: spacing.xl, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  heading: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 },
  headingIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.surfaceRaised, justifyContent: 'center', alignItems: 'center' },
  eyebrow: { color: colors.red, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 22, fontWeight: '900', marginTop: 4 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  label: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 0.6, marginTop: 18, marginBottom: 10 },
  chips: { gap: 8, paddingBottom: 4 },
  chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14 },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  periods: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: 12, padding: 4, marginTop: 16 },
  period: { flex: 1, minHeight: 42, justifyContent: 'center', alignItems: 'center', borderRadius: 9 },
  hero: { paddingBottom: 18 }, heroValue: { color: colors.text, fontSize: 46, fontWeight: '900', fontVariant: ['tabular-nums'] },
  unit: { color: colors.muted, fontSize: 20, fontWeight: '500' },
  change: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 8 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  metric: { flexGrow: 1, flexBasis: 80, backgroundColor: colors.background, borderRadius: 14, padding: 10, gap: 6 },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  small: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  legend: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
  plot: { width: '100%', overflow: 'hidden', paddingTop: 8 },
  pointTarget: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pointHalo: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  pointHaloSelected: { borderColor: colors.red, backgroundColor: colors.surface },
  pointDot: { width: 8, height: 8, borderRadius: 4 },
  pointDotSelected: { width: 12, height: 12, borderRadius: 6 },
  readout: { backgroundColor: colors.surfaceRaised, borderRadius: 12, padding: 12, marginTop: 10, marginBottom: 10 },
  readoutValue: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 4 },
  logHeading: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, marginBottom: 8 },
  logTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  logRow: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border, minHeight: 44, borderRadius: 8 },
  logValue: { color: colors.text, fontSize: 14, fontWeight: '800' },
  more: { padding: 14, alignItems: 'center' },
  note: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 14 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 30 },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
});
