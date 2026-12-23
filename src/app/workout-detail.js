// src/app/workout-detail.js
// Rota dosyası: bu adres açılınca screens/WorkoutDetailScreen.js ekranını gösterir (program detayı).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/WorkoutDetailScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
