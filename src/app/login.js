// src/app/login.js
// Rota dosyası: bu adres açılınca screens/LoginScreen.js ekranını gösterir (e-posta ile giriş ve kayıt).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/LoginScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
