export const MAX_WEIGHT_KG = 600;

export const WEIGHT_HINT =
  'En fazla 3 rakam, 0–600 kg (tam sayı).';

// Boş bırakılabilen alanlarda silme işlemine izin verir.
export function isValidWeight(value, { required = false } = {}) {
  if (typeof value !== 'string') return false;

  if (value === '') return !required;

  return (
    /^[0-9]{1,3}$/.test(value) &&
    Number(value) <= MAX_WEIGHT_KG
  );
}

// Hatalı girişte önceki geçerli değeri korur.
export function acceptWeightInput(previous, next) {
  return isValidWeight(next) ? next : previous;
}