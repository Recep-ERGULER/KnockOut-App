# Knockout (Boks S&C)

Boks ve kuvvet antrenmanı takip uygulaması. Expo SDK 58, React Native 0.88 ve Expo Router ile yazıldı. Uygulama kodu JavaScript'tir (`.js`); tipler JSDoc ile belgelenir.

## Ekran görüntüleri

| Giriş | Ana sayfa | Programlar | Rütbeler |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/01-giris.jpg" alt="Giriş ekranı: Antrenmanın, cebinde" width="200"> | <img src="docs/screenshots/02-ana-sayfa.jpg" alt="Ana sayfa: haftalık plan ve rütbe kartı" width="200"> | <img src="docs/screenshots/03-programlar.jpg" alt="Hazır antrenman programları" width="200"> | <img src="docs/screenshots/04-rutbeler.jpg" alt="Kaydırmalı rütbe ekranı" width="200"> |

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
- `docs/gizlilik-politikasi.html` ve `docs/kullanim-kosullari.html` mağazalara verilecek yasal metinler (uygulamadaki `data/legal.js` ile aynı içerik).
- `docs/screenshots/` README'deki ekran görüntüleri.

## Veri ve senkronizasyon

Kayıtlar önce cihaza yazılır (Android/iOS: SQLite, web: AsyncStorage) ve bir aktarım kuyruğuyla Firestore'a gönderilir. Ayarlar ekranı bekleyen değişiklikleri gösterir; **Şimdi eşitle** aktarımı hemen dener.

## Derleme

EAS ile derlenir: `npx eas-cli@latest build --profile development` (bkz. `eas.json`). `ios/` ve `android/` klasörleri elle düzenlenmez.

Telefona doğrudan kurulabilen Android paketi (APK) için:

```bash
eas build -p android --profile preview
```

## Lisans

Tüm hakları saklıdır.
