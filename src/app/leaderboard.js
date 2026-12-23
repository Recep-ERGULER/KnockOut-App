// src/app/leaderboard.js
// Rota dosyası: bu adres açılınca screens/LeaderboardScreen.js ekranını gösterir (liderlik tablosu).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/LeaderboardScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
