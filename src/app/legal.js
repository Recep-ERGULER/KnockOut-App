// src/app/legal.js
// Rota dosyası: bu adres açılınca screens/LegalScreen.js ekranını gösterir (gizlilik politikası ve kullanım koşulları).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/LegalScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
