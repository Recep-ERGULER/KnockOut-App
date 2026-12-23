// screens/LeaderboardScreen.js
// Liderlik tablosu: seçilen hareket için en yüksek rekorları Firestore'dan canlı (onSnapshot) okur.
// Kullanıcının kendi sırasını gösterir; misafir ve e-postası doğrulanmamış hesaplar tabloyu göremez.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { addDoc, collection, doc, FieldPath, getCountFromServer, getDocFromServer, onSnapshot, limit, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNetworkState } from 'expo-network';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';
import { useAccount } from '../components/AccountProvider';
import GuestGate from '../components/GuestGate';
import { useDialog } from '../components/DialogProvider';
import VerifyEmailCard from '../components/VerifyEmailCard';

import { LEADERBOARD_EXERCISES, leaderboardKey, leaderboardStatus } from '../utils/leaderboard';
import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Tabloda seçilebilen hareketler.
const EXERCISES = LEADERBOARD_EXERCISES;
/** Sıralamada gösterilen kişi sayısı. */
const LEADERBOARD_LIMIT = 100;
/** Giriş animasyonu yalnızca ilk sıralara uygulanır; 100 satırı tek tek canlandırmak çok uzun sürer. */
const ANIMATED_ROWS = 10;
/** Listede olmasa da kendi sırasını görebilen en geniş sıra. */
const RANK_LIMIT = 500;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Misafir (anonim) kullanıcı tabloyu göremez; hesap oluşturmaya yönlendirilir. */
export default function LeaderboardScreen({ navigation }) {
  const { isGuest, needsVerification } = useAccount();
  const { colors } = useTheme();
  if (!isGuest && !needsVerification) return <LeaderboardBoard navigation={navigation} />;
  if (!isGuest) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={{ padding: spacing.md, alignSelf: 'flex-start' }} accessibilityRole="button" accessibilityLabel="Geri">
        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg }}>
        <VerifyEmailCard reason="Liderlik tablosunu görmek için önce e-postanı doğrula." />
      </View>
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={{ padding: spacing.md, alignSelf: 'flex-start' }} accessibilityRole="button" accessibilityLabel="Geri">
        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg }}>
        <GuestGate icon="trophy-outline" title="Liderlik tablosu hesap ister"
          body="Rekorlarını diğer boksörlerle karşılaştırmak ve sıralamaya girmek için ücretsiz bir hesap oluştur."
          onCreate={() => navigation.navigate('CreateAccount')} />
      </View>
    </SafeAreaView>
  );
}

// Tablonun kendisi: hareket seçimi, liste, kendi sıran.
function LeaderboardBoard({ navigation }) {
  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors);
  const { account } = useAccount();
  const alert = useDialog();
  const myUid = auth.currentUser?.uid;
  // Bu cihazda engellenen kullanıcılar: listede gösterilmez (sıra numaraları değişmez).
  const blockedKey = `@blocked_${myUid}`;
  const [blocked, setBlocked] = useState(/** @type {string[]} */ ([]));
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(blockedKey).then(raw => { if (alive && raw) setBlocked(JSON.parse(raw)); }).catch(() => {});
    return () => { alive = false; };
  }, [blockedKey]);
  /** @param {string} id */
  const blockUser = id => {
    const next = [...new Set([...blocked, id])];
    setBlocked(next);
    void AsyncStorage.setItem(blockedKey, JSON.stringify(next)).catch(() => {});
  };
  /** @param {{ id: string, name: string }} item */
  const reportUser = async item => {
    try {
      await addDoc(collection(db, 'reports'), {
        reporter: myUid, target: item.id, name: String(item.name).slice(0, 100),
        exercise: leaderboardKey(selectedExercise), reason: 'name', createdAt: serverTimestamp(),
      });
      blockUser(item.id);
      alert('Bildirildi', 'Teşekkürler. Bu ismi inceleyeceğiz; o kişi artık senin listende görünmeyecek.', undefined, { icon: 'flag-checkered' });
    } catch {
      alert('Gönderilemedi', 'Bildirim gönderilemedi. İnternet bağlantını kontrol edip tekrar dene.', undefined, { icon: 'cloud-alert' });
    }
  };
  /** @param {{ id: string, name: string }} item */
  const openRowMenu = item => {
    if (item.id === myUid) return;
    alert(item.name, 'Uygunsuz bir isim mi gördün? Bildirebilir ya da bu kişiyi kendi listende gizleyebilirsin.', [
      { text: 'Uygunsuz ismi bildir', style: 'destructive', icon: 'flag-outline', onPress: () => { void reportUser(item); } },
      { text: 'Engelle', icon: 'account-cancel-outline', onPress: () => blockUser(item.id) },
      { text: 'Vazgeç', style: 'cancel' },
    ], { icon: 'account-alert-outline', eyebrow: 'KULLANICI' });
  };
  
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // Gösterilen liste cihazdaki son kopyadan geldiyse onun tarihi; canlı veri gelince null olur.
  const [cachedAt, setCachedAt] = useState(/** @type {string | null} */ (null));
  const [serverLate, setServerLate] = useState(false);
  const network = useNetworkState();
  // Yalnızca bağlantı tamamen yoksa çevrimdışı say. Android'de isInternetReachable, internet çalışırken
  // bile (bazı operatörler, VPN, özel DNS, paylaşılan bağlantı) yanlışlıkla false dönebiliyor.
  const offline = network.isConnected === false;
  const [retryVersion, setRetryVersion] = useState(0);

  const [animatedValues] = useState(() => Array.from({ length: ANIMATED_ROWS }, () => new Animated.Value(0)));

  const themeGold = isDarkMode ? '#FFD700' : '#B8860B';
  const themeSilver = isDarkMode ? '#C0C0C0' : '#757575';
  const themeBronze = isDarkMode ? '#CD7F32' : '#A0522D';

  // Liste her hareket için bir kez canlandırılır. Cihazdaki kopya ile sunucudaki canlı liste
  // arka arkaya gelir; ikisinde de animasyon oynarsa ekran titriyormuş gibi görünür.
  const animatedFor = useRef('');
  // Liste gelince satırlar sırayla belirir (giriş animasyonu).
  useEffect(() => {
    if (!loading && leaderboardData.length > 0) {
      if (animatedFor.current === selectedExercise) {
        animatedValues.forEach(val => val.setValue(1));
        return;
      }
      animatedFor.current = selectedExercise;
      animatedValues.forEach(val => val.setValue(0));
      
      const animations = leaderboardData.map((_, index) => {
        if (animatedValues[index]) {
          return Animated.timing(animatedValues[index], {
            toValue: 1,
            duration: 600,
            easing: Easing.out(Easing.back(1.2)),
            useNativeDriver: true,
          });
        }
        return null;
      }).filter(Boolean); // null olan değerleri listeden ayıkla

      Animated.stagger(120, animations).start();
    }
  }, [loading, leaderboardData, animatedValues, selectedExercise]);

  // Tabloyu yeniden yükler (Tekrar dene butonu).
  const fetchLeaderboard = () => { setLoading(true); setLoadError(''); setServerLate(false); setRetryVersion(value=>value+1); };
  // Önce cihazdaki son kopya gösterilir, sonra Firestore canlı dinlenir.
  useEffect(() => {
    let active = true, receivedServer = false;
    const uid = auth.currentUser?.uid;
    const key = '@leaderboard_'+uid+'_'+leaderboardKey(selectedExercise);
    AsyncStorage.getItem(key).then(raw => {
      if (!active || receivedServer || !raw) return;
      try {
        const cached = JSON.parse(raw);
        // Son kopyayı hemen ve sessizce göster. Tarihi yalnızca canlı veri gelmezse
        // (çevrimdışı veya yavaş bağlantı) gösterilir; internette olan kullanıcı yanıp sönen yazı görmez.
        setLeaderboardData(cached.data); setLoading(false); setCachedAt(cached.at);
      } catch { /* Bozuk kopya yok sayılır; canlı istek sürer. */ }
    }).catch(()=>{});
    const timer=setTimeout(()=>{
      if(active && !receivedServer) { setLoading(false); setServerLate(true); setLoadError('Güncel sıralama alınamadı.'); }
    },8000);
    const field=new FieldPath('prs',leaderboardKey(selectedExercise));
    const q=query(collection(db,'leaderboard'),where(field,'>',0),orderBy(field,'desc'),limit(LEADERBOARD_LIMIT));
    const unsubscribe=onSnapshot(q,{includeMetadataChanges:true},snapshot=>{
      if(!active || auth.currentUser?.uid!==uid || snapshot.metadata.fromCache) return;
      receivedServer=true;
      const data=snapshot.docs.map(item=>({id:item.id,name:item.data().displayName || 'İsimsiz Savaşçı',weight:item.data().prs[leaderboardKey(selectedExercise)]}));
      setLeaderboardData(data); setLoading(false); setLoadError(''); setCachedAt(null); setServerLate(false);
      void AsyncStorage.setItem(key,JSON.stringify({data,at:new Date().toISOString()})).catch(()=>{});
    },()=>{
      if(active) { setLoading(false); setLoadError('Sıralama yüklenemedi. Bağlantını ve erişim izinlerini kontrol et.'); }
    });
    return ()=>{ active=false; clearTimeout(timer); unsubscribe(); };
  },[selectedExercise,retryVersion]);

  // Ekrandaki satırlar: engellenenler gizlenir, sıra numaraları gerçek sırayı gösterir.
  const rows = leaderboardData.map((item, i) => ({ ...item, rank: i + 1 })).filter(item => !blocked.includes(item.id));
  // Kendi sıran: ilk 100'deysen satırın vurgulanır; 101–500 arasındaysan altta yalnızca sıran görünür.
  const isPublic = account?.profile?.isPublic === true;
  // Tabloya giden değer: antrenmanda kaydedilen rekor, kiloya göre sınırı aşmıyorsa.
  const myStatus = leaderboardStatus(account?.profile, selectedExercise);
  const myValue = isPublic ? myStatus.value : 0;
  const inList = leaderboardData.some(item => item.id === myUid);
  const rankKey = `${selectedExercise}-${myValue}`;
  const [myRank, setMyRank] = useState(/** @type {{ key: string, above: number, value: number } | null} */ (null));
  useEffect(() => {
    if (!myValue || inList || loading || offline || !myUid) return;
    let alive = true;
    const key = leaderboardKey(selectedExercise);
    const field = new FieldPath('prs', key);
    // Sıra, tablodaki (sunucudaki) kendi değerinle hesaplanır; cihazdaki yeni rekor henüz
    // eşitlenmediyse kart bunu ayrıca söyler. Senden yüksek kaç kişi var? En fazla 500'e kadar sayılır.
    getDocFromServer(doc(db, 'leaderboard', myUid))
      .then(async entry => {
        const value = Number(entry.data()?.prs?.[key]) || 0;
        if (!value) { if (alive) setMyRank({ key: rankKey, above: -2, value: 0 }); return; }
        const snapshot = await getCountFromServer(query(collection(db, 'leaderboard'), where(field, '>', value), limit(RANK_LIMIT)));
        if (alive) setMyRank({ key: rankKey, above: snapshot.data().count, value });
      })
      .catch(() => { if (alive) setMyRank({ key: rankKey, above: -1, value: 0 }); });
    return () => { alive = false; };
  }, [myValue, inList, loading, offline, selectedExercise, rankKey, myUid]);
  const rankInfo = myRank?.key === rankKey ? myRank.above : null;
  const serverValue = myRank?.key === rankKey ? myRank.value : 0;
  const myRankCard = inList ? null
    : !isPublic ? <View style={styles.myRank}>
      <MaterialCommunityIcons name="eye-off-outline" size={22} color={colors.muted} />
      <View style={{ flex: 1 }}><Text style={styles.myRankText}>Sıralamada görünmüyorsun</Text>
        <Text style={styles.myRankHint}>{'Sıranı görmek için Profil\'den "Rekorlarımı Herkese Aç" seçeneğini aç.'}</Text></View>
    </View>
    : !myValue ? <View style={styles.myRank}>
      <MaterialCommunityIcons name="dumbbell" size={22} color={colors.muted} />
      <View style={{ flex: 1 }}><Text style={styles.myRankText}>{myStatus.status === 'cap' ? 'Rekorun tabloya gönderilmedi' : 'Tabloda rekorun yok'}</Text>
        <Text style={styles.myRankHint}>{myStatus.status === 'cap'
          ? 'Kaydettiğin ağırlık kilona göre çok yüksek görünüyor. Profil\'de kilonu ve rekorunu kontrol et.'
          : myStatus.status === 'manual'
            ? 'Elle girilen rekorlar tabloya sayılmaz. Bu hareketi bir antrenmanda kaydet.'
            : 'Bu hareketi bir antrenmanda kaydet; rekorun tabloya eklenir.'}</Text></View>
    </View>
    : rankInfo === -2 ? <View style={styles.myRank}>
      <MaterialCommunityIcons name="cloud-sync-outline" size={22} color={colors.muted} />
      <View style={{ flex: 1 }}><Text style={styles.myRankText}>Rekorun tabloya gönderiliyor</Text>
        <Text style={styles.myRankHint}>{`Cihazındaki ${myValue} kg eşitlenince sıran burada görünür.`}</Text></View>
    </View>
    : rankInfo === null || rankInfo < 0 ? null
    : <View style={styles.myRank} accessible accessibilityLabel={rankInfo >= RANK_LIMIT ? 'İlk 500 kişinin dışındasın' : `Senin sıran ${rankInfo + 1}`}>
      <Text style={styles.myRankNumber}>{rankInfo >= RANK_LIMIT ? '500+' : `#${rankInfo + 1}`}</Text>
      <View style={{ flex: 1 }}><Text style={styles.myRankText}>{rankInfo >= RANK_LIMIT ? 'İlk 500\'ün dışındasın' : 'Senin sıran'} · {serverValue} kg</Text>
        <Text style={styles.myRankHint}>{serverValue !== myValue
          ? `Cihazındaki yeni rekorun (${myValue} kg) eşitlenince sıran güncellenir.`
          : `Listede ilk ${LEADERBOARD_LIMIT} kişi görünür. İlk ${RANK_LIMIT} içindeysen sıranı burada görürsün.`}</Text></View>
    </View>;

  // İlk üç sıra için madalya rozeti.
  const renderRankBadge = (index) => {
    if (index === 0) {
      return (
        <View style={styles.topRankBadge}>
          <MaterialCommunityIcons name="crown" size={18} color={themeGold} style={styles.crownIcon} />
          <Text style={[styles.rankNumber, { fontSize: 40, color: themeGold, textShadowColor: isDarkMode ? 'rgba(255, 215, 0, 0.5)' : 'transparent', textShadowRadius: 10 }]}>1</Text>
        </View>
      );
    }
    if (index === 1) {
      return (
        <View style={styles.topRankBadge}>
          <Text style={[styles.rankNumber, { fontSize: 32, color: themeSilver, textShadowColor: isDarkMode ? 'rgba(192, 192, 192, 0.4)' : 'transparent', textShadowRadius: 8 }]}>2</Text>
        </View>
      );
    }
    if (index === 2) {
      return (
        <View style={styles.topRankBadge}>
          <Text style={[styles.rankNumber, { fontSize: 26, color: themeBronze, textShadowColor: isDarkMode ? 'rgba(205, 127, 50, 0.4)' : 'transparent', textShadowRadius: 6 }]}>3</Text>
        </View>
      );
    }
    return (
      <View style={styles.normalRankBadge}>
        <Text style={[styles.rankNumber, { fontSize: 18, color: colors.muted }]}>{index + 1}</Text>
      </View>
    );
  };

  // Sıraya göre satır kartının görünümü.
  const getCardStyle = (index) => {
    if (index === 0) {
      return { 
        borderColor: themeGold, 
        backgroundColor: isDarkMode ? 'rgba(255, 215, 0, 0.08)' : 'rgba(184, 134, 11, 0.08)',
        shadowColor: themeGold, 
        shadowOpacity: 0.5, 
        shadowRadius: 10, 
        elevation: 6, 
        paddingVertical: 18, 
        borderWidth: 2,
      };
    }
    if (index === 1) {
      return { 
        borderColor: isDarkMode ? 'rgba(192, 192, 192, 0.6)' : 'rgba(117, 117, 117, 0.6)', 
        backgroundColor: isDarkMode ? 'rgba(192, 192, 192, 0.05)' : 'rgba(117, 117, 117, 0.04)', 
        shadowColor: themeSilver, 
        shadowOpacity: 0.3, 
        shadowRadius: 8, 
        elevation: 4, 
        paddingVertical: 16, 
        borderWidth: 1.5,
      };
    }
    if (index === 2) {
      return { 
        borderColor: isDarkMode ? 'rgba(205, 127, 50, 0.6)' : 'rgba(160, 82, 45, 0.6)', 
        backgroundColor: isDarkMode ? 'rgba(205, 127, 50, 0.05)' : 'rgba(160, 82, 45, 0.04)', 
        shadowColor: themeBronze, 
        shadowOpacity: 0.2, 
        shadowRadius: 6, 
        elevation: 3, 
        paddingVertical: 14, 
        borderWidth: 1.2,
      };
    }
    return { borderColor: colors.border, backgroundColor: colors.surface, paddingVertical: 12, borderWidth: 1 };
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={8}>
          <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Liderlik Tablosu</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {EXERCISES.map((ex) => (
            <Pressable 
              key={ex} 
              onPress={() => { if (ex !== selectedExercise) { setLoading(true); setLoadError(''); setCachedAt(null); setServerLate(false); setLeaderboardData([]); setSelectedExercise(ex); } }}
              accessibilityRole="tab"
              accessibilityLabel={`${ex} sıralaması`}
              accessibilityState={{ selected: selectedExercise === ex }}
              style={[styles.filterChip, selectedExercise === ex && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, selectedExercise === ex && styles.filterTextActive]}>
                {ex}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {!!cachedAt && (offline || serverLate) && leaderboardData.length > 0 && <View style={styles.offlineNote} accessibilityLiveRegion="polite">
        <MaterialCommunityIcons name="cloud-off-outline" size={16} color={colors.muted} />
        <Text style={styles.offlineNoteText}>
          {offline ? 'İnternet yok' : 'Güncel sıralama alınamadı'} · son güncelleme {new Date(cachedAt).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>}
      <Text style={{color:colors.muted,paddingHorizontal:16,fontSize:12}}>Kullanıcıların beyan ettiği rekorlar.</Text>
      <View style={styles.listContainer}>
        {loading ? (
          <ActivityIndicator size="large" color={colors.red} style={{ marginTop: 50 }} />
        ) : loadError && leaderboardData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{offline ? 'İnternet yok. Sıralamayı görmek için bağlantı gerekiyor.' : loadError}</Text>
            <Pressable onPress={() => { setLoading(true); setLoadError(''); void fetchLeaderboard(); }} accessibilityRole="button">
              <Text style={[styles.emptyText, { color: colors.red }]}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : leaderboardData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="sleep" size={48} color={colors.muted} />
            <Text style={styles.emptyText}>Bu hareket için henüz bir rekor kaydedilmedi veya kimse profilini açık yapmadı.</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xl * 2, paddingTop: spacing.md }}>
            {rows.map((item, position) => {
              // Sıra rengi ve rozet gerçek sıraya göre; animasyon ekrandaki konuma göre.
              const index = item.rank - 1;
              const mine = item.id === myUid;
              const currentAnim = animatedValues[position];
              // İlk 10 sıradan sonrası animasyonsuz, doğrudan görünür.
              const animatedStyle = !currentAnim ? null : {
                opacity: currentAnim,
                transform: [
                  { 
                    translateY: currentAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [50, 0] 
                    }) 
                  },
                  {
                    scale: currentAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1] 
                    })
                  }
                ]
              };

              return (
                <AnimatedPressable
                  key={item.id}
                  onLongPress={() => openRowMenu(item)}
                  delayLongPress={400}
                  accessibilityLabel={`${item.rank}. sıra, ${item.name}, ${item.weight} kilogram${mine ? ', sen' : ''}`}
                  accessibilityHint={mine ? undefined : 'Bildirmek veya engellemek için basılı tut'}
                  style={[styles.baseCard, getCardStyle(index), mine && styles.mineCard, animatedStyle]}
                >
                  <View style={styles.rankLeft}>
                    {renderRankBadge(index)}
                    <Text 
                      style={[
                        styles.playerName, 
                        index === 0 && { color: themeGold, fontSize: 19, fontWeight: '900', letterSpacing: 0.5 },
                        index === 1 && { color: themeSilver, fontSize: 17, fontWeight: '800' },
                        index === 2 && { color: themeBronze, fontSize: 16, fontWeight: '700' }
                      ]} 
                      numberOfLines={1}
                    >
                      {item.name}{mine ? ' (Sen)' : ''}
                    </Text>
                  </View>
                  <View style={styles.rankRight}>
                    <Text style={[
                      styles.playerWeight,
                      index === 0 && { fontSize: 30, color: themeGold, fontWeight: '900' },
                      index === 1 && { fontSize: 26, color: themeSilver },
                      index === 2 && { fontSize: 24, color: themeBronze }
                    ]}>
                      {item.weight} <Text style={[styles.unit, index < 3 && { color: isDarkMode ? 'rgba(255,255,255,0.7)' : colors.muted }]}>kg</Text>
                    </Text>
                  </View>
                  {!mine && <Pressable onPress={() => openRowMenu(item)} hitSlop={10} style={styles.moreBtn}
                    accessibilityRole="button" accessibilityLabel={`${item.name} için seçenekler`}>
                    <MaterialCommunityIcons name="dots-vertical" size={20} color={colors.muted} />
                  </Pressable>}
                </AnimatedPressable>
              );
            })}
          </ScrollView>
        )}
      </View>
      {!loading && myRankCard}
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const getStyles = (colors) => StyleSheet.create({
  offlineNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 16, marginTop: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.surfaceRaised },
  offlineNoteText: { color: colors.muted, fontSize: 12, flexShrink: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.display, fontSize: 24, color: colors.text },
  backBtn: { padding: 4 },
  
  filterContainer: { borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  filterScroll: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.sm },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.red, borderColor: colors.red },
  filterText: { color: colors.muted, fontWeight: 'bold' },
  filterTextActive: { color: '#FFF' },

  listContainer: { flex: 1, paddingHorizontal: spacing.md },
  
  baseCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, marginBottom: spacing.md, borderRadius: radius.md, ...shadows.card },
  
  rankLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  
  topRankBadge: { width: 50, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  normalRankBadge: { width: 50, alignItems: 'center', justifyContent: 'center' },
  rankNumber: { ...typography.display, fontVariant: ['tabular-nums'], fontWeight: '900', includeFontPadding: false },
  crownIcon: { position: 'absolute', top: -16 },
  
  playerName: { ...typography.title, fontSize: 15, color: colors.text, flex: 1 },
  mineCard: { borderColor: colors.red, borderWidth: 2 },
  moreBtn: { marginLeft: spacing.sm, paddingVertical: 4 },
  myRank: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginHorizontal: spacing.md, marginBottom: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.red, backgroundColor: colors.surface },
  myRankNumber: { ...typography.display, fontSize: 22, color: colors.red, fontVariant: ['tabular-nums'] },
  myRankText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  myRankHint: { color: colors.muted, fontSize: 12, marginTop: 2 },
  
  rankRight: { alignItems: 'flex-end', marginLeft: spacing.sm },
  playerWeight: { ...typography.display, fontSize: 22, color: colors.red },
  unit: { fontSize: 14, color: colors.muted },

  emptyContainer: { alignItems: 'center', marginTop: spacing.xl * 2, paddingHorizontal: spacing.xl },
  emptyText: { color: colors.muted, textAlign: 'center', marginTop: spacing.md, lineHeight: 22 }
});
