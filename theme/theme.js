// theme/theme.js
// Renk paletleri (koyu ve açık) ve ortak tasarım değerleri: boşluklar, köşe yuvarlaklığı, gölge, yazı stilleri.
import { Platform } from 'react-native';
// Koyu tema renkleri.
export const darkColors = {
  background: '#121214', surface: '#1B1B1F', surfaceRaised: '#25252B', border: '#2F2F36',
  red: '#E63946', redDark: '#7A1620', text: '#F5F3EE', muted: '#9A9AA3',
};

// Açık tema renkleri.
export const lightColors = {
  background: '#F2F2F7', surface: '#FFFFFF', surfaceRaised: '#E5E5EA', border: '#C6C6C8',
  red: '#D90429', redDark: '#8D0801', text: '#1C1C1E', muted: '#636366',
};

// Ortak boşluk, köşe ve gölge değerleri.
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 14, pill: 999 };
export const shadows = { card: Platform.OS === 'android' ? {} : { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 5 } };

// Ortak yazı stilleri.
export const typography = {
  display: { fontSize: 34, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  title: { fontSize: 20, fontWeight: '800' },
  body: { fontSize: 15, lineHeight: 22 },
};

// Varsayılan renkler (koyu tema).
export const colors = darkColors;