// src/app/(tabs)/index.js
// Rota dosyası: bu adres açılınca screens/HomeScreen.js ekranını gösterir (Antrenman sekmesi, ana sayfa).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../../components/ScreenRoute';
import Screen from '../../../screens/HomeScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
