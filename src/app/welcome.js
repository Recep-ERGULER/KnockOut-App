// src/app/welcome.js
// Rota dosyası: bu adres açılınca screens/OnboardingScreen.js ekranını gösterir (karşılama ve tanıtım soruları).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/OnboardingScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
