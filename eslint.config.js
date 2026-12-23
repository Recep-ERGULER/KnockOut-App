// eslint.config.js
// ESLint ayarları: kod stilini ve olası hataları kontrol eder (npm run lint). Expo'nun hazır kurallarını kullanır.
// Kaynak: https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/**', '.expo/**', 'node_modules/**'],
  },
]);
