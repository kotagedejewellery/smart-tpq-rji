// Rules for migrations applied automatically on deploy (migrate.mjs --new-only). Anything outside these rules
// stays a manual, reviewed step with a backup, as before.

// Statements that can remove rows, columns or tables, or rewrite stored values. Constraint, default and index
// replacement stays allowed: existing migrations widen check constraints that way.
const risky = new RegExp([
  String.raw`\bdrop\s+(?!(?:constraint|default|not\s+null|index|trigger|function|policy)\b)\w+`,
  String.raw`\btruncate\b`,
  String.raw`\bdelete\s+from\b`,
  String.raw`\bupdate\s+\w+\s+set\b`,
  String.raw`\balter\s+column\s+\w+\s+(?:set\s+data\s+)?type\b`
].join('|'), 'gi');

export function riskyStatements(sql) {
  return [...sql.replace(/--[^\n]*/g, '').matchAll(risky)].map(match => match[0].replace(/\s+/g, ' '));
}

// files: [{ name, sql, checksum }] sorted by name; applied: [{ name, checksum }] from migration_history.
export function planNewMigrations(files, applied) {
  for (const row of applied) {
    const file = files.find(item => item.name === row.name);
    if (!file || file.checksum !== row.checksum) throw new Error(`Migrasi ${row.name} hilang atau berubah; tidak ada migrasi baru dijalankan.`);
  }
  const last = applied.map(row => row.name).sort().at(-1);
  const pending = files.filter(file => !applied.some(row => row.name === file.name));
  for (const file of pending) {
    if (last && file.name < last) throw new Error(`Migrasi ${file.name} bernomor sebelum migrasi terakhir yang diterapkan (${last}); jalankan migrasi manual.`);
    const found = riskyStatements(file.sql);
    if (found.length) throw new Error(`Migrasi ${file.name} berisi perintah yang dapat menghapus atau mengubah data (${found.join(', ')}); jalankan migrasi manual setelah backup.`);
  }
  return pending;
}
