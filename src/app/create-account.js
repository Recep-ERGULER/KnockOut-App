// src/app/create-account.js
// Rota dosyası: bu adres açılınca screens/CreateAccountScreen.js ekranını gösterir (misafir hesabı kalıcı hesaba çevirme, modal olarak açılır).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/CreateAccountScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
