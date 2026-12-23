// screens/LeaderboardScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, FieldPath, onSnapshot, limit, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNetworkState } from 'expo-network';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';
import { useAccount } from '../components/AccountProvider';
import GuestGate from '../components/GuestGate';
import VerifyEmailCard from '../components/VerifyEmailCard';

import { LEADERBOARD_EXERCISES, leaderboardKey } from '../utils/leaderboard';
import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

const EXERCISES = LEADERBOARD_EXERCISES;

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

function LeaderboardBoard({ navigation }) {
  const { colors, isDarkMode } = useTheme();
  const styles = getStyles(colors);
  
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // When the shown list came from this device's last copy; null once live data arrives.
  const [cachedAt, setCachedAt] = useState(/** @type {string | null} */ (null));
  const [serverLate, setServerLate] = useState(false);
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const [retryVersion, setRetryVersion] = useState(0);

  // ÇÖZÜM 1: Array.from ile daha güvenli ve geniş kapasiteli bir (20 elemanlı) animasyon dizisi oluşturuyoruz.
  const [animatedValues] = useState(() => Array.from({ length: 10 }, () => new Animated.Value(0)));

  const themeGold = isDarkMode ? '#FFD700' : '#B8860B';
  const themeSilver = isDarkMode ? '#C0C0C0' : '#757575';
  const themeBronze = isDarkMode ? '#CD7F32' : '#A0522D';

  // Animate the list once per selected exercise. The cached list and the live server
  // list arrive one after another; replaying the entrance for each looked like a flicker.
  const animatedFor = useRef('');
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

  const fetchLeaderboard = () => { setLoading(true); setLoadError(''); setServerLate(false); setRetryVersion(value=>value+1); };
  useEffect(() => {
    let active = true, receivedServer = false;
    const uid = auth.currentUser?.uid;
    const key = '@leaderboard_'+uid+'_'+leaderboardKey(selectedExercise);
    AsyncStorage.getItem(key).then(raw => {
      if (!active || receivedServer || !raw) return;
      try {
        const cached = JSON.parse(raw);
        // Show the last copy at once, quietly. Its date is shown only if live data
        // does not follow (offline or slow), so online users see no flashing label.
        setLeaderboardData(cached.data); setLoading(false); setCachedAt(cached.at);
      } catch { /* Ignore a corrupt cache; keep the live request. */ }
    }).catch(()=>{});
    const timer=setTimeout(()=>{
      if(active && !receivedServer) { setLoading(false); setServerLate(true); setLoadError('Güncel sıralama alınamadı.'); }
    },8000);
    const field=new FieldPath('prs',leaderboardKey(selectedExercise));
    const q=query(collection(db,'leaderboard'),where(field,'>',0),orderBy(field,'desc'),limit(10));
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
            {leaderboardData.map((item, index) => {
              const currentAnim = animatedValues[index];
              
              // ÇÖZÜM 2: Eğer veritabanından gelen eleman sayısı 20'yi aşarsa veya index eşleşmezse, hatayı (çökmeyi) önle
              if (!currentAnim) return null;

              const animatedStyle = {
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
                <Animated.View 
                  key={item.id} 
                  style={[styles.baseCard, getCardStyle(index), animatedStyle]}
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
                      {item.name}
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
                </Animated.View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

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
  
  rankRight: { alignItems: 'flex-end', marginLeft: spacing.sm },
  playerWeight: { ...typography.display, fontSize: 22, color: colors.red },
  unit: { fontSize: 14, color: colors.muted },

  emptyContainer: { alignItems: 'center', marginTop: spacing.xl * 2, paddingHorizontal: spacing.xl },
  emptyText: { color: colors.muted, textAlign: 'center', marginTop: spacing.md, lineHeight: 22 }
});
