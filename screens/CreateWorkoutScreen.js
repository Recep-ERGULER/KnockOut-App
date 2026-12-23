// screens/CreateWorkoutScreen.js
// Kişisel program oluşturma ekranı: hareket kütüphanesinden hareket seçilir, set/tekrar/dinlenme girilir
// ve program saveProgram ile kaydedilir (CRUD: Create).
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getAccount, saveProgram, makeId } from '../services/localStore';
import { roundSeconds, seconds, validProgram } from '../services/workoutLogic';
import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { listLayout, revealIn, revealOut } from '../components/motion';
import { getWorkoutCategories } from '../data/workouts';
import { auth } from '../firebaseConfig';
import { spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Program oluşturma ekranı bileşeni.
export default function CreateWorkoutScreen({ navigation }) {
  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors, isDarkMode);

  const [title, setTitle] = useState('');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  // Ekranda bilgi/uyarı penceresi gösterir.
  const showNotice = (title, message, type = 'warning') => {
    Keyboard.dismiss();
    setNotice({ title, message, type });
  };
  const closeNotice = () => {
    const success = notice?.type === 'success';
    setNotice(null);
    if (success) {
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate('Home');
    }
  };

  const workoutCategories = getWorkoutCategories();

  // Kütüphanedeki kategoriyi açar veya kapatır.
  const toggleCategory = (categoryId) => {
    setExpandedCategory(expandedCategory === categoryId ? null : categoryId);
  };

  // Kütüphaneden seçilen hareketi programa ekler.
  const handleAddFromLibrary = (exercise) => {
    setSelectedExercises([
      ...selectedExercises,
      { 
        id: makeId(),
        exerciseKey: exercise.exerciseKey || exercise.id,
        usesWeight: exercise.usesWeight,
        trackingType: exercise.trackingType,
        workSeconds: exercise.workSeconds,
        name: exercise.name, 
        sets: exercise.sets ? exercise.sets.toString() : '3', 
        reps: exercise.reps ? exercise.reps.toString() : '10', 
        rest: exercise.rest ? exercise.rest.replace(' sn', '') : '60',
        purpose: exercise.purpose || 'Özel Hedef'
      }
    ]);
  };

  // Hareketi programdan çıkarır.
  const handleRemoveExercise = (idToRemove) => {
    setSelectedExercises(selectedExercises.filter(ex => ex.id !== idToRemove));
  };

  // Bir hareketin set, tekrar veya dinlenme alanını günceller.
  const handleChange = (id, field, value) => {
    setSelectedExercises(selectedExercises.map(ex => (ex.id === id ? { ...ex, [field]: value } : ex)));
  };

  // Programı doğrular ve kaydeder.
  const handleSave = async () => {
    if (saveLock.current || notice) return;
    if (!title.trim()) {
      showNotice('Programının adı eksik', 'Antrenmanına bir isim ver, ardından kaydetmeye devam edelim.');
      return;
    }
    if (selectedExercises.length === 0) {
      showNotice('İlk hareketini ekle', 'Programını kaydetmek için aşağıdaki hareketlerden en az birini seç.');
      return;
    }
    for (let i = 0; i < selectedExercises.length; i++) {
      const ex = selectedExercises[i];
      if (!ex.name.trim() || !ex.sets || !ex.reps) {
        showNotice('Bir bilgi eksik kaldı', `${i + 1}. hareketin adını, set ve tekrar bilgilerini tamamla.`);
        return;
      }
    }

    saveLock.current = true;
    setSaving(true);
    // Asıl iş ayrı fonksiyonda, temizlik try/catch sonrasında: React Compiler finally içeren kodu atlar.
    const persist = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        showNotice('Oturum bulunamadı', 'Programını kaydetmek için hesabına yeniden giriş yapmalısın.', 'error');
        return;
      }
      
      const account = await getAccount(currentUser.uid);
      const customWorkouts = account.programs.filter(p => !p.deleted);

      const isNameExists = customWorkouts.some(
        w => w.title.trim().toLowerCase() === title.trim().toLowerCase()
      );

      if (isNameExists) {
        showNotice('Bu isim zaten kullanılıyor', 'Programlarını ayırt edebilmek için farklı bir isim seç.');
        return;
      }

      const newWorkout = {
        id: `custom-${makeId()}`,
        isCustom: true,
        title: title.trim(),
        goal: 'Kişisel Antrenman Rutini',
        description: 'Kendi oluşturduğun özel antrenman programı.',
        icon: 'clipboard-edit-outline',
        level: 'Özel',
        duration: 'Süre programa göre değişir',
        exercises: selectedExercises.map((ex, index) => ({
          id: `cw-ex-${Date.now()}-${index}`,
          name: ex.name,
          purpose: ex.purpose,
          exerciseKey: ex.exerciseKey,
          usesWeight: ex.usesWeight,
          trackingType: ex.trackingType,
          workSeconds: undefined,
          sets: Number(ex.sets),
          reps: ex.reps,
          rest: `${ex.rest} sn`,
          description: 'Kendi seçtiğin özel hareket.'
        }))
      };

      // Hangi hareketin hatalı olduğunu söyle: kullanıcı neyi düzelteceğini bilsin.
      const badIndex = newWorkout.exercises.findIndex(ex => !validProgram({ title: newWorkout.title, exercises: [ex] }));
      if (badIndex >= 0) {
        const bad = newWorkout.exercises[badIndex];
        showNotice('Değerleri kontrol et', `${badIndex + 1}. hareket (${bad.name}): set 1–30 olmalı. Tekrar "10", "8–12", "6–8 / taraf" veya "30 m" gibi yazılabilir; süre "60 sn" ya da "2 dk" (en fazla 60 dk). Dinlenme 0–1800 sn.`);
        return;
      }
      if (!validProgram(newWorkout)) {
        showNotice('Değerleri kontrol et', 'Ad en fazla 100 karakter, program en fazla 50 hareket olmalı. Set 1–30, tekrar 1–200 veya artan aralık; raunt en fazla 60 dk, dinlenme 0–1800 sn olmalı.');
        return;
      }
      if (newWorkout.exercises.every(ex => roundSeconds(ex) > 0)) {
        const estimate = newWorkout.exercises.reduce((sum, ex) => sum + ex.sets * (roundSeconds(ex) + seconds(ex.rest)), 0);
        const last = newWorkout.exercises[newWorkout.exercises.length - 1];
        newWorkout.duration = `Yaklaşık ${Math.ceil((estimate - seconds(last.rest)) / 60)} dk`;
      }
      await saveProgram(currentUser.uid, newWorkout);
      
showNotice('Antrenmanın hazır!', `“${title.trim()}” kaydedildi. ${selectedExercises.length} hareketten oluşan programın seni bekliyor.`, 'success');
    };
    try {
      await persist();
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      showNotice('Kaydedemedik', 'Programın bu kez kaydedilemedi. Girdiğin bilgiler burada; tekrar deneyebilirsin.', 'error');
    }
    saveLock.current = false;
    setSaving(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Üst başlık */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Pressable disabled={saving} onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={8}>
            <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>Antrenman Yarat</Text>
        </View>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          accessibilityState={{ disabled: saving, busy: saving }}
          accessibilityRole="button"
          accessibilityLabel="Antrenmanı kaydet"
          style={({ pressed }) => [styles.saveHeaderBtn, pressed && styles.saveHeaderBtnPressed, saving && { opacity: 0.65 }]}
        >
          <View style={styles.saveCheckWrap}>
            {saving ? <ActivityIndicator size="small" color="#FFFFFF" /> : <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />}
          </View>
          <Text style={styles.saveHeaderText}>Kaydet</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={styles.titleSection}>
            <Text style={styles.inputLabel}>PROGRAMININ ADI</Text>
            <TextInput 
              style={styles.titleInput}
              placeholder="Örn: Evde Hızlı Kum Torbası"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* EKLENEN HAREKETLER: her hareketin set, tekrar ve dinlenme alanları */}
          {selectedExercises.length > 0 && (
            <View style={{ marginBottom: spacing.xl }}>
              <Text style={styles.sectionTitle}>EKLENEN HAREKETLER ({selectedExercises.length})</Text>
              
              <View style={styles.exercisesContainer}>
                {selectedExercises.map((exercise, index) => (
                  <Animated.View key={exercise.id} style={styles.exerciseCard} entering={revealIn} exiting={revealOut} layout={listLayout}>
                    
                    <View style={styles.exerciseHeader}>
                      <Text style={styles.exerciseNameText} numberOfLines={1}>{index + 1}. {exercise.name}</Text>
                      <Pressable onPress={() => handleRemoveExercise(exercise.id)} style={{ padding: 10, marginLeft: 'auto' }} accessibilityRole="button" accessibilityLabel={`${exercise.name} hareketini kaldır`}>
                        <MaterialCommunityIcons name="close-circle" size={24} color={colors.muted} />
                      </Pressable>
                    </View>

                    <View style={styles.purposeRow}>
                      <MaterialCommunityIcons name="target" size={16} color={colors.red} />
                      <Text style={styles.purposeText}>{exercise.purpose}</Text>
                    </View>

                    {/* İnteraktif Kırmızı ve Koyu Kapsüller */}
                    <View style={styles.pillsRow}>
                      <View style={styles.redPill}>
                        <TextInput 
                          style={styles.redPillInput} 
                          keyboardType="numeric" 
                          value={exercise.sets} 
                          onChangeText={(val) => handleChange(exercise.id, 'sets', val)} 
                          placeholder="4"
                          placeholderTextColor="rgba(255,255,255,0.5)"
                        />
                        <Text style={styles.redPillText}>x</Text>
                        <TextInput 
                          style={styles.redPillInput} 
                          value={exercise.reps} 
                          onChangeText={(val) => handleChange(exercise.id, 'reps', val)} 
                          placeholder="10"
                          placeholderTextColor="rgba(255,255,255,0.5)"
                        />
                      </View>
                      
                      <View style={styles.darkPill}>
                        <MaterialCommunityIcons name="timer-sand" size={16} color={colors.muted} />
                        <Text style={styles.darkPillText}>Dinlenme</Text>
                        <TextInput 
                          style={styles.darkPillInput} 
                          keyboardType="numeric" 
                          value={exercise.rest} 
                          onChangeText={(val) => handleChange(exercise.id, 'rest', val)} 
                          placeholder="60"
                          placeholderTextColor={colors.muted}
                        />
                        <Text style={styles.darkPillText}>sn</Text>
                      </View>
                    </View>

                  </Animated.View>
                ))}
              </View>
            </View>
          )}

          {/* HAREKET KÜTÜPHANESİ */}
          <Text style={styles.sectionTitle}>HAREKET KÜTÜPHANESİ</Text>
          
          {workoutCategories.map((category) => {
            const isExpanded = expandedCategory === category.id;
            return (
              <Animated.View key={category.id} style={styles.accordionContainer} layout={listLayout}>
                <Pressable 
                  style={[styles.accordionHeader, isExpanded && styles.accordionHeaderActive]} 
                  onPress={() => toggleCategory(category.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                >
                  <View style={styles.accordionHeaderLeft}>
                    <View style={[styles.iconWrap, { backgroundColor: colors.surfaceRaised }]}>
                      <MaterialCommunityIcons name={category.icon} size={22} color={colors.red} />
                    </View>
                    <Text style={styles.accordionTitle}>{category.title}</Text>
                  </View>
                  <MaterialCommunityIcons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={24} color={colors.muted} />
                </Pressable>

                {isExpanded && (
                  <Animated.View style={styles.accordionBody} entering={revealIn} exiting={revealOut}>
                    {category.exercises.map((ex, idx) => (
                      <View key={ex.id} style={[styles.libraryItem, idx === category.exercises.length - 1 && { borderBottomWidth: 0 }]}>
                        <View style={styles.libraryItemLeft}>
                          <Text style={styles.libraryItemName}>{ex.name}</Text>
                          <Text style={styles.libraryItemPurpose}>{ex.purpose}</Text>
                        </View>
                        <Pressable 
                          style={({ pressed }) => [styles.libraryAddBtn, pressed && { opacity: 0.6 }]}
                          onPress={() => handleAddFromLibrary(ex)}
                          accessibilityRole="button"
                          accessibilityLabel={`${ex.name} ekle`}
                        >
                          <MaterialCommunityIcons name="plus" size={18} color="#FFF" />
                          <Text style={styles.libraryAddBtnText}>Ekle</Text>
                        </Pressable>
                      </View>
                    ))}
                  </Animated.View>
                )}
              </Animated.View>
            );
          })}

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal visible={!!notice} transparent animationType="fade" onRequestClose={closeNotice}>
        <View style={styles.noticeOverlay}>
          <SafeAreaView style={{ width: '100%', maxWidth: 390, alignSelf: 'center' }}>
            <ScrollView bounces={false} contentContainerStyle={styles.noticeCard}>
              <View style={styles.noticeTopLine} />
              <View style={styles.noticeIconOuter}>
                <View style={styles.noticeIconInner}>
                  <MaterialCommunityIcons
                    name={notice?.type === 'success' ? 'check-decagram-outline' : notice?.type === 'error' ? 'cloud-alert' : 'clipboard-edit-outline'}
                    size={36} color={colors.red}
                  />
                </View>
              </View>
              <Text style={styles.noticeEyebrow}>{notice?.type === 'success' ? 'KAYIT TAMAMLANDI' : notice?.type === 'error' ? 'TEKRAR DENEYELİM' : 'KÜÇÜK BİR EKSİK'}</Text>
              <Text accessibilityRole="header" style={styles.noticeTitle}>{notice?.title}</Text>
              <Text style={styles.noticeMessage}>{notice?.message}</Text>
              <Pressable accessibilityRole="button" onPress={closeNotice}
                style={({ pressed }) => [styles.noticeButton, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
                <Text style={styles.noticeButtonText}>{notice?.type === 'success' ? 'Harika, Devam Et' : notice?.type === 'error' ? 'Tamam' : 'Düzenlemeye Dön'}</Text>
                <MaterialCommunityIcons name={notice?.type === 'success' ? 'arrow-right' : 'pencil-outline'} size={19} color="#FFFFFF" />
              </Pressable>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const getStyles = (colors, isDarkMode) => StyleSheet.create({
  noticeOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 24 },
  noticeCard: { backgroundColor: colors.surface, borderRadius: 26, borderWidth: 1, borderColor: colors.border, padding: 24, alignItems: 'center', overflow: 'hidden' },
  noticeTopLine: { position: 'absolute', top: 0, width: 64, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: colors.red, alignSelf: 'center' },
  noticeIconOuter: { width: 88, height: 88, borderRadius: 44, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 3, marginBottom: 20 },
  noticeIconInner: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  noticeEyebrow: { color: colors.red, fontSize: 10, fontWeight: '800', letterSpacing: 1.8, textAlign: 'center', marginBottom: 9 },
  noticeTitle: { ...typography.title, color: colors.text, fontSize: 23, textAlign: 'center', marginBottom: 12 },
  noticeMessage: { color: isDarkMode ? '#B5B7C2' : '#626570', fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 24 },
  noticeButton: { width: '100%', minHeight: 48, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  noticeButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14, flexShrink: 1, textAlign: 'center' },
  container: { flex: 1, backgroundColor: colors.background },
  
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  headerTitle: { ...typography.display, flex: 1, fontSize: 22, color: colors.text, marginLeft: spacing.sm },
  backBtn: { padding: 4, marginLeft: -4 },
  saveHeaderBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    minHeight: 44, paddingLeft: 9, paddingRight: 13, paddingVertical: 8,
    marginLeft: 10, borderRadius: 15, backgroundColor: colors.red,
    borderWidth: 1, borderColor: isDarkMode ? '#F35B66' : colors.red,
    shadowColor: colors.red, shadowOffset: { width: 0, height: 3 },
    shadowOpacity: isDarkMode ? 0.2 : 0.12, shadowRadius: 6, elevation: 2,
  },
  saveHeaderBtnPressed: { opacity: 0.85, transform: [{ scale: 0.96 }], elevation: 0 },
  saveCheckWrap: {
    width: 25, height: 25, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center', justifyContent: 'center',
  },
  saveHeaderText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
  
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
  
  titleSection: { marginBottom: spacing.xl },
  inputLabel: { ...typography.body, color: colors.muted, fontSize: 13, fontWeight: 'bold', letterSpacing: 1, marginBottom: 8, marginLeft: 4 },
  titleInput: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, color: colors.text, padding: spacing.lg, fontSize: 18, fontWeight: 'bold' },
  
  sectionTitle: { ...typography.body, color: colors.muted, fontSize: 13, fontWeight: 'bold', letterSpacing: 1, marginBottom: spacing.md, marginLeft: 4 },
  
  // Eklenen hareketler
  exercisesContainer: { gap: spacing.md },
  exerciseCard: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  exerciseNameText: { ...typography.title, fontSize: 18, color: colors.text, flex: 1 },
  
  purposeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.md },
  purposeText: { color: colors.red, fontSize: 13, fontWeight: '600' },
  
  pillsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  
  // İnteraktif Kırmızı Kapsül
  redPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.red, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 50 },
  redPillInput: { color: '#FFF', fontWeight: 'bold', fontSize: 15, textAlign: 'center', minWidth: 24, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.4)', paddingBottom: 2 },
  redPillText: { color: '#FFF', fontWeight: 'bold', fontSize: 14, marginHorizontal: 6 },
  
  // İnteraktif Koyu Kapsül
  darkPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceRaised, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 50, borderWidth: 1, borderColor: colors.border },
  darkPillText: { color: colors.muted, fontWeight: '600', fontSize: 13 },
  darkPillInput: { color: colors.text, fontWeight: 'bold', fontSize: 14, textAlign: 'center', minWidth: 32, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 2 },

  // Kütüphane (Accordion) Stilleri
  accordionContainer: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md, overflow: 'hidden' },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  accordionHeaderActive: { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderBottomWidth: 1, borderBottomColor: colors.border },
  accordionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  accordionTitle: { ...typography.title, fontSize: 16, color: colors.text },
  
  accordionBody: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  libraryItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  libraryItemLeft: { flex: 1, paddingRight: spacing.md },
  libraryItemName: { ...typography.body, fontSize: 15, fontWeight: 'bold', color: colors.text, marginBottom: 2 },
  libraryItemPurpose: { ...typography.body, fontSize: 12, color: colors.muted },
  
  libraryAddBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.red, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 50, gap: 4 },
  libraryAddBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 }
});
