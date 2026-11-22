import { useAccount } from '../components/AccountProvider';
import { getAccount, makeId, saveDraft, saveWorkout } from '../services/localStore';
import { elapsed, remaining } from '../services/workoutLogic';
import { isValidWeight, WEIGHT_HINT } from '../utils/weightValidation';
// screens/ActiveWorkoutScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, AppState, BackHandler, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { auth } from '../firebaseConfig';

import { getCategoryById } from '../data/workouts';
import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

const parseRestTime = (restStr) => {
  if (!restStr) return 60;
  if (restStr.includes('sn')) return parseInt(restStr) || 60;
  if (restStr.includes('dk')) return (parseInt(restStr) || 1) * 60;
  return 60;
};

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
};

export function selectWorkoutSession(params, draft) {
  const resumeDraft = params?.resume === 'true' || params?.resume === true;
  const initialDraft = resumeDraft ? draft : null;
  return {
    initialDraft,
    category: resumeDraft ? draft?.program : params?.workoutData || getCategoryById(params?.categoryId),
  };
}

export default function ActiveWorkoutScreen(props) {
  const { user } = useAccount();
  const [loaded, setLoaded] = useState(null);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    let active = true;
    if (!user) return;
    getAccount(user.uid).then(account => {
      if (active) setLoaded({ draft: account.draft });
    }).catch(() => { if (active) setLoadError('Antrenman okunamadı. Geri dönüp tekrar dene.'); });
    return () => { active = false; };
  }, [user]);
  if (!loaded) return <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    {loadError ? <><Text>{loadError}</Text><Pressable onPress={props.navigation.goBack}><Text>Geri Dön</Text></Pressable></> : <ActivityIndicator />}
  </SafeAreaView>;
  const { category, initialDraft } = selectWorkoutSession(props.route.params, loaded.draft);
  if (!category?.exercises?.length) return <SafeAreaView><Text>Antrenman verisi bulunamadı.</Text><Pressable onPress={props.navigation.goBack}><Text>Geri Dön</Text></Pressable></SafeAreaView>;
  return <ActiveSession key={initialDraft?.id || category.id} {...props} category={category} initialDraft={initialDraft} />;
}

function ActiveSession({ navigation, category, initialDraft }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const { retrySync } = useAccount();
  const [sessionId] = useState(() => initialDraft?.id || makeId());
  const [currentIndex, setCurrentIndex] = useState(initialDraft?.index || 0);
  const [currentSet, setCurrentSet] = useState(initialDraft?.set || 1);
  const [mode, setMode] = useState(initialDraft?.phase === 'finished' ? 'exercise' : initialDraft?.phase || 'prepare');
  const [timeLeft, setTimeLeft] = useState(() => initialDraft ? remaining(initialDraft, initialDraft.pausedAt ?? Date.now()) : 5);
  const [globalTime, setGlobalTime] = useState(() => initialDraft ? Math.floor(elapsed(initialDraft, initialDraft.pausedAt ?? Date.now())) : 0);
  const [exerciseTime, setExerciseTime] = useState(() => initialDraft?.phase === 'exercise' ? Math.max(0, Math.floor(((initialDraft.pausedAt ?? Date.now()) - initialDraft.phaseStartedAt) / 1000)) : 0);
  const [isFinished, setIsFinished] = useState(initialDraft?.phase === 'finished');
  const [isPaused, setIsPaused] = useState(!!initialDraft);
  const [weights, setWeights] = useState(initialDraft?.weights || {});
  const [weightError, setWeightError] = useState('');
  const [saving, setSaving] = useState(false);
  const [exitVisible, setExitVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [exitError, setExitError] = useState('');
  const savingLock = useRef(false);
  const saved = useRef(false);
  const snapshot = useRef(null);
  const uid = auth.currentUser?.uid;
  const requestExit = useCallback(() => {
    if (savingLock.current || saved.current) return;
    setIsPaused(true);
    setExitError('');
    setExitVisible(true);
  }, []);
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestExit();
      return true;
    });
    return () => subscription.remove();
  }, [requestExit]));
  const confirmExit = async () => {
    if (savingLock.current) return;
    savingLock.current = true;
    setExiting(true);
    try {
      if (!uid) throw new Error('Oturum bulunamadı.');
      await saveDraft(uid, snapshot.current);
      saved.current = true;
      navigation.goBack();
    } catch {
      setExitError('İlerleme kaydedilemedi. Çıkmak için tekrar dene.');
    } finally {
      savingLock.current = false;
      setExiting(false);
    }
  };
  const exitDialog = (
    <Modal visible={exitVisible} transparent animationType="fade" onRequestClose={() => { if (!exiting) setExitVisible(false); }}>
      <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: spacing.lg }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md }}>
          <Text style={{ color: colors.text, fontSize: 21, fontWeight: '700' }}>Antrenmandan çıkmak istiyor musun?</Text>
          <Text style={{ color: colors.muted, lineHeight: 22 }}>İlerlemen saklanacak. Ana sayfadaki devam et seçeneğiyle bu antrenmana dönebilirsin. Başka bir antrenman seçersen yeni antrenman başlayacak.</Text>
          {!!exitError && <Text accessibilityLiveRegion="polite" style={{ color: colors.red }}>{exitError}</Text>}
          <Pressable disabled={exiting} onPress={() => { setExitVisible(false); setIsPaused(false); }} style={styles.actionButton}>
            <Text style={styles.buttonText}>Antrenmana Devam Et</Text>
          </Pressable>
          <Pressable disabled={exiting} onPress={confirmExit} style={styles.skipExerciseBtn}>
            <Text style={{ color: colors.text, fontSize: 16 }}>{exiting ? 'Kaydediliyor…' : 'Evet, Çık'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
  useEffect(() => {
    const now = Date.now();
    snapshot.current = {
    id: sessionId, program: category, index: currentIndex, set: currentSet,
    phase: isFinished ? 'finished' : mode, phaseSeconds: mode === 'exercise' ? 0 : timeLeft,
    phaseStartedAt: mode === 'exercise' ? now - exerciseTime * 1000 : now,
    elapsed: globalTime, startedAt: now, pausedAt: now,
    sets: initialDraft?.sets || [], weights,
    };
  }, [sessionId, category, currentIndex, currentSet, isFinished, mode, timeLeft, exerciseTime, globalTime, initialDraft, weights]);
  useEffect(() => {
    if (!uid || saved.current || savingLock.current) return;
    void saveDraft(uid, snapshot.current).catch(() => setWeightError('İlerleme kaydedilemedi. Tekrar dene.'));
  }, [uid, currentIndex, currentSet, mode, isFinished, isPaused, weights]);
  useEffect(() => {
    const checkpoint = () => {
      if (uid && !saved.current && !savingLock.current) void saveDraft(uid, snapshot.current).catch(() => setWeightError('İlerleme kaydedilemedi. Tekrar dene.'));
    };
    const timer = setInterval(checkpoint, 10000);
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') { setIsPaused(true); checkpoint(); }
    });
    return () => { clearInterval(timer); subscription.remove(); checkpoint(); };
  }, [uid]);

  const exercises = category.exercises;
  const currentExercise = exercises[currentIndex];
  const isLastExercise = currentIndex === exercises.length - 1;
  const totalSets = currentExercise.sets;

  useEffect(() => {
    let timer = null;
    if (!isFinished && !isPaused) {
      timer = setInterval(() => setGlobalTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isFinished, isPaused]);

  useEffect(() => {
    if (isFinished || isPaused || mode === 'exercise') return;
    const timer = setTimeout(() => {
      if (timeLeft > 0) { setTimeLeft(value => value - 1); return; }
      if (mode === 'prepare') {
        setMode('exercise'); setExerciseTime(0);
      } else if (currentSet < totalSets) {
        setCurrentSet(value => value + 1); setMode('exercise'); setExerciseTime(0);
      } else if (isLastExercise) {
        setIsFinished(true);
      } else {
        setCurrentIndex(value => value + 1); setCurrentSet(1); setMode('prepare'); setTimeLeft(5);
      }
    }, timeLeft > 0 ? 1000 : 0);
    return () => clearTimeout(timer);
  }, [mode, timeLeft, isFinished, isPaused, currentSet, totalSets, isLastExercise]);

  useEffect(() => {
    let interval = null;
    if (mode === 'exercise' && !isFinished && !isPaused) {
      interval = setInterval(() => setExerciseTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [mode, isFinished, isPaused]);

  const startRest = () => {
    setTimeLeft(parseRestTime(currentExercise.rest));
    setMode('rest');
    setIsPaused(false);
  };

  const handleNextSet = () => {
    if (currentSet < totalSets) {
      setCurrentSet(prev => prev + 1);
      setMode('exercise');
      setExerciseTime(0);
      setIsPaused(false);
    } else handleNextExercise();
  };

  const handleNextExercise = () => {
    if (isLastExercise) setIsFinished(true);
    else {
      setCurrentIndex(prev => prev + 1);
      setCurrentSet(1);
      setMode('prepare'); 
      setTimeLeft(5);
      setIsPaused(false);
    }
  };

  const handleAction = () => {
    if (isPaused) setIsPaused(false);
    if (mode === 'prepare') {
      setMode('exercise');
      setExerciseTime(0);
    } else if (mode === 'exercise') {
      if (currentSet < totalSets) startRest(); 
      else handleNextExercise(); 
    } else handleNextSet(); 
  };

 // YENİ: Ağırlık girişini hareketin ismiyle hafızaya alır
  const handleWeightChange = (exerciseName, text) => {
    if (!isValidWeight(text)) {
      setWeightError(WEIGHT_HINT);
      return;
    }
    setWeightError('');
    setWeights(prev => ({ ...prev, [exerciseName]: text }));
  };

  const saveAndExit = async () => {
    if (savingLock.current) return;
    if (!Object.values(weights).every(value => isValidWeight(value))) {
      setWeightError('Kaydetmeden önce ağırlıkları düzelt. ' + WEIGHT_HINT);
      return;
    }
    if (!uid) { setWeightError('Oturum bulunamadı. Tekrar giriş yap.'); return; }
    savingLock.current = true;
    setSaving(true);
    try {
      await saveWorkout(uid, {
        id: sessionId, date: new Date().toISOString(), categoryId: category.id,
        categoryTitle: category.title, duration: globalTime, weights,
        sets: initialDraft?.sets || [],
      });
      saved.current = true;
      void retrySync();
      navigation.reset({ routes: [{ name: 'Home' }] });
    } catch {
      setWeightError('Antrenman kaydedilemedi. Tekrar dene.');
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  };

  const renderPauseButton = () => (
    <Pressable 
      onPress={() => setIsPaused(!isPaused)} 
      style={({ pressed }) => [
        styles.pauseBtn, 
        isPaused && styles.pauseBtnActive,
        pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] }
      ]}
    >
      <MaterialCommunityIcons name={isPaused ? "play" : "pause"} size={22} color={isPaused ? '#FFF' : colors.red} />
      <Text style={[styles.pauseBtnText, isPaused && { color: '#FFF' }]}>
        {isPaused ? 'DEVAM ET' : 'DURDUR'}
      </Text>
    </Pressable>
  );

  if (isFinished) {
    return (
      <SafeAreaView style={styles.container}>
        {exitDialog}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.finishedScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.finishedHeader}>
              <View style={styles.trophyWrap}>
                <MaterialCommunityIcons name="trophy-award" size={60} color={colors.red} />
              </View>
              <Text style={styles.finishedTitle}>Antrenman Tamamlandı!</Text>
              
              <View style={styles.statsBox}>
                <View style={styles.statItem}>
                  <MaterialCommunityIcons name="timer-outline" size={24} color={colors.muted} />
                  <Text style={styles.statLabel}>Toplam Süre</Text>
                  <Text style={styles.statValue}>{formatTime(globalTime)}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <MaterialCommunityIcons name="dumbbell" size={24} color={colors.muted} />
                  <Text style={styles.statLabel}>Hareket</Text>
                  <Text style={styles.statValue}>{exercises.length}</Text>
                </View>
              </View>
            </View>

            {/* YENİ: GÜNÜN REKORLARI (1RM FORMU) */}
            <View style={styles.recordsSection}>
              <Text style={styles.recordsTitle}>Günün Rekorları (Opsiyonel)</Text>
              <Text style={styles.recordsSubtitle}>Kaldırdığın maksimum ağırlıkları kaydet. En fazla 3 rakam, 0–600 kg.</Text>
              
              {weightError ? <Text accessibilityLiveRegion="polite" style={{ color: colors.red, marginBottom: 12 }}>{weightError}</Text> : null}
              {exercises.map((ex) => (
                <View key={ex.id} style={styles.recordRow}>
                  <Text style={styles.recordExName} numberOfLines={1}>{ex.name}</Text>
                  <View style={styles.recordInputWrap}>
                    <TextInput
                      style={styles.recordInput}
                      placeholder="0"
                      placeholderTextColor={colors.muted}
                      keyboardType="number-pad"
                      maxLength={3}
                      value={weights[ex.name] || ''}
                      onChangeText={(val) => handleWeightChange(ex.name, val)}
                    />
                    <Text style={styles.recordUnit}>kg</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={styles.bottomBar}>
            <Pressable disabled={saving} onPress={saveAndExit} style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}>
              <Text style={styles.buttonText}>{saving ? 'Kaydediliyor…' : 'Kaydet ve Çık'}</Text>
              <MaterialCommunityIcons name="content-save-check" size={24} color="#FFF" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {exitDialog}
      <View style={styles.header}>
        <Text style={styles.progressText}>{currentIndex + 1} / {exercises.length}</Text>
        <View style={styles.globalTimer}>
          <MaterialCommunityIcons name={isPaused ? "pause-circle" : "clock-outline"} size={16} color={isPaused ? colors.muted : colors.red} />
          <Text style={[styles.globalTimerText, isPaused && { color: colors.muted }]}>{formatTime(globalTime)}</Text>
        </View>
        <Pressable onPress={requestExit} accessibilityLabel="Antrenmandan çık">
          <MaterialCommunityIcons name="close" size={28} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.content}>
        {mode === 'prepare' ? (
          <View style={styles.timerContainer}>
            <View style={[styles.fadeGroup, isPaused && styles.dimmed]}>
              <MaterialCommunityIcons name="lightning-bolt" size={64} color={colors.red} />
              <Text style={styles.timerTitle}>{isPaused ? 'DURAKLATILDI' : 'HAZIR OL!'}</Text>
              <Text style={styles.timerClock}>{timeLeft}</Text>
            </View>
            <View style={styles.pauseWrapper}>
              {renderPauseButton()}
            </View>
          </View>
        ) : mode === 'exercise' ? (
          <View style={styles.exerciseView}>
            <View style={[styles.fadeGroup, isPaused && styles.dimmed]}>
              <Text style={styles.exerciseName}>{currentExercise.name}</Text>
              <View style={styles.activeTimerRow}>
                <MaterialCommunityIcons name="timer-outline" size={36} color={colors.red} />
                <Text style={styles.activeTimerClock}>{formatTime(exerciseTime)}</Text>
              </View>
            </View>
            
            <View style={styles.pauseWrapper}>
              {renderPauseButton()}
            </View>

            <View style={[styles.fadeGroup, isPaused && styles.dimmed]}>
              <View style={styles.setTracker}>
                <Text style={styles.setTrackerText}>SET {currentSet} / {totalSets}</Text>
              </View>
              <View style={styles.statsRow}>
                <View style={styles.statsPill}><Text style={styles.statsText}>{currentExercise.reps}</Text></View>
                <View style={styles.restPill}>
                  <MaterialCommunityIcons name="timer-sand" size={16} color={colors.muted} />
                  <Text style={styles.restText}>Dinlenme: {currentExercise.rest}</Text>
                </View>
              </View>
              <Text style={styles.description}>{currentExercise.description}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.timerContainer}>
            <View style={[styles.fadeGroup, isPaused && styles.dimmed]}>
              <MaterialCommunityIcons name="timer-outline" size={64} color={colors.red} />
              <Text style={styles.timerTitle}>{isPaused ? 'DURAKLATILDI' : 'DİNLENME'}</Text>
              <Text style={styles.timerClock}>{formatTime(timeLeft)}</Text>
            </View>
            <View style={styles.pauseWrapper}>
              {renderPauseButton()}
            </View>
          </View>
        )}
      </View>

      <View style={styles.bottomBar}>
        <Pressable 
          onPress={handleAction} 
          style={({ pressed }) => [
            styles.actionButton, 
            (mode === 'rest' || isPaused) && styles.actionButtonRest, 
            pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }
          ]}
        >
          <Text style={[styles.buttonText, (mode === 'rest' || isPaused) && { color: colors.text }]}>
            {mode === 'prepare' ? 'Hazırlığı Atla (Başla)' : mode === 'rest' ? 'Dinlenmeyi Atla' : (currentSet < totalSets ? 'Seti Bitir & Dinlen' : 'Egzersizi Bitir')}
          </Text>
          <MaterialCommunityIcons name={mode === 'prepare' || mode === 'rest' ? "skip-next" : "arrow-right"} size={24} color={mode === 'rest' || isPaused ? colors.text : '#FFF'} />
        </Pressable>
        {!isLastExercise && (
          <Pressable onPress={handleNextExercise} style={({ pressed }) => [styles.skipExerciseBtn, pressed && { opacity: 0.6 }]}>
            <Text style={styles.skipExerciseText}>Bu Egzersizi Komple Atla</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  progressText: { color: colors.muted, fontSize: 16, fontWeight: '600', width: 60 },
  globalTimer: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceRaised, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  globalTimerText: { color: colors.text, fontWeight: 'bold', fontSize: 16 },
  
  content: { flex: 1, padding: spacing.md, justifyContent: 'center' },
  fadeGroup: { alignItems: 'center', gap: spacing.sm },
  dimmed: { opacity: 0.25 },
  pauseWrapper: { marginVertical: spacing.lg, zIndex: 10 },

  exerciseView: { alignItems: 'center' },
  exerciseName: { ...typography.display, fontSize: 32, textAlign: 'center', color: colors.text, marginBottom: spacing.xs },
  
  activeTimerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  activeTimerClock: { ...typography.display, fontSize: 64, color: colors.text, fontVariant: ['tabular-nums'] },

  pauseBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceRaised, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.redDark },
  pauseBtnActive: { backgroundColor: colors.red, borderColor: colors.red },
  pauseBtnText: { color: colors.red, fontSize: 15, fontWeight: 'bold', letterSpacing: 1 },

  setTracker: { backgroundColor: colors.surfaceRaised, paddingHorizontal: 16, paddingVertical: 6, borderRadius: radius.pill, marginBottom: spacing.xl, borderWidth: 1, borderColor: colors.redDark },
  setTrackerText: { color: colors.red, fontWeight: '900', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.xl },
  statsPill: { backgroundColor: colors.red, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.pill },
  statsText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  restPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.pill },
  restText: { color: colors.muted, fontSize: 16, fontWeight: '600' },
  description: { ...typography.body, fontSize: 18, textAlign: 'center', paddingHorizontal: spacing.sm, color: colors.muted },
  
  timerContainer: { alignItems: 'center', justifyContent: 'center' },
  timerTitle: { ...typography.title, color: colors.muted, letterSpacing: 2 },
  timerClock: { ...typography.display, fontSize: 80, color: colors.text, fontVariant: ['tabular-nums'] },
  
  bottomBar: { padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.md },
  actionButton: { flexDirection: 'row', backgroundColor: colors.red, paddingVertical: 18, borderRadius: 50, alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionButtonRest: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, borderRadius: 50 },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  skipExerciseBtn: { alignItems: 'center', paddingVertical: 8 },
  skipExerciseText: { color: colors.muted, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },

  // YENİ: Bitiş Ekranı ve Rekor Defteri Stilleri
  finishedScroll: { padding: spacing.xl, paddingBottom: spacing.xl * 3 },
  finishedHeader: { alignItems: 'center', marginBottom: spacing.xl },
  trophyWrap: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg, borderWidth: 2, borderColor: colors.redDark, ...shadows.card },
  finishedTitle: { ...typography.display, fontSize: 28, textAlign: 'center', marginBottom: spacing.lg, color: colors.text },
  statsBox: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, width: '100%', ...shadows.card },
  statItem: { flex: 1, alignItems: 'center', gap: 6 },
  statDivider: { width: 1, backgroundColor: colors.border },
  statLabel: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  statValue: { color: colors.text, fontSize: 24, fontWeight: 'bold' },

  recordsSection: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, ...shadows.card },
  recordsTitle: { ...typography.title, fontSize: 18, color: colors.text, marginBottom: 4 },
  recordsSubtitle: { ...typography.body, fontSize: 13, color: colors.muted, marginBottom: spacing.lg },
  recordRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  recordExName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600', paddingRight: spacing.sm },
  recordInputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceRaised, paddingHorizontal: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },
  recordInput: { color: colors.red, fontSize: 18, fontWeight: 'bold', width: 45, textAlign: 'center', paddingVertical: 8 },
  recordUnit: { color: colors.muted, fontSize: 14, fontWeight: 'bold' }
});
