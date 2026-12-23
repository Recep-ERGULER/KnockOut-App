// screens/ActiveWorkoutScreen.js
// Canlı antrenman ekranı: hazırlık, raunt/set sayacı, dinlenme, set ve ağırlık kaydı, bitiş ekranı.
// İlerleme taslak olarak düzenli kaydedilir; uygulama kapansa da antrenman kaldığı yerden devam eder.
// Bitişte antrenman saveWorkout ile kaydedilir ve puan gösterilir.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAccount } from '../components/AccountProvider';
import CautionBadge from '../components/CautionBadge';
import { revealIn } from '../components/motion';
import Tap from '../components/TapPressable';
import { getCategoryById, getExerciseUsesWeight } from '../data/workouts';
import { getAccount, makeId, saveDraft, saveWorkout } from '../services/localStore';
import { usePlan } from '../services/plan';
import { DEFAULT_WEEKLY_GOAL, FULL_POINTS_SECONDS, plannedSetCount, timeFactor, workoutPoints } from '../services/progress';
import { tick } from '../services/workoutCues';
import { distanceMeters, elapsed, perSide, remaining, roundSeconds, runnableProgram, seconds, targetReps } from '../services/workoutLogic';
import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { exerciseCautions } from '../utils/planLogic';
import { isValidWeight, WEIGHT_HINT } from '../utils/weightValidation';

/** @typedef {import('../services/models').Draft} Draft */
/** @typedef {import('../services/models').Program} Program */
/** @typedef {import('../services/models').SetRecord} SetRecord */

/** @param {number} value */
const formatTime = (value) => {
  const m = Math.floor(value / 60);
  const s = value % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
};
/** Süreli (raunt) hareket mi? @param {import('../services/models').Exercise} exercise */
const isTimed = (exercise) => roundSeconds(exercise) > 0;

/**
 * Rota parametrelerinden başlatılacak programı seçer. Yalnızca kimlik kabul edilir;
 * özel programlar hesaptaki kayıttan, hazır programlar veri dosyasından okunur.
 * @param {{ resume?: string, categoryId?: string } | undefined} params
 * @param {Draft | null | undefined} draft
 * @param {Program[]} [programs]
 */
export function selectWorkoutSession(params, draft, programs = []) {
  const resumeDraft = params?.resume === 'true';
  const initialDraft = resumeDraft ? draft ?? null : null;
  const id = params?.categoryId;
  const candidate = resumeDraft ? draft?.program
    : programs.find(p => p.id === id && !p.deleted) || (id ? getCategoryById(id) : undefined);
  return { initialDraft, category: runnableProgram(candidate) ? candidate : undefined };
}

// Ekranın giriş noktası: hesabı okur, başlatılacak programı ve yarım kalan taslağı bulur.
export default function ActiveWorkoutScreen(props) {
  const { user } = useAccount();
  const { colors } = useTheme();
  const [loaded, setLoaded] = useState(null);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    let active = true;
    if (!user) return;
    getAccount(user.uid).then(account => {
      if (active) setLoaded({ draft: account.draft, programs: account.programs });
    }).catch(() => { if (active) setLoadError('Antrenman okunamadı. Geri dönüp tekrar dene.'); });
    return () => { active = false; };
  }, [user]);
  const message = (text) => <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md, padding: spacing.lg, backgroundColor: colors.background }}>
    <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontSize: 16, textAlign: 'center' }}>{text}</Text>
    <Tap accessibilityRole="button" onPress={props.navigation.goBack} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
      <Text style={{ color: colors.red, fontWeight: 'bold' }}>Geri Dön</Text>
    </Tap>
  </SafeAreaView>;
  if (loadError) return message(loadError);
  if (!loaded || !user) return <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
    <ActivityIndicator color={colors.red} accessibilityLabel="Antrenman yükleniyor" />
  </SafeAreaView>;
  const { category, initialDraft } = selectWorkoutSession(props.route.params, loaded.draft, loaded.programs);
  if (!category) return message('Antrenman verisi bulunamadı.');
  return <ActiveSession key={initialDraft?.id || category.id} {...props} uid={user.uid} category={category} initialDraft={initialDraft} />;
}

// Duraklatılınca içeriği soluklaştıran animasyonlu kapsayıcı.
function Dimmable({ dimmed, style, children }) {
  const opacity = useSharedValue(dimmed ? 0.25 : 1);
  useEffect(() => {
    opacity.set(withTiming(dimmed ? 0.25 : 1, { duration: 160, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }));
  }, [dimmed, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** Hareket ve set değişince gösterilecek varsayılan tekrar/ağırlık. */
function defaultInputs(exercise, sets) {
  const last = [...sets].reverse().find(set => set.name === exercise.name && set.type === 'strength');
  const target = targetReps(exercise.reps);
  return { reps: last?.reps ? String(last.reps) : target ? String(target) : '', kg: last?.weight ? String(last.weight) : '' };
}

// Antrenmanın kendisi: bütün sayaçlar, setler ve bitiş ekranı burada yönetilir.
export function ActiveSession({ navigation, category, initialDraft, uid }) {
  // Antrenman boyunca ekran kararmasın: kararırsa uygulama arka plana düşer ve antrenman duraklar.
  useKeepAwake();
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const { retrySync } = useAccount();
  // Plandaki ağrı/sakatlık bölgeleri: zorlayan harekette uyarı gösterilir, antrenman engellenmez.
  const { plan } = usePlan(uid);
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
  /** @type {[SetRecord[], (value: SetRecord[] | ((prev: SetRecord[]) => SetRecord[])) => void]} */
  const [sets, setSets] = useState(() => Array.isArray(initialDraft?.sets) ? initialDraft.sets : []);
  const [setInputs, setSetInputs] = useState(() => defaultInputs(category.exercises[initialDraft?.index || 0], initialDraft?.sets || []));
  const [setError, setSetError] = useState('');
  const [weightError, setWeightError] = useState('');
  const [saving, setSaving] = useState(false);
  const [exitVisible, setExitVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [exitError, setExitError] = useState('');
  const [emptyVisible, setEmptyVisible] = useState(false);
  const savingLock = useRef(false);
  const saved = useRef(false);
  const snapshot = useRef(null);
  const requestExit = useCallback(() => {
    if (savingLock.current || saved.current) return;
    setIsPaused(true);
    setExitError('');
    setExitVisible(true);
  }, []);
  // Android geri tuşu: doğrudan çıkmak yerine çıkış onayı sorulur.
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestExit();
      return true;
    });
    return () => subscription.remove();
  }, [requestExit]));
  // Çıkış onayı: taslak kaydedilir, sonra önceki ekrana dönülür.
  const confirmExit = async () => {
    if (savingLock.current) return;
    savingLock.current = true;
    setExiting(true);
    // finally kullanılmadı: React Compiler finally içeren bileşenleri optimize edemiyor.
    let ok = false;
    try {
      await saveDraft(uid, snapshot.current);
      ok = true;
    } catch {
      setExitError('İlerleme kaydedilemedi. Çıkmak için tekrar dene.');
    }
    savingLock.current = false;
    setExiting(false);
    if (ok) { saved.current = true; navigation.goBack(); }
  };
  const exitDialog = (
    <Modal visible={exitVisible} transparent animationType="fade" onRequestClose={() => { if (!exiting) setExitVisible(false); }}>
      <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: spacing.lg }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 21, fontWeight: '700' }}>Antrenmandan çıkmak istiyor musun?</Text>
          <Text style={{ color: colors.muted, lineHeight: 22 }}>İlerlemen saklanacak. Ana sayfadaki devam et seçeneğiyle bu antrenmana dönebilirsin. Başka bir antrenman seçersen yeni antrenman başlayacak.</Text>
          {!!exitError && <Text accessibilityLiveRegion="polite" style={{ color: colors.red }}>{exitError}</Text>}
          <Tap accessibilityRole="button" disabled={exiting} onPress={() => { setExitVisible(false); setIsPaused(false); }} style={styles.actionButton}>
            <Text style={styles.buttonText}>Antrenmana Devam Et</Text>
          </Tap>
          <Tap accessibilityRole="button" disabled={exiting} onPress={confirmExit} style={styles.exitButton}>
            {exiting ? <ActivityIndicator color={colors.text} /> : <MaterialCommunityIcons name="exit-to-app" size={20} color={colors.text} />}
            <Text style={styles.exitButtonText}>{exiting ? 'Kaydediliyor…' : 'Evet, Çık'}</Text>
          </Tap>
        </View>
      </View>
    </Modal>
  );
  // Ekrandaki durumun anlık kopyası (taslak kaydı için) her değişiklikte güncellenir.
  useEffect(() => {
    const now = Date.now();
    snapshot.current = {
    id: sessionId, program: category, index: currentIndex, set: currentSet,
    phase: isFinished ? 'finished' : mode, phaseSeconds: mode === 'exercise' ? 0 : timeLeft,
    phaseStartedAt: mode === 'exercise' ? now - exerciseTime * 1000 : now,
    elapsed: globalTime, startedAt: now, pausedAt: now,
    sets, weights,
    };
  }, [sessionId, category, currentIndex, currentSet, isFinished, mode, timeLeft, exerciseTime, globalTime, sets, weights]);
  // Önemli adımlardan sonra kısa bir gecikmeyle kaydet: bütün hesabın yazılması butonun
  // basma animasyonuyla aynı anda olmasın. Yalnızca duraklat/devam et için kayıt gerekmez.
  useEffect(() => {
    if (!uid || saved.current || savingLock.current) return;
    const timer = setTimeout(() => {
      if (!saved.current && !savingLock.current) void saveDraft(uid, snapshot.current).catch(() => setWeightError('İlerleme kaydedilemedi. Tekrar dene.'));
    }, 400);
    return () => clearTimeout(timer);
  }, [uid, currentIndex, currentSet, mode, isFinished, weights, sets]);
  // Her 10 saniyede ve uygulama arka plana geçince taslak kaydedilir.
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
  const totalSets = Number(currentExercise.sets) || 1;
  const timed = isTimed(currentExercise);
  // Mesafeli hareket ("30 m"): tekrar sorulmaz; set bitince tamamlanmış sayılır.
  const distance = timed ? 0 : distanceMeters(currentExercise.reps);
  const usesWeight = !timed && getExerciseUsesWeight(currentExercise);
  const cautions = exerciseCautions(currentExercise, category.id, plan?.limits);
  // Rekor formu yalnızca ağırlıklı hareketleri gösterir; set ağırlıkları varsayılan olur.
  const weightedExercises = exercises.filter(ex => !isTimed(ex) && getExerciseUsesWeight(ex))
    .filter((ex, index, list) => list.findIndex(item => item.name === ex.name) === index);
  // Bitiş ekranı: en az bir seti kaydedilen hareket sayısı.
  const doneExercises = exercises.filter(ex => sets.some(set => set.exerciseId === (ex.exerciseKey || ex.id) && set.name === ex.name)).length;
  /** @type {Object<string, number>} */
  const setMax = {};
  for (const set of sets) if (set.weight > 0) setMax[set.name] = Math.max(setMax[set.name] || 0, set.weight);

  // Toplam antrenman süresi: duraklatılmadıkça her saniye artar.
  useEffect(() => {
    let timer = null;
    if (!isFinished && !isPaused) {
      timer = setInterval(() => setGlobalTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isFinished, isPaused]);

  /** Yeni harekete veya sete geçerken giriş alanlarını hazırlar. */
  const prepareInputs = (index, recorded) => {
    setSetError('');
    setSetInputs(defaultInputs(exercises[index], recorded));
  };
  const nextExercise = exercises[currentIndex + 1];

  // Hazırlık ve dinlenme geri sayımı; süre bitince sıradaki aşamaya geçilir.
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
        setSetError(''); setSetInputs(defaultInputs(nextExercise, sets));
      }
    }, timeLeft > 0 ? 1000 : 0);
    return () => clearTimeout(timer);
  }, [mode, timeLeft, isFinished, isPaused, currentSet, totalSets, isLastExercise, nextExercise, sets]);

  // Hareket sırasında geçen süre sayacı.
  useEffect(() => {
    let interval = null;
    if (mode === 'exercise' && !isFinished && !isPaused) {
      interval = setInterval(() => setExerciseTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [mode, isFinished, isPaused]);


  /**
   * Biten seti kaydeder. Süreli harekette geçen süre, kuvvet hareketinde girilen tekrar
   * ve ağırlık tutulur. Tekrar alanı boşsa set kaydedilmez. Geçersiz girişte null döner.
   * @returns {SetRecord[] | null}
   */
  const recordCurrentSet = () => {
    const base = { exerciseId: currentExercise.exerciseKey || currentExercise.id, name: currentExercise.name, set: currentSet };
    if (timed) {
      return [...sets, { ...base, reps: 0, weight: 0, seconds: roundLength > 0 ? Math.min(exerciseTime, roundLength) : exerciseTime, type: 'round' }];
    }
    const repsText = distance ? '1' : setInputs.reps.trim();
    const kgText = setInputs.kg.trim();
    if (repsText === '') return sets;
    const reps = Number(repsText);
    if (!/^\d{1,3}$/.test(repsText) || reps < 1 || reps > 200) { setSetError('Tekrarı 1–200 arasında gir veya alanı boş bırak.'); return null; }
    if (usesWeight && !isValidWeight(kgText)) { setSetError('Ağırlık: ' + WEIGHT_HINT); return null; }
    return [...sets, { ...base, reps, weight: usesWeight && kgText ? Number(kgText) : 0, seconds: exerciseTime, type: 'strength', ...(distance ? { meters: distance } : {}) }];
  };

  // Set sonrası dinlenmeyi başlatır.
  const startRest = () => {
    setTimeLeft(seconds(currentExercise.rest));
    setMode('rest');
    setIsPaused(false);
  };

  // Aynı hareketin bir sonraki setine geçer.
  const handleNextSet = () => {
    if (currentSet < totalSets) {
      setCurrentSet(prev => prev + 1);
      setMode('exercise');
      setExerciseTime(0);
      setIsPaused(false);
    } else handleNextExercise();
  };

  // Bir sonraki harekete geçer; hareket kalmadıysa antrenmanı bitirir.
  const handleNextExercise = (recorded = sets) => {
    if (isLastExercise) setIsFinished(true);
    else {
      setCurrentIndex(prev => prev + 1);
      setCurrentSet(1);
      setMode('prepare');
      setTimeLeft(5);
      setIsPaused(false);
      prepareInputs(currentIndex + 1, recorded);
    }
  };

  // Ana butona basılınca: hazırlığı atlar, seti bitirir veya dinlenmeyi geçer.
  const handleAction = () => {
    if (isPaused) setIsPaused(false);
    if (mode === 'prepare') {
      setMode('exercise');
      setExerciseTime(0);
    } else if (mode === 'exercise') {
      const recorded = recordCurrentSet();
      if (!recorded) return;
      setSets(recorded);
      setSetError('');
      if (currentSet < totalSets) startRest();
      else handleNextExercise(recorded);
    } else handleNextSet();
  };

  // Süreli raunt geri sayar; süre dolunca raunt kendiliğinden biter (elle basmaya gerek yok).
  const roundLength = timed ? roundSeconds(currentExercise) : 0;
  const roundLeft = Math.max(0, roundLength - exerciseTime);
  const autoEnded = useRef('');
  // Süreli rauntta süre dolunca set kendiliğinden biter.
  useEffect(() => {
    if (mode !== 'exercise' || !timed || isPaused || isFinished || roundLength <= 0) return;
    const key = `${currentIndex}-${currentSet}`;
    if (exerciseTime >= roundLength && autoEnded.current !== key) {
      autoEnded.current = key;
      handleAction();
    }
  });
  // Rauntun son 3 saniyesinde titreşimle uyarır.
  useEffect(() => {
    if (mode === 'exercise' && timed && !isPaused && !isFinished && roundLeft > 0 && roundLeft <= 3) tick();
  }, [roundLeft, mode, timed, isPaused, isFinished]);
  // "20 sn / taraf": sürenin yarısında ekranda "TARAF DEĞİŞTİR" yazar.
  const sides = timed && perSide(currentExercise.reps);
  const halfway = sides ? Math.floor(roundLength / 2) : 0;
  // Hazırlık ve dinlenmenin son 3 saniyesinde kısa tık.
  useEffect(() => {
    if (isFinished || isPaused || mode === 'exercise') return;
    if (timeLeft > 0 && timeLeft <= 3) tick();
  }, [timeLeft, mode, isFinished, isPaused]);

  /** @param {'reps' | 'kg'} field @param {string} text */
  const changeSetInput = (field, text) => {
    setSetError('');
    setSetInputs(prev => ({ ...prev, [field]: text.replace(/[^0-9]/g, '') }));
  };

 // Ağırlık girişini hareketin ismiyle hafızaya alır
  const handleWeightChange = (exerciseName, text) => {
    if (!isValidWeight(text)) {
      setWeightError(WEIGHT_HINT);
      return;
    }
    setWeightError('');
    setWeights(prev => ({ ...prev, [exerciseName]: text }));
  };

  // Bitiş ekranındaki puan, ana sayfadaki XP hesabıyla aynı kuraldan gelir.
  const plannedSets = plannedSetCount(category);
  const earnedPoints = workoutPoints({ sets, plannedSets, duration: globalTime });
  // 10 dakikadan kısa antrenmanda puan süreyle azalır; bitiş ekranında kısaca söylenir.
  const shortWorkout = sets.length > 0 && timeFactor({ duration: globalTime }) < 1;
  const shortNote = shortWorkout ? `Antrenman ${Math.round(FULL_POINTS_SECONDS / 60)} dakikadan kısa sürdüğü için puan süreye göre azaldı.` : '';
  // Haftalık hedef antrenmana kaydedilir: plan sonradan değişse de geçmiş haftaların bonusu değişmez.
  const weeklyGoal = plan?.weekDays?.length || DEFAULT_WEEKLY_GOAL;

  // Hiç set yapılmadıysa önce sorulur: kayıt puan getirmez.
  const saveAndExit = async (confirmedEmpty = false) => {
    if (savingLock.current) return;
    if (!Object.values(weights).every(value => isValidWeight(value))) {
      setWeightError('Kaydetmeden önce ağırlıkları düzelt. ' + WEIGHT_HINT);
      return;
    }
    if (!uid) { setWeightError('Oturum bulunamadı. Tekrar giriş yap.'); return; }
    if (sets.length === 0 && confirmedEmpty !== true) { setEmptyVisible(true); return; }
    setEmptyVisible(false);
    /** @type {Object<string, string | number>} */
    const finalWeights = { ...setMax };
    for (const [name, value] of Object.entries(weights)) {
      if (value === '') delete finalWeights[name]; else finalWeights[name] = value;
    }
    savingLock.current = true;
    setSaving(true);
    let ok = false;
    try {
      await saveWorkout(uid, {
        id: sessionId, date: new Date().toISOString(), categoryId: category.id,
        categoryTitle: category.title, duration: globalTime, weights: finalWeights, sets, plannedSets, weeklyGoal,
      });
      ok = true;
    } catch {
      setWeightError('Antrenman kaydedilemedi. Tekrar dene.');
    }
    savingLock.current = false;
    setSaving(false);
    if (ok) {
      saved.current = true;
      void retrySync();
      navigation.reset({ routes: [{ name: 'Home' }] });
    }
  };

  // Boş antrenmanı kaydetmeden çıkar: taslak silinir, geçmişe bir şey eklenmez.
  const discardAndExit = async () => {
    if (savingLock.current) return;
    savingLock.current = true;
    setSaving(true);
    let ok = false;
    try {
      await saveDraft(uid, null);
      ok = true;
    } catch {
      setWeightError('Antrenman kapatılamadı. Tekrar dene.');
    }
    savingLock.current = false;
    setSaving(false);
    setEmptyVisible(false);
    if (ok) { saved.current = true; navigation.reset({ routes: [{ name: 'Home' }] }); }
  };

  const emptyDialog = (
    <Modal visible={emptyVisible} transparent animationType="fade" onRequestClose={() => { if (!saving) setEmptyVisible(false); }}>
      <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: spacing.lg }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 21, fontWeight: '700' }}>Hiç set kaydedilmedi</Text>
          <Text style={{ color: colors.muted, lineHeight: 22 }}>Bu antrenmanda tamamlanan set yok. Yine de kaydedersen geçmişine eklenir ama puan kazandırmaz.</Text>
          <Tap accessibilityRole="button" disabled={saving} onPress={() => saveAndExit(true)} style={styles.actionButton}>
            <Text style={styles.buttonText}>Yine de Kaydet</Text>
          </Tap>
          <Tap accessibilityRole="button" disabled={saving} onPress={discardAndExit} style={styles.exitButton}>
            <MaterialCommunityIcons name="close-circle-outline" size={20} color={colors.text} />
            <Text style={styles.exitButtonText}>Kaydetmeden Çık</Text>
          </Tap>
        </View>
      </View>
    </Modal>
  );

  const renderPauseButton = () => (
    <Tap 
      accessibilityRole="button"
      accessibilityState={{ selected: isPaused }}
      hitSlop={8}
      onPress={() => setIsPaused(value => !value)} 
      style={({ pressed }) => [
        styles.pauseBtn, 
        isPaused && styles.pauseBtnActive,
        pressed && { opacity: 0.85 }
      ]}
    >
      <MaterialCommunityIcons name={isPaused ? "play" : "pause"} size={22} color={isPaused ? '#FFF' : colors.red} />
      <Text style={[styles.pauseBtnText, isPaused && { color: '#FFF' }]}>
        {isPaused ? 'DEVAM ET' : 'DURDUR'}
      </Text>
    </Tap>
  );

  // Ağırlıksız (boks, kondisyon, vücut ağırlığı) antrenmanlar için ayrı bitiş ekranı:
  // kg sorulmaz; raunt, set ve süre özeti gösterilir.
  if (isFinished && weightedExercises.length === 0) {
    const summary = exercises
      .filter((ex, index, list) => list.findIndex(item => item.name === ex.name) === index)
      .map(ex => {
        const done = sets.filter(set => set.name === ex.name);
        return { ex, round: isTimed(ex), count: done.length,
          secs: done.reduce((sum, set) => sum + (set.seconds || 0), 0),
          reps: done.reduce((sum, set) => sum + (set.reps || 0), 0) };
      });
    const roundSets = sets.filter(set => set.type === 'round');
    const activeSeconds = roundSets.reduce((sum, set) => sum + (set.seconds || 0), 0);
    const totalReps = sets.reduce((sum, set) => sum + (set.reps || 0), 0);
    const tiles = [
      { icon: 'timer-outline', label: 'Toplam süre', value: formatTime(globalTime) },
      roundSets.length > 0
        ? { icon: 'boxing-glove', label: 'Raunt', value: String(roundSets.length) }
        : { icon: 'repeat', label: 'Set', value: String(sets.length) },
      roundSets.length > 0
        ? { icon: 'fire', label: 'Aktif çalışma', value: formatTime(activeSeconds) }
        : { icon: 'arm-flex-outline', label: 'Toplam tekrar', value: String(totalReps) },
      { icon: 'star-four-points-outline', label: 'Kazanılan puan', value: `+${earnedPoints}` },
    ];
    return (
      <SafeAreaView style={styles.container}>
        {exitDialog}
        {emptyDialog}
        <ScrollView contentContainerStyle={styles.doneScroll} showsVerticalScrollIndicator={false}>
          <Animated.View style={styles.doneHero} entering={revealIn}>
            <View style={styles.doneBadgeOuter}>
              <View style={styles.doneBadgeInner}>
                <MaterialCommunityIcons name="check-bold" size={44} color="#FFF" />
              </View>
            </View>
            <Text style={styles.doneEyebrow}>ANTRENMAN TAMAMLANDI</Text>
            <Text accessibilityRole="header" style={styles.doneTitle}>Ringden alnının akıyla çıktın!</Text>
            <Text style={styles.doneProgram} numberOfLines={2}>{category.title}</Text>
          </Animated.View>

          <View style={styles.doneGrid}>
            {tiles.map(tile => (
              <View key={tile.label} style={styles.doneTile} accessible accessibilityLabel={`${tile.label}: ${tile.value}`}>
                <MaterialCommunityIcons name={tile.icon} size={22} color={colors.red} />
                <Text style={styles.doneTileValue}>{tile.value}</Text>
                <Text style={styles.doneTileLabel}>{tile.label}</Text>
              </View>
            ))}
          </View>
          {!!shortNote && <Text style={styles.pointsNote}>{shortNote}</Text>}

          <View style={styles.doneSection}>
            <Text style={styles.doneSectionTitle}>Hareket Özeti</Text>
            {summary.map(({ ex, round, count, secs, reps }, index) => (
              <View key={ex.id || ex.name} style={[styles.doneRow, index === summary.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={[styles.doneRowIcon, count === 0 && { opacity: 0.4 }]}>
                  <MaterialCommunityIcons name={round ? 'timer-sand' : 'arm-flex-outline'} size={18} color={colors.red} />
                </View>
                <Text style={[styles.doneRowName, count === 0 && { color: colors.muted }]} numberOfLines={2}>{ex.name}</Text>
                <Text style={styles.doneRowValue}>
                  {count === 0 ? 'Atlandı' : round ? `${count} raunt · ${formatTime(secs)}` : `${count} set${reps ? ` · ${reps} tekrar` : ''}`}
                </Text>
              </View>
            ))}
          </View>
          {!!weightError && <Text accessibilityLiveRegion="polite" style={{ color: colors.red, textAlign: 'center' }}>{weightError}</Text>}
        </ScrollView>

        <View style={styles.bottomBar}>
          <Tap accessibilityRole="button" accessibilityState={{ disabled: saving, busy: saving }} disabled={saving} onPress={() => saveAndExit()} style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}>
            <Text style={styles.buttonText}>{saving ? 'Kaydediliyor…' : 'Kaydet ve Çık'}</Text>
            <MaterialCommunityIcons name="content-save-check" size={24} color="#FFF" />
          </Tap>
        </View>
      </SafeAreaView>
    );
  }

  if (isFinished) {
    return (
      <SafeAreaView style={styles.container}>
        {exitDialog}
        {emptyDialog}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.finishedScroll} showsVerticalScrollIndicator={false}>
            <Animated.View style={styles.finishedHeader} entering={revealIn}>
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
                  <Text style={styles.statLabel}>Yapılan hareket</Text>
                  <Text style={styles.statValue}>{doneExercises} / {exercises.length}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <MaterialCommunityIcons name="star-four-points-outline" size={24} color={colors.muted} />
                  <Text style={styles.statLabel}>Puan</Text>
                  <Text style={styles.statValue}>+{earnedPoints}</Text>
                </View>
              </View>
              {!!shortNote && <Text style={styles.pointsNote}>{shortNote}</Text>}
            </Animated.View>

            {/* GÜNÜN REKORLARI: bu antrenmanda kaldırılan en ağır yük (tahmini 1RM değil) */}
            <View style={styles.recordsSection}>
              <Text style={styles.recordsTitle}>Günün Rekorları (Opsiyonel)</Text>
              <Text style={styles.recordsSubtitle}>Kaldırdığın maksimum ağırlıkları kaydet. En fazla 3 rakam, 0–600 kg. Bu değerler kişisel rekorlarına işlenir; liderlik tablosu yalnızca kaydettiğin setlerden hesaplanır.</Text>
              
              {weightError ? <Text accessibilityLiveRegion="polite" style={{ color: colors.red, marginBottom: 12 }}>{weightError}</Text> : null}
              {weightedExercises.map((ex) => (
                <View key={ex.id} style={styles.recordRow}>
                  <Text style={styles.recordExName} numberOfLines={1}>{ex.name}</Text>
                  <View style={styles.recordInputWrap}>
                    <TextInput
                      style={styles.recordInput}
                      placeholder="0"
                      placeholderTextColor={colors.muted}
                      keyboardType="number-pad"
                      maxLength={3}
                      accessibilityLabel={`${ex.name} için en yüksek ağırlık, kilogram`}
                      value={weights[ex.name] !== undefined ? weights[ex.name] : setMax[ex.name] ? String(setMax[ex.name]) : ''}
                      onChangeText={(val) => handleWeightChange(ex.name, val)}
                    />
                    <Text style={styles.recordUnit}>kg</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={styles.bottomBar}>
            <Tap accessibilityRole="button" accessibilityState={{ disabled: saving, busy: saving }} disabled={saving} onPress={() => saveAndExit()} style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}>
              <Text style={styles.buttonText}>{saving ? 'Kaydediliyor…' : 'Kaydet ve Çık'}</Text>
              <MaterialCommunityIcons name="content-save-check" size={24} color="#FFF" />
            </Tap>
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
        <Tap onPress={requestExit} accessibilityRole="button" accessibilityLabel="Antrenmandan çık" hitSlop={10}>
          <MaterialCommunityIcons name="close" size={28} color={colors.text} />
        </Tap>
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {mode === 'prepare' ? (
          <Animated.View key={`prepare-${currentIndex}`} style={styles.timerContainer} entering={revealIn}>
            <Dimmable dimmed={isPaused} style={styles.fadeGroup}>
              <MaterialCommunityIcons name="lightning-bolt" size={64} color={colors.red} />
              <Text style={styles.timerTitle}>{isPaused ? 'DURAKLATILDI' : 'HAZIR OL!'}</Text>
              <Text style={styles.timerClock}>{timeLeft}</Text>
              {cautions.length > 0 && <CautionBadge cautions={cautions} note={`Sıradaki hareket: ${currentExercise.name}`} />}
            </Dimmable>
            <View style={styles.pauseWrapper}>
              {renderPauseButton()}
            </View>
          </Animated.View>
        ) : mode === 'exercise' ? (
          <Animated.View key={`exercise-${currentIndex}-${currentSet}`} style={styles.exerciseView} entering={revealIn}>
            <Dimmable dimmed={isPaused} style={styles.fadeGroup}>
              <Text style={styles.exerciseName}>{currentExercise.name}</Text>
              <View style={styles.activeTimerRow}>
                <MaterialCommunityIcons name={timed ? 'bell-ring-outline' : 'timer-outline'} size={36} color={colors.red} />
                <Text style={[styles.activeTimerClock, timed && roundLeft <= 10 && { color: colors.red }]}
                  accessibilityLabel={timed ? `Raunt bitimine ${roundLeft} saniye` : undefined}>{formatTime(timed ? roundLeft : exerciseTime)}</Text>
              </View>
              {sides && <Text style={styles.sideLabel} accessibilityLiveRegion="polite">{roundLeft > halfway ? '1. TARAF' : '2. TARAF · TARAF DEĞİŞTİR'}</Text>}
            </Dimmable>
            
            <View style={styles.pauseWrapper}>
              {renderPauseButton()}
            </View>

            <Dimmable dimmed={isPaused} style={styles.fadeGroup}>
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
              <CautionBadge cautions={cautions} />
            </Dimmable>
            {!timed && <View style={styles.setInputs}>
              {!distance && <View style={styles.setInputGroup}>
                <Text style={styles.setInputLabel}>Gerçekleşen tekrar</Text>
                <TextInput style={styles.setInput} value={setInputs.reps} onChangeText={text => changeSetInput('reps', text)}
                  keyboardType="number-pad" maxLength={3} accessibilityLabel="Gerçekleşen tekrar" placeholder="—" placeholderTextColor={colors.muted} />
              </View>}
              {usesWeight && <View style={styles.setInputGroup}>
                <Text style={styles.setInputLabel}>Ağırlık (kg)</Text>
                <TextInput style={styles.setInput} value={setInputs.kg} onChangeText={text => changeSetInput('kg', text)}
                  keyboardType="number-pad" maxLength={3} accessibilityLabel="Set ağırlığı, kilogram" placeholder="0" placeholderTextColor={colors.muted} />
              </View>}
            </View>}
            {!!setError && <Text accessibilityLiveRegion="polite" style={styles.setError}>{setError}</Text>}
          </Animated.View>
        ) : (
          <Animated.View key={`rest-${currentIndex}-${currentSet}`} style={styles.timerContainer} entering={revealIn}>
            <Dimmable dimmed={isPaused} style={styles.fadeGroup}>
              <MaterialCommunityIcons name="timer-outline" size={64} color={colors.red} />
              <Text style={styles.timerTitle}>{isPaused ? 'DURAKLATILDI' : 'DİNLENME'}</Text>
              <Text style={styles.timerClock}>{formatTime(timeLeft)}</Text>
            </Dimmable>
            <View style={styles.pauseWrapper}>
              {renderPauseButton()}
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <Tap 
          accessibilityRole="button"
          onPress={handleAction} 
          style={({ pressed }) => [
            styles.actionButton, 
            (mode === 'rest' || isPaused) && styles.actionButtonRest, 
            pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }
          ]}
        >
          <Text style={[styles.buttonText, (mode === 'rest' || isPaused) && { color: colors.text }]}>
            {mode === 'prepare' ? 'Hazırlığı Atla (Başla)' : mode === 'rest' ? 'Dinlenmeyi Atla' : timed ? (currentSet < totalSets ? 'Raundu Erken Bitir' : 'Egzersizi Bitir') : (currentSet < totalSets ? 'Seti Bitir & Dinlen' : 'Egzersizi Bitir')}
          </Text>
          <MaterialCommunityIcons name={mode === 'prepare' || mode === 'rest' ? "skip-next" : "arrow-right"} size={24} color={mode === 'rest' || isPaused ? colors.text : '#FFF'} />
        </Tap>
        {!isLastExercise && (
          <Tap accessibilityRole="button" onPress={() => handleNextExercise()} style={({ pressed }) => [styles.skipExerciseBtn, pressed && { opacity: 0.6 }]}>
            <Text style={styles.skipExerciseText}>Bu Egzersizi Komple Atla</Text>
          </Tap>
        )}
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  progressText: { color: colors.muted, fontSize: 16, fontWeight: '600', width: 60 },
  globalTimer: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceRaised, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  globalTimerText: { color: colors.text, fontWeight: 'bold', fontSize: 16 },
  
  content: { flexGrow: 1, padding: spacing.md, justifyContent: 'center' },
  setInputs: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md, marginTop: spacing.sm },
  setInputGroup: { alignItems: 'center', gap: 6, minWidth: 120 },
  setInputLabel: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  setInput: { minWidth: 96, minHeight: 48, textAlign: 'center', fontSize: 22, fontWeight: 'bold', color: colors.text, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  sideLabel: { color: colors.red, fontSize: 13, fontWeight: '800', letterSpacing: 1.5, textAlign: 'center', marginTop: spacing.sm },
  setError: { color: colors.red, textAlign: 'center', marginTop: spacing.sm },
  fadeGroup: { alignItems: 'center', gap: spacing.sm },
  pauseWrapper: { marginVertical: spacing.lg, zIndex: 10 },

  exerciseView: { alignItems: 'center' },
  exerciseName: { ...typography.display, fontSize: 32, textAlign: 'center', color: colors.text, marginBottom: spacing.xs },
  
  activeTimerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  activeTimerClock: { ...typography.display, fontSize: 64, color: colors.text, fontVariant: ['tabular-nums'] },

  pauseBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minWidth: 150, minHeight: 44, gap: 6, backgroundColor: colors.surfaceRaised, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.redDark },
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
  exitButton: { minHeight: 60, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  exitButtonText: { color: colors.text, fontSize: 16, fontWeight: '800' },
  actionButtonRest: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, borderRadius: 50 },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  skipExerciseBtn: { alignItems: 'center', paddingVertical: 8 },
  skipExerciseText: { color: colors.muted, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },

  // Bitiş ekranı ve rekor defteri stilleri
  finishedScroll: { padding: spacing.xl, paddingBottom: spacing.xl * 3 },
  finishedHeader: { alignItems: 'center', marginBottom: spacing.xl },
  trophyWrap: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg, borderWidth: 2, borderColor: colors.redDark, ...shadows.card },
  finishedTitle: { ...typography.display, fontSize: 28, textAlign: 'center', marginBottom: spacing.lg, color: colors.text },
  statsBox: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, width: '100%', ...shadows.card },
  statItem: { flex: 1, alignItems: 'center', gap: 6 },
  statDivider: { width: 1, backgroundColor: colors.border },
  statLabel: { color: colors.muted, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  statValue: { color: colors.text, fontSize: 24, fontWeight: 'bold' },

  recordsSection: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, ...shadows.card },
  recordsTitle: { ...typography.title, fontSize: 18, color: colors.text, marginBottom: 4 },
  recordsSubtitle: { ...typography.body, fontSize: 13, color: colors.muted, marginBottom: spacing.lg },
  pointsNote: { ...typography.body, fontSize: 13, lineHeight: 18, color: colors.muted, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.md, paddingHorizontal: spacing.md },
  recordRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  recordExName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600', paddingRight: spacing.sm },
  recordInputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceRaised, paddingHorizontal: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },
  recordInput: { color: colors.red, fontSize: 18, fontWeight: 'bold', width: 45, textAlign: 'center', paddingVertical: 8 },
  doneScroll: { padding: spacing.lg, paddingBottom: spacing.xl * 2, gap: spacing.lg },
  doneHero: { alignItems: 'center', paddingTop: spacing.md },
  doneBadgeOuter: { width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: colors.redDark, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  doneBadgeInner: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', ...shadows.card },
  doneEyebrow: { color: colors.red, fontSize: 11, fontWeight: '800', letterSpacing: 1.8, marginBottom: 6 },
  doneTitle: { ...typography.display, fontSize: 26, textAlign: 'center', color: colors.text },
  doneProgram: { color: colors.muted, fontSize: 15, fontWeight: '600', textAlign: 'center', marginTop: 6 },
  doneGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  doneTile: { flexGrow: 1, flexBasis: '45%', minHeight: 96, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 4 },
  doneTileValue: { color: colors.text, fontSize: 24, fontWeight: '900', fontVariant: ['tabular-nums'] },
  doneTileLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  doneSection: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  doneSectionTitle: { ...typography.title, fontSize: 17, color: colors.text, marginBottom: spacing.sm },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  doneRowIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  doneRowName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  doneRowValue: { color: colors.text, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  recordUnit: { color: colors.muted, fontSize: 14, fontWeight: 'bold' }
});
