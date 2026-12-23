// screens/OnboardingScreen.js
// Uygulamaya ilk girişte: tanıtım → 3 rauntluk kısa sorular → "köşen planını hazırlıyor" → kişisel plan.
// Plan ekranından kullanıcı hesap oluşturabilir ya da misafir olarak (Firebase anonim oturum) devam eder;
// misafir sonradan Ayarlar/Profil'den hesap açtığında aynı kimlik korunur, verileri kaybolmaz.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signInAnonymously } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInRight, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import OnboardingHero from '../components/OnboardingHero';
import Tap from '../components/TapPressable';
import { useDialog } from '../components/DialogProvider';
import { getCategoryById } from '../data/workouts';
import { auth } from '../firebaseConfig';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { applyOnboardingToProfile } from '../services/onboardingProfile';
import { buildPlan, isAnswered, ONBOARDING_KEY, QUESTIONS, ROUNDS, toggleMulti, validAge, validBodyWeight, validHeight, validName } from '../utils/onboardingPlan';

const stepIn = FadeInRight.duration(220).reduceMotion(ReduceMotion.System);
const fadeIn = FadeIn.duration(260).reduceMotion(ReduceMotion.System);

/** @param {{ navigation: { navigate: (name: string, params?: object) => void } }} props */
export default function OnboardingScreen({ navigation }) {
  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors, isDarkMode);
  const alert = useDialog();
  const [phase, setPhase] = useState(/** @type {'intro' | 'quiz' | 'building' | 'plan'} */ ('intro'));
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(/** @type {import('../utils/onboardingPlan').Answers} */ ({ days: 3 }));
  const [guestBusy, setGuestBusy] = useState(false);
  // Soruları bu cihazda bir kez tamamlayan bir daha görmez: çıkış yapıp dönerse kısa karşılama çıkar.
  const [returning, setReturning] = useState(/** @type {boolean | null} */ (null));
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(ONBOARDING_KEY).then(raw => { if (alive) setReturning(!!raw); }).catch(() => { if (alive) setReturning(false); });
    return () => { alive = false; };
  }, []);

  const question = QUESTIONS[step];
  const plan = buildPlan(answers);

  const goBack = () => {
    if (phase === 'quiz') { if (step > 0) setStep(step - 1); else setPhase('intro'); return true; }
    if (phase === 'plan') { setPhase('quiz'); setStep(QUESTIONS.length - 1); return true; }
    return false;
  };
  // Android geri tuşu soruda bir önceki soruya döner, uygulamadan çıkmaz.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => sub.remove();
  });

  const next = () => {
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else setPhase('building');
  };

  function saveProfile() { return AsyncStorage.setItem(ONBOARDING_KEY, JSON.stringify({ answers, plan, at: new Date().toISOString() })).catch(() => {}); }
  // Plan ekranına ulaşıldığı an tamamlanmış sayılır.
  useEffect(() => { if (phase === 'plan') void saveProfile(); });

  const createAccount = async () => {
    await saveProfile();
    navigation.navigate('Login', { mode: 'register' });
  };

  const continueAsGuest = async () => {
    if (guestBusy) return;
    setGuestBusy(true);
    await saveProfile();
    try {
      const credential = await signInAnonymously(auth);
      await applyOnboardingToProfile(credential.user.uid);
      // Oturum açılınca kök yönlendirici misafiri ana sayfaya alır.
    } catch (error) {
      const code = /** @type {{ code?: string }} */ (error).code;
      const message = code === 'auth/network-request-failed'
        ? 'İnternet bağlantısı yok. Misafir girişi için bir kez bağlantı gerekir.'
        : code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
          ? 'Misafir girişi şu an kapalı. Hesap oluşturarak devam edebilirsin.'
          : 'Misafir girişi yapılamadı. Tekrar dene.';
      alert('Giriş yapılamadı', message, undefined, { icon: 'account-alert-outline' });
      setGuestBusy(false);
    }
  };

  if (returning === null) return <View style={styles.container} />;

  if (returning && phase === 'intro') return <SafeAreaView style={styles.container}>
    <View style={styles.introStage}>
      <OnboardingHero />
    </View>
    <Animated.View entering={fadeIn} style={styles.introCopy}>
      <View style={styles.badge}><MaterialCommunityIcons name="boxing-glove" size={14} color={colors.red} /><Text style={styles.badgeText}>TEKRAR HOŞ GELDİN</Text></View>
      <Text style={styles.introTitle}>Ringe dön.</Text>
      <Text style={styles.introBody}>Kaldığın yerden devam etmek için giriş yap.</Text>
    </Animated.View>
    <View style={styles.footer}>
      <PrimaryButton label="GİRİŞ YAP" icon="login" onPress={() => navigation.navigate('Login')} styles={styles} />
      <Tap onPress={() => { void continueAsGuest(); }} disabled={guestBusy} style={styles.ghostButton} accessibilityRole="button" accessibilityState={{ busy: guestBusy }}>
        {guestBusy ? <ActivityIndicator color={colors.text} /> : <Text style={styles.ghostText}>Misafir olarak devam et</Text>}
      </Tap>
    </View>
  </SafeAreaView>;

  if (phase === 'intro') return <SafeAreaView style={styles.container}>
    <View style={styles.introStage}>
      <OnboardingHero />
    </View>
    <Animated.View entering={fadeIn} style={styles.introCopy}>
      <Text style={styles.introTitle}>Antrenmanın,{'\n'}<Text style={{ color: colors.red }}>cebinde.</Text></Text>
      <Text style={styles.introBody}>{QUESTIONS.length} kısa soruda sana özel boks planını çıkaralım. Bir dakikanı alır.</Text>
    </Animated.View>
    <View style={styles.footer}>
      <PrimaryButton label="HAZIRIM" icon="arrow-right" onPress={() => { setStep(0); setPhase('quiz'); }} styles={styles} />
      <Tap onPress={() => navigation.navigate('Login')} style={styles.linkButton} accessibilityRole="button">
        <Text style={styles.linkText}>Zaten hesabım var · <Text style={styles.linkStrong}>Giriş yap</Text></Text>
      </Tap>
    </View>
  </SafeAreaView>;

  if (phase === 'building') return <BuildingView styles={styles} colors={colors} plan={plan} answers={answers} onDone={() => setPhase('plan')} />;

  if (phase === 'plan') {
    const programs = plan.programIds.map(id => getCategoryById(id)).filter(Boolean);
    return <SafeAreaView style={styles.container}>
      <TopBar styles={styles} colors={colors} onBack={goBack} round={3} progress={1} />
      <ScrollView contentContainerStyle={styles.planScroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={fadeIn}>
          <View style={styles.badge}><MaterialCommunityIcons name="check-decagram" size={14} color={colors.red} /><Text style={styles.badgeText}>{plan.name ? `PLANIN HAZIR, ${plan.name.toLocaleUpperCase('tr-TR')}` : 'PLANIN HAZIR'}</Text></View>
          <Text style={styles.planTitle}>Haftada {plan.days} gün,{'\n'}<Text style={{ color: colors.red }}>{plan.rounds} raunt</Text> × {plan.roundSeconds / 60} dk.</Text>
          <Text style={styles.planLead}>Rauntlar arası {plan.restSeconds} sn dinlenme. Seviyen ilerledikçe süreleri birlikte uzatacağız.</Text>

          <View style={styles.statGrid}>
            <Stat styles={styles} colors={colors} icon="target" label="Hedef" value={plan.goalLabel} />
            <Stat styles={styles} colors={colors} icon="stairs-up" label="Seviye" value={plan.level} />
            <Stat styles={styles} colors={colors} icon="calendar-week" label="Sıklık" value={`${plan.days} gün`} />
            <Stat styles={styles} colors={colors} icon="bell-ring-outline" label="Raunt" value={`${plan.rounds} × ${plan.roundSeconds / 60} dk`} />
          </View>

          <Text style={styles.sectionLabel}>İLK PROGRAMLARIN</Text>
          {programs.map((program, index) => <View key={program.id} style={styles.programCard}>
            <View style={[styles.programIndex, { backgroundColor: program.accent || colors.red }]}><Text style={styles.programIndexText}>{index + 1}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.programTitle}>{program.title}</Text>
              <Text style={styles.programMeta}>{program.level} · {program.duration}</Text>
            </View>
            <MaterialCommunityIcons name={program.icon || 'boxing-glove'} size={22} color={colors.muted} />
          </View>)}

          {plan.caution && <View style={styles.note}>
            <MaterialCommunityIcons name="medical-bag" size={20} color={colors.red} />
            <Text style={styles.noteText}>Hassas bölgelerini işaretledin. Ağrı yapan hareketi atla ya da yavaşlat; şikâyet sürerse bir uzmana danış.</Text>
          </View>}
        </Animated.View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="HESABIMI OLUŞTUR" icon="account-plus" onPress={() => { void createAccount(); }} styles={styles} />
        <Tap onPress={() => { void continueAsGuest(); }} disabled={guestBusy} style={styles.ghostButton} accessibilityRole="button" accessibilityState={{ busy: guestBusy }}>
          {guestBusy ? <ActivityIndicator color={colors.text} /> : <Text style={styles.ghostText}>Şimdilik misafir olarak devam et</Text>}
        </Tap>
        <Text style={styles.guestHint}>Misafirken antrenmanların kaydedilir; liderlik tablosu için hesap gerekir.</Text>
      </View>
    </SafeAreaView>;
  }

  // phase === 'quiz'
  const value = answers[question.id];
  const answered = isAnswered(question, answers);
  const roundSteps = QUESTIONS.filter(q => q.round === question.round);
  const indexInRound = roundSteps.indexOf(question);
  const selectedNote = question.kind === 'single' ? question.options?.find(o => o.id === value)?.note
    : question.kind === 'stepper' && typeof value === 'number' ? question.range?.notes[value] : undefined;
  /** @param {string} id */
  const choose = id => {
    if (question.kind === 'multi') setAnswers({ ...answers, [question.id]: toggleMulti(question, /** @type {string[]} */ (value), id) });
    else setAnswers({ ...answers, [question.id]: id });
  };

  /** Yalnızca rakam kabul eden alanlar için. @param {string} key @param {string} text @param {number} max */
  const setDigits = (key, text, max) => setAnswers({ ...answers, [key]: text.replace(/[^0-9]/g, '').slice(0, max) });

  return <SafeAreaView style={styles.container}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <TopBar styles={styles} colors={colors} onBack={goBack} round={question.round} progress={(indexInRound + 1) / roundSteps.length} />
    <ScrollView contentContainerStyle={styles.quizScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <Animated.View key={question.id} entering={stepIn}>
        <Text style={styles.question}>{question.title}</Text>
        {question.subtitle && <Text style={styles.questionSub}>{question.subtitle}</Text>}

        {(question.kind === 'single' || question.kind === 'multi') && <View style={styles.options}>
          {question.options?.map(option => {
            const selected = question.kind === 'multi' ? Array.isArray(value) && value.includes(option.id) : value === option.id;
            return <Tap key={option.id} haptic="selection" onPress={() => choose(option.id)}
              accessibilityRole={question.kind === 'multi' ? 'checkbox' : 'radio'} accessibilityState={{ checked: selected }}
              style={[styles.option, selected && styles.optionSelected]}>
              <View style={[styles.optionIcon, selected && { backgroundColor: colors.red }]}>
                <MaterialCommunityIcons name={/** @type {any} */ (option.icon)} size={22} color={selected ? '#FFF' : colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionLabel}>{option.label}</Text>
                {option.hint && <Text style={styles.optionHint}>{option.hint}</Text>}
              </View>
              <MaterialCommunityIcons name={selected ? (question.kind === 'multi' ? 'checkbox-marked' : 'check-circle') : (question.kind === 'multi' ? 'checkbox-blank-outline' : 'circle-outline')}
                size={22} color={selected ? colors.red : colors.border} />
            </Tap>;
          })}
        </View>}

        {question.kind === 'scale' && <ScalePicker question={question} value={/** @type {string | undefined} */ (value)} onChange={choose} styles={styles} colors={colors} />}

        {question.kind === 'name' && <View style={styles.fieldWrap}>
          <TextInput style={styles.bigInput} value={String(answers.name || '')} onChangeText={text => setAnswers({ ...answers, name: text.slice(0, 40) })}
            placeholder="Adın veya takma adın" placeholderTextColor={colors.muted} autoFocus autoCapitalize="words" autoComplete="name"
            textContentType="name" returnKeyType="next" onSubmitEditing={() => { if (answered) next(); }} accessibilityLabel="Adın veya takma adın" maxLength={40} />
          {!!answers.name && !validName(answers.name) && <Text style={styles.fieldHint}>En az 2 karakter yaz.</Text>}
        </View>}

        {question.kind === 'body' && <View style={styles.fieldRow}>
          <NumberField styles={styles} colors={colors} label="Boy" unit="cm" value={String(answers.height || '')} placeholder="175" maxLength={3}
            onChange={text => setDigits('height', text, 3)} invalid={!!answers.height && !validHeight(answers.height)} hint="100–250 cm" autoFocus />
          <NumberField styles={styles} colors={colors} label="Kilo" unit="kg" value={String(answers.weight || '')} placeholder="75" maxLength={3}
            onChange={text => setDigits('weight', text, 3)} invalid={!!answers.weight && !validBodyWeight(answers.weight)} hint="30–250 kg" />
        </View>}

        {question.kind === 'age' && <View style={[styles.fieldRow, { justifyContent: 'center' }]}>
          <NumberField styles={styles} colors={colors} label="Yaş" unit="yaş" value={String(answers.age || '')} placeholder="25" maxLength={2}
            onChange={text => setDigits('age', text, 2)} invalid={!!answers.age && !validAge(answers.age)} hint="12–90" autoFocus big />
        </View>}

        {question.kind === 'stepper' && question.range && <View style={styles.stepper}>
          <Tap haptic="selection" style={styles.stepBtn} accessibilityLabel="Azalt" disabled={Number(value) <= question.range.min}
            onPress={() => setAnswers({ ...answers, [question.id]: Math.max(question.range.min, Number(value) - 1) })}>
            <MaterialCommunityIcons name="minus" size={28} color={Number(value) <= question.range.min ? colors.border : colors.text} />
          </Tap>
          <View style={{ alignItems: 'center', minWidth: 120 }}>
            <Text style={styles.bigNumber} accessibilityLiveRegion="polite">{String(value)}</Text>
            <Text style={styles.bigUnit}>{question.range.unit}</Text>
          </View>
          <Tap haptic="selection" style={styles.stepBtn} accessibilityLabel="Artır" disabled={Number(value) >= question.range.max}
            onPress={() => setAnswers({ ...answers, [question.id]: Math.min(question.range.max, Number(value) + 1) })}>
            <MaterialCommunityIcons name="plus" size={28} color={Number(value) >= question.range.max ? colors.border : colors.text} />
          </Tap>
        </View>}

        {selectedNote && <Animated.View key={selectedNote} entering={fadeIn} style={styles.note}>
          <MaterialCommunityIcons name="whistle" size={20} color={colors.red} />
          <View style={{ flex: 1 }}>
            <Text style={styles.noteTitle}>Köşeden not</Text>
            <Text style={styles.noteText}>{selectedNote}</Text>
          </View>
        </Animated.View>}
      </Animated.View>
    </ScrollView>
    <View style={styles.footer}>
      <PrimaryButton label={step === QUESTIONS.length - 1 ? 'PLANIMI ÇIKAR' : 'DEVAM'} icon="arrow-right" disabled={!answered} onPress={next} styles={styles} />
    </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

/** Büyük rakamlı tek değer alanı (boy, kilo, yaş). */
function NumberField({ styles, colors, label, unit, value, placeholder, maxLength, onChange, invalid, hint, autoFocus = false, big = false }) {
  return <View style={[styles.numberField, big && { flex: 0, minWidth: 170 }, invalid && { borderColor: colors.red }]}>
    <Text style={styles.numberLabel}>{label.toLocaleUpperCase('tr-TR')}</Text>
    <View style={styles.numberRow}>
      <TextInput style={styles.numberInput} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.border}
        keyboardType="number-pad" maxLength={maxLength} autoFocus={autoFocus} accessibilityLabel={`${label} (${unit})`} />
      <Text style={styles.numberUnit}>{unit}</Text>
    </View>
    <Text style={[styles.fieldHint, { color: invalid ? colors.red : colors.muted, marginTop: 4 }]}>{hint}</Text>
  </View>;
}

/** Üst çubuk: geri, 3 parçalı "raunt" ilerlemesi. */
function TopBar({ styles, colors, onBack, round, progress }) {
  return <View style={styles.topBar}>
    <Tap onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Geri" style={styles.backBtn}>
      <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
    </Tap>
    <View style={{ flex: 1 }}>
      <Text style={styles.roundLabel}>RAUNT {round} / {ROUNDS.length} · <Text style={{ color: colors.text }}>{ROUNDS[round - 1]}</Text></Text>
      <View style={styles.segments}>
        {ROUNDS.map((_, i) => {
          const fill = i + 1 < round ? 1 : i + 1 === round ? progress : 0;
          return <View key={i} style={styles.segment}><View style={[styles.segmentFill, { width: `${Math.round(fill * 100)}%` }]} /></View>;
        })}
      </View>
    </View>
    <View style={{ width: 36 }} />
  </View>;
}

/** Tek seçimli seviye: büyük ikon + açıklama + kaydırmasız 4 noktalı ray. */
function ScalePicker({ question, value, onChange, styles, colors }) {
  const options = question.options || [];
  const index = Math.max(0, options.findIndex(o => o.id === value));
  const current = value ? options[index] : null;
  return <View style={styles.scale}>
    <View style={styles.scaleHero}>
      <MaterialCommunityIcons name={current?.icon || 'help'} size={84} color={current ? colors.red : colors.border} />
      <Text style={styles.scaleTitle}>{current ? current.label : 'Bir seviye seç'}</Text>
      <Text style={styles.scaleHint}>{current?.hint || ' '}</Text>
    </View>
    <View style={styles.rail}>
      <View style={styles.railLine} />
      {value && <View style={[styles.railFill, { width: `${(index / (options.length - 1)) * 100}%` }]} />}
      {options.map((option, i) => {
        const active = !!value && i <= index;
        return <Tap key={option.id} haptic="selection" onPress={() => onChange(option.id)} hitSlop={14}
          accessibilityRole="radio" accessibilityState={{ checked: value === option.id }} accessibilityLabel={option.label}
          style={[styles.railDot, { left: `${(i / (options.length - 1)) * 100}%` }, active && styles.railDotActive, value === option.id && styles.railDotCurrent]} />;
      })}
    </View>
    <View style={styles.railLabels}><Text style={styles.railLabel}>Hareketsiz</Text><Text style={styles.railLabel}>Çok aktif</Text></View>
  </View>;
}

/** "Köşen planını hazırlıyor": üç satır sırayla dolar, sonra plana geçilir. */
function BuildingView({ styles, colors, plan, answers, onDone }) {
  const reduced = useReducedMotion();
  const [percent, setPercent] = useState(0);
  const done = useRef(false);
  useEffect(() => {
    const tick = setInterval(() => setPercent(p => Math.min(300, p + (reduced ? 25 : 4))), 40);
    return () => clearInterval(tick);
  }, [reduced]);
  useEffect(() => {
    if (percent >= 300 && !done.current) { done.current = true; const t = setTimeout(onDone, 350); return () => clearTimeout(t); }
  }, [percent, onDone]);
  const limits = Array.isArray(answers.limits) ? answers.limits.filter(x => x !== 'none').length : 0;
  const rows = [
    { label: 'Hedefin ve seviyen okunuyor', detail: `${plan.goalLabel} · ${plan.level}` },
    { label: 'Raunt ve dinlenme süreleri ayarlanıyor', detail: `${plan.rounds} raunt · ${plan.restSeconds} sn ara` },
    { label: 'Programlar eşleştiriliyor', detail: limits ? `${limits} hassas bölge dikkate alındı` : `${plan.programIds.length} program seçildi` },
  ];
  return <SafeAreaView style={[styles.container, { justifyContent: 'center', paddingHorizontal: spacing.lg }]}>
    <MaterialCommunityIcons name="boxing-glove" size={44} color={colors.red} style={{ alignSelf: 'center', marginBottom: spacing.md }} />
    <Text style={[styles.question, { textAlign: 'center' }]}>Köşen planını{'\n'}hazırlıyor…</Text>
    <View style={{ marginTop: spacing.xl, gap: spacing.lg }}>
      {rows.map((row, i) => {
        const fill = Math.max(0, Math.min(100, percent - i * 100));
        return <View key={row.label}>
          <View style={styles.buildRow}>
            <Text style={styles.buildLabel}>{row.label}</Text>
            {fill >= 100 ? <MaterialCommunityIcons name="check-circle" size={20} color={colors.red} /> : <Text style={styles.buildPct}>{fill}%</Text>}
          </View>
          <Text style={[styles.buildDetail, { opacity: fill >= 100 ? 1 : 0 }]}>{row.detail}</Text>
          <View style={styles.buildTrack}><View style={[styles.buildFill, { width: `${fill}%` }]} /></View>
        </View>;
      })}
    </View>
  </SafeAreaView>;
}

function Stat({ styles, colors, icon, label, value }) {
  return <View style={styles.stat}>
    <MaterialCommunityIcons name={icon} size={18} color={colors.red} />
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>;
}

function PrimaryButton({ label, icon, onPress, disabled = false, styles }) {
  return <Tap onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}
    style={[styles.primary, disabled && styles.primaryDisabled]}>
    <Text style={[styles.primaryText, disabled && styles.primaryTextDisabled]}>{label}</Text>
    <MaterialCommunityIcons name={icon} size={22} color={disabled ? styles.primaryTextDisabled.color : '#FFF'} />
  </Tap>;
}

const getStyles = (colors, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  // Tanıtım
  introStage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  introCopy: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.redDark, backgroundColor: isDarkMode ? 'rgba(230,57,70,0.10)' : 'rgba(217,4,41,0.06)', marginBottom: spacing.md },
  badgeText: { color: colors.red, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  introTitle: { ...typography.display, fontSize: 44, lineHeight: 50, color: colors.text },
  introBody: { ...typography.body, fontSize: 16, color: colors.muted, marginTop: spacing.sm },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg, gap: spacing.sm },
  linkButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.muted, fontSize: 14 },
  linkStrong: { color: colors.red, fontWeight: '800' },
  // Butonlar
  primary: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red, minHeight: 58, borderRadius: radius.pill },
  primaryDisabled: { backgroundColor: colors.surfaceRaised },
  primaryText: { color: '#FFF', fontSize: 17, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1.2 },
  primaryTextDisabled: { color: colors.muted },
  ghostButton: { minHeight: 52, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  ghostText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  guestHint: { color: colors.muted, fontSize: 12, textAlign: 'center', lineHeight: 17 },
  // Üst çubuk
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  roundLabel: { color: colors.muted, fontSize: 11, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center', marginBottom: 8 },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  segmentFill: { height: '100%', backgroundColor: colors.red, borderRadius: 3 },
  // Soru
  quizScroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  question: { ...typography.display, fontSize: 30, lineHeight: 36, color: colors.text, marginTop: spacing.sm },
  questionSub: { ...typography.body, color: colors.muted, marginTop: 6 },
  options: { marginTop: spacing.lg, gap: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  optionSelected: { borderColor: colors.red, backgroundColor: isDarkMode ? '#2A1618' : '#FFF1F2' },
  optionIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  optionLabel: { color: colors.text, fontSize: 16, fontWeight: '800' },
  optionHint: { color: colors.muted, fontSize: 13, marginTop: 2 },
  note: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: colors.red },
  noteTitle: { color: colors.text, fontWeight: '900', fontSize: 14, marginBottom: 2 },
  noteText: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 19 },
  // Seviye rayı
  scale: { marginTop: spacing.xl },
  scaleHero: { alignItems: 'center', minHeight: 190, justifyContent: 'center' },
  scaleTitle: { ...typography.title, fontSize: 22, color: colors.text, marginTop: spacing.sm },
  scaleHint: { color: colors.muted, marginTop: 4, textAlign: 'center' },
  rail: { height: 32, marginHorizontal: 14, marginTop: spacing.xl, justifyContent: 'center' },
  railLine: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, backgroundColor: colors.surfaceRaised },
  railFill: { position: 'absolute', left: 0, height: 4, borderRadius: 2, backgroundColor: colors.red },
  railDot: { position: 'absolute', width: 18, height: 18, marginLeft: -9, borderRadius: 9, backgroundColor: colors.surfaceRaised, borderWidth: 2, borderColor: colors.border },
  railDotActive: { backgroundColor: colors.red, borderColor: colors.red },
  railDotCurrent: { width: 28, height: 28, marginLeft: -14, borderRadius: 14, backgroundColor: colors.background, borderWidth: 6, borderColor: colors.red },
  railLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  railLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  // Sayaç
  fieldWrap: { marginTop: spacing.xl },
  bigInput: { color: colors.text, fontSize: 26, fontWeight: '800', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: colors.red },
  fieldHint: { color: colors.muted, fontSize: 12, marginTop: 8 },
  fieldRow: { flexDirection: 'row', gap: 12, marginTop: spacing.xl },
  numberField: { flex: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  numberLabel: { color: colors.muted, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  numberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  numberInput: { flex: 1, color: colors.text, fontSize: 40, fontWeight: '900', fontStyle: 'italic', paddingVertical: 0, fontVariant: ['tabular-nums'] },
  numberUnit: { color: colors.muted, fontSize: 15, fontWeight: '800' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.xl * 1.5 },
  stepBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  bigNumber: { ...typography.display, fontSize: 88, lineHeight: 96, color: colors.red },
  bigUnit: { color: colors.muted, fontWeight: '800', letterSpacing: 1 },
  // Hazırlanıyor
  buildRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  buildLabel: { color: colors.text, fontSize: 15, fontWeight: '800', flex: 1 },
  buildPct: { color: colors.muted, fontWeight: '800', fontVariant: ['tabular-nums'] },
  buildDetail: { color: colors.muted, fontSize: 13, marginTop: 2, marginBottom: 8 },
  buildTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  buildFill: { height: '100%', backgroundColor: colors.red, borderRadius: 4 },
  // Plan
  planScroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  planTitle: { ...typography.display, fontSize: 34, lineHeight: 40, color: colors.text },
  planLead: { ...typography.body, color: colors.muted, marginTop: spacing.sm },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: spacing.lg },
  stat: { width: '48%', flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 4 },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 4 },
  statValue: { color: colors.text, fontSize: 17, fontWeight: '900' },
  sectionLabel: { color: colors.muted, fontSize: 12, fontWeight: '900', letterSpacing: 1.5, marginTop: spacing.xl, marginBottom: spacing.sm },
  programCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  programIndex: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  programIndexText: { color: '#FFF', fontWeight: '900', fontStyle: 'italic', fontSize: 16 },
  programTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  programMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
