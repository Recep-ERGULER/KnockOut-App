// utils/weightValidation.js
// Ağırlık (kg) girişi kontrolü: en fazla 3 rakam, 0–600 kg arası tam sayı.
export const MAX_WEIGHT_KG = 600;
export const WEIGHT_HINT ='En fazla 3 rakam, 0–600 kg (tam sayı).';

// Değer geçerli bir ağırlık mı? required true ise boş değer kabul edilmez.
export function isValidWeight(value, { required = false } = {}) {
  if (typeof value !== 'string') return false;

  if (value === '') return !required;

  return (/^[0-9]{1,3}$/.test(value) &&Number(value) <= MAX_WEIGHT_KG);
}

// Yazılan yeni değer geçersizse önceki değer korunur (alana harf veya çok büyük sayı yazılamaz).
export function acceptWeightInput(previous, next) {return isValidWeight(next) ? next : previous;}