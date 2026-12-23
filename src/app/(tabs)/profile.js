// src/app/(tabs)/profile.js
// Rota dosyası: bu adres açılınca screens/ProfileScreen.js ekranını gösterir (Profil sekmesi).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../../components/ScreenRoute';
import Screen from '../../../screens/ProfileScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
