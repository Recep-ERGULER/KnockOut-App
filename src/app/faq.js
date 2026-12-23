// src/app/faq.js
// Rota dosyası: bu adres açılınca screens/FAQScreen.js ekranını gösterir (Sıkça Sorulan Sorular).
// ScreenRoute, ekrana navigation ve rota parametrelerini verir.
import ScreenRoute from '../../components/ScreenRoute';
import Screen from '../../screens/FAQScreen';
export default function Route() { return <ScreenRoute screen={Screen} />; }
