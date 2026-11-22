/* Default is inspection only. --apply restores only the recorded change set. */
/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const checkpoint = path.join(root, '.expo/checkpoints/before-offline-2026-10-31');
const hash = file => fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null;
function safe(base, relative) {
  const absolute = path.resolve(base, relative);
  if (!absolute.startsWith(base + path.sep)) throw Error('Workspace dışında yol reddedildi.');
  let cursor = absolute;
  while (cursor !== base) {
    if (fs.existsSync(cursor) && fs.lstatSync(cursor).isSymbolicLink()) throw Error('Bağlantılı dosya yolu reddedildi.');
    cursor = path.dirname(cursor);
  }
  return absolute;
}
function files(directory, prefix = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (!prefix && ['node_modules', '.git', '.expo'].includes(entry.name)) return [];
    if (entry.isSymbolicLink()) throw Error('Bağlantılı dosya bulundu.');
    const relative = path.join(prefix, entry.name);
    return entry.isDirectory() ? files(path.join(directory, entry.name), relative) : [relative];
  });
}
const manifest = JSON.parse(fs.readFileSync(path.join(checkpoint, 'manifest.json'), 'utf8'));
for (const item of manifest.files) {
  if (hash(safe(path.join(checkpoint, 'files'), item.path)) !== item.sha256) throw Error(`Yedek doğrulanamadı: ${item.path}`);
}
if (process.argv.includes('--record')) {
  const originals = new Map(manifest.files.map(item => [item.path, item.sha256]));
  const entries = [...new Set([...originals.keys(), ...files(root)])].map(relative => ({ path: relative, before: originals.get(relative) || null, after: hash(safe(root, relative)) })).filter(item => item.before !== item.after);
  fs.writeFileSync(path.join(checkpoint, 'changes.json'), JSON.stringify(entries, null, 2));
  console.log(`${manifest.files.length} yedek doğrulandı; ${entries.length} değişiklik kaydedildi.`);
} else {
  const entries = JSON.parse(fs.readFileSync(path.join(checkpoint, 'changes.json'), 'utf8'));
  const conflicts = entries.filter(item => { const current = hash(safe(root, item.path)); return current !== item.after && current !== item.before; });
  console.log(`${manifest.files.length} yedek doğrulandı. ${entries.length} dosya geri dönüş kapsamında.`);
  if (conflicts.length) {
    console.log('Sonradan düzenlenen dosyalar var; üzerine yazılmayacak:\n' + conflicts.map(item => item.path).join('\n'));
    process.exitCode = 1;
  } else if (!process.argv.includes('--apply')) {
    console.log('Önizleme tamamlandı. Hiçbir dosya değiştirilmedi. Geri dönmek için aynı komuta --apply ekle.');
  } else {
    const rescue = path.join(root, '.expo/checkpoints', `before-restore-${Date.now()}`);
    // Complete and verify a rescue copy before any source file is changed.
    for (const item of entries) {
      const source = safe(root, item.path);
      if (!fs.existsSync(source)) continue;
      const target = safe(rescue, item.path); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.copyFileSync(source, target);
      if (hash(source) !== hash(target)) throw Error('Geri dönüş öncesi yedek doğrulanamadı.');
    }
    for (const item of entries) {
      const target = safe(root, item.path);
      if (item.before) { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.copyFileSync(safe(path.join(checkpoint, 'files'), item.path), target); }
      else if (fs.existsSync(target)) fs.unlinkSync(target);
    }
    console.log(`Önceki kod geri yüklendi. Son durumun yedeği: ${rescue}\nBağımlılıkları npm ci ile kur; geliştirme sunucusunu yeniden başlat.`);
  }
}
