// screens/StatsScreen.js
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAccount } from '../components/AccountProvider';
import { deleteWorkouts, importLegacyHistory } from '../services/localStore';

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDialog } from '../components/DialogProvider';
import Animated from 'react-native-reanimated';
import { listLayout, revealIn, revealOut } from '../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, shadows, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
// YENİ: getWorkoutCategories'i de içeri aktarıyoruz ki 4 ana kartı çizebilelim
import { getWorkoutCategories } from '../data/workouts';

const formatDuration = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h} sa ${m} dk`;
  return `${m} dk`;
};

const formatDate = (isoString) => {
  const d = new Date(isoString);
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function StatsScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const { user, account, retrySync } = useAccount();
  const alert = useDialog();
  const history = [...(account?.workouts || [])].filter(w => !w.deleted).sort((a,b) => new Date(b.date)-new Date(a.date));
  const totalTime = history.reduce((n,w) => n+(w.duration||0),0);
  const [expandedCategories, setExpandedCategories] = useState({});
  const known = getWorkoutCategories();
  const categories = [...new Map(history.map(w => [w.categoryId,
    known.find(c => c.id === w.categoryId) || { id: w.categoryId, title: w.categoryTitle || 'Özel program', icon: 'clipboard-edit-outline' }
  ])).values()];
  const remove = async ids => {
    if (!user) return;
    try { await deleteWorkouts(user.uid,ids); void retrySync(); }
    catch { alert('Silinemedi','Kayıtların korunuyor. Tekrar dene.', undefined, { icon: 'cloud-alert' }); }
  };
  const clearAllHistory = () => alert('Antrenman geçmişini sil',
    'Bu hesaptaki antrenmanlar silinecek; antrenmanlardan hesaplanan toplamlar ve rekorlar güncellenecek. Elle girilen rekorların korunur. Bağlantı gelince buluta aktarılır.',
    [{text:'İptal',style:'cancel'},{text:'Tümünü sil',style:'destructive',icon:'trash-can-outline',onPress:()=>remove(history.map(w=>w.id))}],
    { icon: 'trash-can-outline', eyebrow: 'GEÇMİŞİ SİL' });
  const deleteSingleWorkout = id => alert('Kaydı sil','Bu antrenman ve toplamlarına katkısı kaldırılacak. Bu işlem geri alınamaz.',
    [{text:'İptal',style:'cancel'},{text:'Sil',style:'destructive',icon:'trash-can-outline',onPress:()=>remove([id])}],
    { icon: 'trash-can-outline', eyebrow: 'ANTRENMANI SİL' });
  const importOld = () => alert('Eski geçmiş sana mı ait?',
    'Önceki sürüm geçmişe hesap kimliği eklemiyordu. Yalnızca bu cihazdaki eski kayıtlar sana aitse aktar. Orijinal kopya korunur.',
    [{text:'Vazgeç',style:'cancel'},{text:'Bana ait, aktar',onPress:async()=>{
      try { await importLegacyHistory(user.uid); void retrySync(); } catch(e) { alert('Aktarılamadı',e.message, undefined, { icon: 'cloud-alert' }); }
    }}], { icon: 'history', eyebrow: 'ESKİ GEÇMİŞ' });

  // YENİ: Kategori çubuğuna basıldığında açıp kapatan fonksiyon
  const toggleCategory = (categoryId) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  // Kategori içindeki tek bir antrenman kaydını çizen fonksiyon
  const renderRecordCard = (item, categoryObj) => {
    const hasRecords = item.weights && Object.keys(item.weights).some(k => item.weights[k] !== '');
    // Bitiş ekranındaki "Günün Rekorları": setlerdeki en yüksek ağırlıktan farklı girilen değerler
    // set listesinin altında ayrıca gösterilir (aynıysa tekrar yazılmaz).
    const setMaxOf = name => Math.max(0, ...(item.sets || []).filter(set => set.name === name).map(set => Number(set.weight) || 0));
    const dayRecords = item.sets?.length && hasRecords
      ? Object.entries(item.weights).filter(([name, value]) => value !== '' && Number(value) > 0 && !name.toLowerCase().includes('mk-') && Number(value) !== setMaxOf(name))
      : [];
    // Set satırının değeri: raunt süresi, mesafe ("30 m") veya tekrar; ağırlık varsa yanında.
    const setValue = set => {
      const kg = set.weight ? ` × ${set.weight} kg` : '';
      if (set.type === 'round') return `${set.seconds} sn`;
      if (set.meters) return `${set.meters} m${kg}`;
      return `${set.reps} tekrar${kg}`;
    };

    return (
      <Animated.View key={item.id} style={styles.recordCard} layout={listLayout} exiting={revealOut}>
        <View style={styles.recordHeader}>
          <Text style={styles.recordDate}>{formatDate(item.date)}</Text>
          
          <View style={styles.recordHeaderRight}>
            <View style={styles.durationPill}>
              <MaterialCommunityIcons name="timer-outline" size={14} color={colors.text} />
              <Text style={styles.durationText}>{Math.ceil(item.duration / 60)} dk</Text>
            </View>
            <Pressable onPress={() => deleteSingleWorkout(item.id)} accessibilityRole="button" accessibilityLabel={`${formatDate(item.date)} tarihli antrenmanı sil`} hitSlop={8} style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.5 }]}>
              <MaterialCommunityIcons name="delete-outline" size={20} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        {!!item.sets?.length && <View style={styles.recordsBox}>
          {item.sets.map((set, index) => <View key={index} style={styles.recordRow}>
            <Text style={[styles.recordName, { flex: 1 }]}>{set.name} · {set.set}. {set.type === 'round' ? 'raunt' : 'set'}</Text>
            <Text style={styles.recordWeight}>{setValue(set)}</Text>
          </View>)}
          {dayRecords.map(([name, value]) => <View key={`day-${name}`} style={styles.recordRow}>
            <Text style={[styles.recordName, { flex: 1 }]} numberOfLines={1}>{name} · günün rekoru</Text>
            <Text style={styles.recordWeight}>{value} kg</Text>
          </View>)}
        </View>}
        {!item.sets?.length && hasRecords && (
          <View style={styles.recordsBox}>
            {Object.keys(item.weights).map(exId => {
              const weightVal = item.weights[exId];
              if (!weightVal) return null;
              
              // Yeni sistemde 'exId' doğrudan hareketin adıdır (Örn: "Deadlift" veya "Bench Press")
              // Ancak hala eski "mk-" verileri varsa, onları gizlemek için küçük bir kontrol ekliyoruz:
              if (exId.toLowerCase().includes('mk-')) return null;

              return (
                <View key={exId} style={styles.recordRow}>
                  <Text style={styles.recordName} numberOfLines={1}>{exId.toUpperCase()}</Text>
                  <Text style={styles.recordWeight}>{weightVal} kg</Text>
                </View>
              );
            })}
          </View>
        )}
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>İstatistikler</Text>
        {history.length > 0 && (
          <Pressable onPress={clearAllHistory} accessibilityRole="button" accessibilityLabel="Tüm antrenman geçmişini sil" hitSlop={8} style={({ pressed }) => [pressed && { opacity: 0.6 }]}>
            <MaterialCommunityIcons name="trash-can-outline" size={26} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {account?.legacyHistoryAvailable && <Pressable onPress={importOld} style={{ padding: 16 }}><Text style={{color:colors.red}}>Eski cihaz geçmişini hesabıma aktar</Text></Pressable>}
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}>
          <MaterialCommunityIcons name="check-decagram" size={28} color={colors.red} />
          <Text style={styles.summaryValue}>{history.length}</Text>
          <Text style={styles.summaryLabel}>Antrenman</Text>
        </View>
        <View style={styles.summaryBox}>
          <MaterialCommunityIcons name="clock-fast" size={28} color={colors.red} />
          <Text style={styles.summaryValue}>{formatDuration(totalTime)}</Text>
          <Text style={styles.summaryLabel}>Toplam Efor</Text>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false}
      >
        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-text-off-outline" size={64} color={colors.border} />
            <Text style={styles.emptyText}>Henüz kaydedilmiş bir antrenmanın yok. İlk rekorunu kırmak için ringe çık.</Text>
          </View>
        ) : (
          categories.map(category => {
            // O kategoriye ait olan antrenmanları filtrele
            const categoryHistory = history.filter(h => h.categoryId === category.id);
            const isExpanded = expandedCategories[category.id];
            
            // Eğer bu kategoride hiç antrenman yapılmamışsa kartı gizleyebiliriz
            // (İstersen if satırını silip "0 Kayıt" olarak da gösterebilirsin)
            if (categoryHistory.length === 0) return null;

            return (
              <Animated.View key={category.id} style={styles.categorySection} layout={listLayout} exiting={revealOut}>
                {/* AÇILIR-KAPANIR KATEGORİ ÇUBUĞU */}
                <Pressable 
                  onPress={() => toggleCategory(category.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: !!isExpanded }}
                  style={({ pressed }) => [
                    styles.accordionHeader,
                    isExpanded && styles.accordionHeaderActive,
                    pressed && { opacity: 0.9 }
                  ]}
                >
                  <View style={styles.accordionIconWrap}>
                    <MaterialCommunityIcons name={category.icon} size={22} color={isExpanded ? '#FFF' : colors.red} />
                  </View>
                  <View style={styles.accordionTitleWrap}>
                    <Text style={[styles.accordionTitle, isExpanded && { color: '#FFF' }]}>{category.title}</Text>
                    <Text style={[styles.accordionSubtitle, isExpanded && { color: 'rgba(255,255,255,0.7)' }]}>
                      {categoryHistory.length} Antrenman
                    </Text>
                  </View>
                  <MaterialCommunityIcons 
                    name={isExpanded ? "chevron-up" : "chevron-down"} 
                    size={24} 
                    color={isExpanded ? '#FFF' : colors.muted} 
                  />
                </Pressable>

                {/* İÇERİK: O KATEGORİDEKİ ANTRENMANLAR */}
                {isExpanded && (
                  <Animated.View style={styles.accordionContent} entering={revealIn} exiting={revealOut}>
                    {categoryHistory.map(item => renderRecordCard(item, category))}
                  </Animated.View>
                )}
              </Animated.View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, paddingBottom: spacing.sm },
  title: { ...typography.display, fontSize: 32, color: colors.text },
  
  summaryRow: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.md, marginBottom: spacing.lg },
  summaryBox: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border, ...shadows.card },
  summaryValue: { ...typography.display, fontSize: 24, color: colors.text, marginTop: spacing.sm },
  summaryLabel: { ...typography.body, fontSize: 13, color: colors.muted, fontWeight: 'bold' },

  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl * 2 },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, marginTop: spacing.xl },
  emptyText: { ...typography.body, color: colors.muted, textAlign: 'center', marginTop: spacing.md },

  // AKORDEON STİLLERİ
  categorySection: { marginBottom: spacing.md },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, ...shadows.card },
  accordionHeaderActive: { backgroundColor: colors.red, borderColor: colors.redDark },
  accordionIconWrap: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  accordionTitleWrap: { flex: 1 },
  accordionTitle: { ...typography.title, fontSize: 16, color: colors.text },
  accordionSubtitle: { ...typography.body, fontSize: 12, color: colors.muted },
  
  accordionContent: { paddingLeft: spacing.md, paddingTop: spacing.sm },

  // İÇ KART STİLLERİ
  recordCard: { backgroundColor: colors.surface, borderLeftWidth: 3, borderLeftColor: colors.red, borderRadius: radius.sm, padding: spacing.md, marginTop: spacing.sm, borderWidth: 1, borderColor: colors.border },
  recordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recordHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  recordDate: { ...typography.title, fontSize: 15, color: colors.text },
  
  durationPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceRaised, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  durationText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  deleteBtn: { padding: 2 },

  recordsBox: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  recordRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 2 },
  recordName: { flex: 1, color: colors.text, fontSize: 13, opacity: 0.9, paddingRight: spacing.sm },
  recordWeight: { color: colors.red, fontSize: 14, fontWeight: 'bold' },
});
