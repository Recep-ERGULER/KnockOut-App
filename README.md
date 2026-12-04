# Knockout (Boks S&C)

## Overview (English)

Knockout is a mobile app for planning and logging boxing and strength & conditioning workouts, built with Expo SDK 58, React Native and Expo Router.

**Key features**

- Ready-made training programs and workout logging
- Offline-first: records are saved on the device first (SQLite on Android/iOS, AsyncStorage on web) and synced to Firestore through a queue when the connection returns
- Pending changes are shown in the settings screen, with a *Sync now* option
- Optional public leaderboard for personal records
- Firestore security rules ensure each user can access only their own data
- Lint and tests run automatically with GitHub Actions

**Tech stack:** JavaScript, React Native, Expo, Expo Router, Firebase (Authentication, Firestore), SQLite

**Getting started:** run `npm install`, copy `.env.example` to `.env` and fill in your Firebase web app config, then run `npx expo start`. More details are below in Turkish.

**License:** all rights reserved (see `LICENSE`).

---

*The full documentation below is in Turkish.*

Boks ve kuvvet antrenmanı takip uygulaması. Expo SDK 58, React Native 0.88 ve Expo Router ile yazıldı. Uygulama kodu JavaScript'tir (`.js`); tipler JSDoc ile belgelenir.

## Başlatma

```bash
npm install
cp .env.example .env   # Windows: copy .env.example .env  — ardından değerleri doldur
npx expo start
```

Firebase web ayarları kodda değil, `.env` dosyasındadır (`EXPO_PUBLIC_FIREBASE_*`). `.env` Git'e eklenmez. Değerler Firebase Console → Proje ayarları → Web uygulaması bölümündedir.

EAS ile bulutta derlerken `.env` yüklenmez; aynı değişkenleri EAS'a bir kez ekle:

```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_FIREBASE_API_KEY --value <değer> --environment production --environment preview --environment development --visibility plaintext
```

Diğer beş `EXPO_PUBLIC_FIREBASE_*` değişkeni için de aynısını yap.

Expo Go ile açabilir ya da development build kullanabilirsin. Uzak bildirimler Android'de Expo Go'da çalışmaz; uygulama şu an bildirim kurmuyor.

## Kontroller

```bash
npm run lint   # expo lint
npm test       # yerel kayıt, senkronizasyon ve antrenman ekranı testleri
```

`typescript` paketi yalnızca araç bağımlılığı olarak durur: ESLint'in Expo yapılandırması onu eş bağımlılık olarak ister, testler de JSX'i onunla dönüştürür. Projede `.ts`/`.tsx` dosyası ve `tsconfig.json` yoktur.

GitHub'a her gönderimde ve pull request'te `.github/workflows/ci.yml` aynı iki kontrolü otomatik çalıştırır.

## Klasörler

- `src/app/` Expo Router ekranları. Her dosya bir rota, `_layout.js` gezinmeyi tanımlar. Rota dosyaları `screens/` içindeki ekranları açar.
- `screens/` ekran bileşenleri.
- `components/` ortak bileşenler; `AccountProvider.js` oturum, yerel hesap ve senkronizasyon durumunu sağlar.
- `services/` yerel kayıt (`localStore.js`, `persistence*.js`), Firestore senkronizasyonu (`sync.js`), antrenman hesapları (`workoutLogic.js`) ve veri modeli (`models.js`).
- `data/workouts.js` hazır programlar. `utils/` doğrulama ve sıralama yardımcıları.
- `firestore.rules` Firestore güvenlik kuralları. Yayımlama adımları: `docs/firestore-setup.md`.
- `docs/offline-and-rollback.md` çevrimdışı çalışma ve geri dönüş notları.

## Veri ve senkronizasyon

Kayıtlar önce cihaza yazılır (Android/iOS: SQLite, web: AsyncStorage) ve bir aktarım kuyruğuyla Firestore'a gönderilir. Ayarlar ekranı bekleyen değişiklikleri gösterir; **Şimdi eşitle** aktarımı hemen dener.

## Derleme

EAS ile derlenir: `npx eas-cli@latest build --profile development` (bkz. `eas.json`). `ios/` ve `android/` klasörleri elle düzenlenmez.

## Lisans

Tüm hakları saklıdır. Ayrıntılar için `LICENSE` dosyasına bak.
