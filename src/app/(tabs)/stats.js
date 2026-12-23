// src/app/(tabs)/stats.js
// Rota dosyası: bu adres açılınca screens/StatsScreen.js ekranını gösterir (İstatistikler sekmesi).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../../components/ScreenRoute';
import Screen from '../../../screens/StatsScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
