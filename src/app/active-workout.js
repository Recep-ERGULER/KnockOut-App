// src/app/active-workout.js
// Rota dosyası: bu adres açılınca screens/ActiveWorkoutScreen.js ekranını gösterir (canlı antrenman).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/ActiveWorkoutScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
