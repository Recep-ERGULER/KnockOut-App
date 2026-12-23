// src/app/(tabs)/settings.js
// Rota dosyası: bu adres açılınca screens/SettingsScreen.js ekranını gösterir (Ayarlar sekmesi).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../../components/ScreenRoute';
import Screen from '../../../screens/SettingsScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
