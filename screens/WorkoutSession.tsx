import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../theme/ThemeContext';
import { useAccount } from '../components/AccountProvider';
import { getCategoryById, getExerciseUsesWeight } from '../data/workouts';
import { getAccount, makeId, saveDraft, saveWorkout } from '../services/localStore';
import { advance, elapsed, pause, remaining, resume, roundSeconds, workoutFromDraft } from '../services/workoutLogic';
import type { Draft, Program, SetRecord } from '../services/models';

type Props = { route: { params: { categoryId?: string; workoutData?: Program; resume?: string } };
  navigation: { goBack: () => void; reset: (value: { routes: { name: string }[] }) => void } };
const clock = (value: number) => `${Math.floor(value / 60).toString().padStart(2, '0')}:${Math.floor(value % 60).toString().padStart(2, '0')}`;

export default function WorkoutSession({ route, navigation }: Props) {
  const { user, retrySync } = useAccount();
  const { colors } = useTheme();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [saving, setSaving] = useState(false);
  const current = useRef<Draft | null>(null);
  const savingLock = useRef(false);
  const uid = user?.uid;
  const [params] = useState(route.params);
  const persist = useCallback((next: Draft) => {
    if (current.current && current.current.index !== next.index) { setWeight(''); setReps(''); }
    current.current = next; setDraft(next); setNow(Date.now());
    if (uid) void saveDraft(uid, pause(next, Date.now())).catch(() => setError('İlerleme kaydedilemedi. Uygulamadan çıkmadan tekrar dene.'));
  }, [uid]);
  useEffect(() => {
    let active = true;
    if (!uid) return;
    getAccount(uid).then(async state => {
      let next = state.draft;
      if (next && next.phase !== 'finished') next = pause(next, Date.now());
      if (!next) {
        const program = params.workoutData || getCategoryById(params.categoryId);
        if (!program?.exercises?.length) throw new Error('Antrenman bulunamadı. Ana sayfadan bir program seç.');
        const start = Date.now();
        next = { id: makeId(), program, index: 0, set: 1, phase: 'prepare', phaseSeconds: 5,
          phaseStartedAt: start, startedAt: start, elapsed: 0, pausedAt: null, sets: [] };
      }
      if (active) persist(next);
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
    // Params are a route snapshot; the persisted session is the authority after mount.
  }, [uid, persist, params]);

  const recordRound = useCallback((session: Draft, time: number): SetRecord => {
    const ex = session.program.exercises[session.index];
    return { exerciseId: ex.exerciseKey || ex.id, name: ex.name, set: session.set,
      reps: 0, weight: 0, seconds: Math.min(session.phaseSeconds, Math.max(0, Math.floor((time - session.phaseStartedAt) / 1000))), type: 'round' };
  }, []);
  useEffect(() => {
    let checkpointAt = 0;
    const timer = setInterval(() => {
      const time = Date.now(); setNow(time);
      const session = current.current;
      if (!session || session.pausedAt !== null || session.phase === 'finished') return;
      if (uid && time - checkpointAt > 10000) {
        checkpointAt = time;
        void saveDraft(uid, pause(session, time)).catch(() => setError('İlerleme kaydedilemedi.'));
      }
      if (session.phaseSeconds > 0 && remaining(session, time) === 0) {
        persist(advance(session, time, session.phase === 'exercise' ? recordRound(session, time) : undefined));
      } else if (session.phase === 'rest' && session.phaseSeconds === 0) persist(advance(session, time));
    }, 250);
    return () => clearInterval(timer);
  }, [uid, persist, recordRound]);
  useFocusEffect(useCallback(() => {
    return () => {
      const session = current.current;
      if (session && session.phase !== 'finished' && !savingLock.current && uid) {
        const next = pause(session, Date.now()); current.current = next;
        void saveDraft(uid, next).catch(() => {});
      }
    };
  }, [uid]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      const session = current.current;
      if (state !== 'active' && session && session.phase !== 'finished') persist(pause(session, Date.now()));
    });
    return () => subscription.remove();
  }, [persist]);

  const finishSet = () => {
    const session = current.current;
    if (!session) return;
    const time = Date.now();
    if (session.pausedAt !== null) { persist(resume(session, time)); return; }
    const ex = session.program.exercises[session.index];
    let record: SetRecord | undefined;
    if (session.phase === 'exercise') {
      if (roundSeconds(ex)) record = recordRound(session, time);
      else {
        const kg = weight === '' ? 0 : Number(weight.replace(',', '.'));
        const repetitions = Number(reps);
        if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 200 || !Number.isFinite(kg) || kg < 0 || kg > 600) {
          setError('Gerçekleşen tekrarı 1–200, ağırlığı 0–600 kg arasında gir.'); return;
        }
        record = { exerciseId: ex.exerciseKey || ex.id, name: ex.name, set: session.set,
          reps: repetitions, weight: getExerciseUsesWeight(ex) ? kg : 0,
          seconds: Math.max(0, Math.floor((time-session.phaseStartedAt)/1000)), type: 'strength' };
      }
    }
    setError(''); setReps('');
    persist(advance(session, time, record));
  };
  const save = async () => {
    if (!uid || !current.current || savingLock.current) return;
    savingLock.current = true; setSaving(true);
    try {
      await saveWorkout(uid, workoutFromDraft(current.current, Date.now()));
      current.current = null;
      void retrySync();
      navigation.reset({ routes: [{ name: 'Home' }] });
    } catch { setError('Kayıt tamamlanamadı. Antrenmanın burada; tekrar dene.'); }
    finally { savingLock.current = false; setSaving(false); }
  };
  const exit = () => Alert.alert('Antrenmana ara ver', 'İlerlemen cihazda saklanır. Ana sayfadan devam edebilirsin.', [
    { text: 'Devam et', style: 'cancel' }, { text: 'Sakla ve çık', onPress: async () => {
      if (!uid || !current.current) return;
      try { const next = pause(current.current, Date.now()); await saveDraft(uid, next); current.current = next; navigation.goBack(); }
      catch { setError('İlerleme kaydedilemedi; çıkış yapılmadı.'); }
    } }, { text: 'Antrenmanı bırak', style: 'destructive', onPress: async () => {
      if (!uid) return;
      if (current.current) persist(pause(current.current, Date.now()));
      try { await saveDraft(uid, null); current.current = null; navigation.goBack(); }
      catch { setError('Antrenman kaldırılamadı.'); }
    } },
  ]);
  if (!draft) return <SafeAreaView style={[styles.screen,{backgroundColor:colors.background}]}>
    {error ? <><Text style={{color:colors.text}}>{error}</Text><Pressable onPress={navigation.goBack}><Text style={{color:colors.red}}>Geri dön</Text></Pressable></> : <ActivityIndicator color={colors.red} />}
  </SafeAreaView>;
  const ex = draft.program.exercises[draft.index];
  const paused = draft.pausedAt !== null;
  const timed = roundSeconds(ex) > 0;
  return <SafeAreaView style={[styles.screen,{backgroundColor:colors.background}]}>
    <View style={styles.header}>
      <Text style={{color:colors.muted}}>{draft.index + 1}/{draft.program.exercises.length}</Text>
      <Text style={{color:colors.text,fontWeight:'800'}}>{clock(elapsed(draft,now))}</Text>
      <Pressable onPress={exit} accessibilityLabel="Antrenmana ara ver"><MaterialCommunityIcons name="close" size={26} color={colors.text} /></Pressable>
    </View>
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title,{color:colors.text}]}>{draft.phase === 'finished' ? 'Antrenman tamamlandı!' : ex.name}</Text>
      <Text style={{color:colors.muted,textAlign:'center'}}>{draft.program.title}</Text>
      {draft.phase === 'finished' ? <>
        <MaterialCommunityIcons name="trophy-award" size={72} color={colors.red} />
        <Text style={{color:colors.text}}>{draft.sets.length} set/raunt · {clock(draft.elapsed)}</Text>
        <Text style={{color:colors.muted,textAlign:'center'}}>Sonuçlar önce bu cihaza kaydedilir. İnternet geldiğinde buluta aktarılır.</Text>
      </> : <>
        <Text style={{color:colors.red,fontWeight:'800'}}>{paused ? 'DURAKLATILDI' : draft.phase === 'prepare' ? 'HAZIR OL' : draft.phase === 'rest' ? 'DİNLENME' : timed ? 'RAUNT' : 'SET'} {draft.set}/{ex.sets}</Text>
        <Text style={[styles.clock,{color:colors.text}]}>{draft.phase !== 'exercise' || timed ? clock(remaining(draft,now)) : clock(Math.max(0,((draft.pausedAt ?? now)-draft.phaseStartedAt)/1000))}</Text>
        <Text style={{color:colors.muted,textAlign:'center'}}>{ex.description}</Text>
        {draft.phase === 'exercise' && !timed && <View style={{width:'100%',gap:12}}>
          <Text style={{color:colors.text}}>Hedef: {ex.reps} tekrar · Gerçekleşen tekrar</Text>
          <TextInput accessibilityLabel="Gerçekleşen tekrar" value={reps} onChangeText={setReps} keyboardType="number-pad" maxLength={3} style={[styles.input,{color:colors.text,borderColor:colors.border}]} />
          {getExerciseUsesWeight(ex) && <><Text style={{color:colors.text}}>Kullandığın ağırlık (kg)</Text><TextInput accessibilityLabel="Set ağırlığı" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" maxLength={6} style={[styles.input,{color:colors.text,borderColor:colors.border}]} /></>}
        </View>}
        <Pressable onPress={() => persist(paused ? resume(draft,Date.now()) : pause(draft,Date.now()))} style={[styles.secondary,{borderColor:colors.border}]}>
          <Text style={{color:colors.text}}>{paused ? 'Devam et' : 'Duraklat'}</Text>
        </Pressable>
        <Text style={{color:colors.muted,fontSize:12}}>Uygulama arka plana geçince antrenman duraklatılır.</Text>
      </>}
      {!!error && <Text accessibilityLiveRegion="polite" style={{color:colors.red}}>{error}</Text>}
    </ScrollView>
    <Pressable disabled={saving} onPress={draft.phase === 'finished' ? save : finishSet} style={[styles.button,{backgroundColor:colors.red,opacity:saving?0.5:1}]}>
      <Text style={styles.buttonText}>{saving ? 'Kaydediliyor…' : draft.phase === 'finished' ? 'Kaydet ve çık' : paused ? 'Devam et' : draft.phase === 'prepare' ? 'Başla' : draft.phase === 'rest' ? 'Dinlenmeyi atla' : 'Seti / raundu tamamla'}</Text>
    </Pressable>
  </SafeAreaView>;
}
const styles = StyleSheet.create({ screen:{flex:1,padding:18},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  body:{flexGrow:1,justifyContent:'center',alignItems:'center',gap:20,paddingVertical:24},title:{fontSize:26,fontWeight:'900',textAlign:'center'},
  clock:{fontSize:64,fontWeight:'900'},input:{borderWidth:1,borderRadius:12,padding:14,fontSize:20},secondary:{borderWidth:1,padding:14,borderRadius:24},
  button:{padding:18,borderRadius:26,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800',fontSize:16} });
