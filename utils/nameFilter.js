// utils/nameFilter.js
// Görünen adlar liderlik tablosunda başkalarına gösterilir. Açıkça hakaret veya küfür içeren
// adları engeller. Kusursuz değildir; kaçanlar için tabloda "Bildir" ve "Engelle" vardır.

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const PLAIN = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

// Kelimenin tamamı bu ise engellenir (kısa olanlar; başka kelimelerin içinde geçebilir).
const EXACT = ['amk', 'aq', 'oc', 'pic', 'sik', 'ibne', 'pust', 'dick', 'sex', 'mk'];
// Türkçe harfiyle yazıldığında engellenir ("got" İngilizcede masum bir kelime).
const EXACT_TR = ['göt'];
// Kelime bununla başlıyorsa engellenir.
const PREFIX = ['siktir', 'sikis', 'sikerim', 'sikik', 'sikim', 'yarrak', 'yarak', 'dalyarak', 'orospu', 'amcik', 'kahpe',
  'pezevenk', 'gavat', 'yavsak', 'serefsiz', 'kaltak', 'surtuk', 'tasak', 'ibnelik', 'fuck', 'shit', 'bitch', 'cunt',
  'pussy', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'asshole', 'bastard', 'porn', 'hitler', 'nazi'];
// Boşluk veya işaretle bölünse bile ("o r o s p u") yakalanacak kadar belirgin olanlar.
const ANYWHERE = ['orospu', 'yarrak', 'amcik', 'aminakoy', 'aminako', 'pezevenk', 'siktir', 'fuck', 'nigger', 'faggot'];

/** Küçük harf, Türkçe karakterler sadeleşmiş, rakam/işaret hileleri çözülmüş metin. @param {string} text */
function normalize(text) {
  return text.toLocaleLowerCase('tr-TR').split('')
    .map(ch => PLAIN[ch] ?? LEET[ch] ?? ch).join('')
    .replace(/(.)\1{2,}/g, '$1$1');
}

/** @param {unknown} value @returns {boolean} true: ad uygunsuz */
export function isOffensiveName(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  if (value.toLocaleLowerCase('tr-TR').split(/[^a-zçğıöşü]+/).some(w => EXACT_TR.includes(w))) return true;
  const text = normalize(value);
  const words = text.split(/[^a-z]+/).filter(Boolean).map(w => w.replace(/(.)\1+/g, '$1$1'));
  if (words.some(w => EXACT.includes(w) || EXACT.includes(w.replace(/(.)\1+/g, '$1')))) return true;
  if (words.some(w => PREFIX.some(p => w.startsWith(p) || w.replace(/(.)\1+/g, '$1').startsWith(p)))) return true;
  const joined = text.replace(/[^a-z]/g, '');
  return ANYWHERE.some(p => joined.includes(p) || joined.replace(/(.)\1+/g, '$1').includes(p));
}
