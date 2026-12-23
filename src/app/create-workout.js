// src/app/create-workout.js
// Rota dosyası: bu adres açılınca screens/CreateWorkoutScreen.js ekranını gösterir (kişisel program oluşturma).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/CreateWorkoutScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
