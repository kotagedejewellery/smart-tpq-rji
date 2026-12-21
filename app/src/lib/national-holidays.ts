// Hari libur nasional and cuti bersama from the SKB 3 Menteri, as published by Kemensetneg. The admin reviews them as
// suggestions in menu Semester; nothing here applies by itself. Add the next year once its SKB is out (usually September).
// When an SKB is revised, edit its days here: kept days that no longer match are flagged by skbChange, and the new
// dates are offered as suggestions again.
// 2026: SKB Nomor 1497 Tahun 2025, Nomor 2 Tahun 2025, Nomor 5 Tahun 2025 (17 libur nasional, 8 cuti bersama).
//   https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026
// 2027: SKB Nomor 1205 Tahun 2026, Nomor 3 Tahun 2026, Nomor 2 Tahun 2026 (18 libur nasional, 8 cuti bersama).
//   https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027/
export type HolidayKind = 'nasional' | 'cuti' | 'tpq';
export const holidayKinds: Record<HolidayKind, string> = { nasional: 'Libur nasional', cuti: 'Cuti bersama', tpq: 'Libur TPQ' };

type Day = { date: string; name: string; kind: Exclude<HolidayKind, 'tpq'> };
const n = (date: string, name: string): Day => ({ date, name, kind: 'nasional' });
const c = (date: string, name: string): Day => ({ date, name, kind: 'cuti' });

export const nationalHolidays: readonly Day[] = [
  n('2026-01-01', 'Tahun Baru 2026 Masehi'),
  n('2026-01-16', 'Isra Mikraj Nabi Muhammad saw.'),
  c('2026-02-16', 'Tahun Baru Imlek 2577 Kongzili'),
  n('2026-02-17', 'Tahun Baru Imlek 2577 Kongzili'),
  c('2026-03-18', 'Hari Suci Nyepi (Tahun Baru Saka 1948)'),
  n('2026-03-19', 'Hari Suci Nyepi (Tahun Baru Saka 1948)'),
  c('2026-03-20', 'Idulfitri 1447 H'),
  n('2026-03-21', 'Idulfitri 1447 H'),
  n('2026-03-22', 'Idulfitri 1447 H'),
  c('2026-03-23', 'Idulfitri 1447 H'),
  c('2026-03-24', 'Idulfitri 1447 H'),
  n('2026-04-03', 'Wafat Yesus Kristus'),
  n('2026-04-05', 'Kebangkitan Yesus Kristus (Paskah)'),
  n('2026-05-01', 'Hari Buruh Internasional'),
  n('2026-05-14', 'Kenaikan Yesus Kristus'),
  c('2026-05-15', 'Kenaikan Yesus Kristus'),
  n('2026-05-27', 'Iduladha 1447 H'),
  c('2026-05-28', 'Iduladha 1447 H'),
  n('2026-05-31', 'Hari Raya Waisak 2570 BE'),
  n('2026-06-01', 'Hari Lahir Pancasila'),
  n('2026-06-16', '1 Muharam Tahun Baru Islam 1448 H'),
  n('2026-08-17', 'Proklamasi Kemerdekaan'),
  n('2026-08-25', 'Maulid Nabi Muhammad saw.'),
  c('2026-12-24', 'Kelahiran Yesus Kristus'),
  n('2026-12-25', 'Kelahiran Yesus Kristus'),

  n('2027-01-01', 'Tahun Baru 2027 Masehi'),
  n('2027-01-05', 'Isra Mikraj Nabi Muhammad saw.'),
  c('2027-02-05', 'Tahun Baru Imlek 2578 Kongzili'),
  n('2027-02-06', 'Tahun Baru Imlek 2578 Kongzili'),
  n('2027-03-08', 'Hari Suci Nyepi (Tahun Baru Saka 1949)'),
  c('2027-03-09', 'Idulfitri 1448 H'),
  n('2027-03-10', 'Idulfitri 1448 H'),
  n('2027-03-11', 'Idulfitri 1448 H'),
  c('2027-03-12', 'Idulfitri 1448 H'),
  c('2027-03-15', 'Idulfitri 1448 H'),
  c('2027-03-25', 'Wafat Yesus Kristus'),
  n('2027-03-26', 'Wafat Yesus Kristus'),
  n('2027-03-28', 'Kebangkitan Yesus Kristus (Paskah)'),
  n('2027-05-01', 'Hari Buruh Internasional'),
  n('2027-05-06', 'Kenaikan Yesus Kristus'),
  n('2027-05-17', 'Iduladha 1448 H'),
  c('2027-05-18', 'Iduladha 1448 H'),
  c('2027-05-19', 'Hari Raya Waisak 2571 BE'),
  n('2027-05-20', 'Hari Raya Waisak 2571 BE'),
  n('2027-06-01', 'Hari Lahir Pancasila'),
  n('2027-06-06', '1 Muharam Tahun Baru Islam 1449 H'),
  n('2027-08-15', 'Maulid Nabi Muhammad saw.'),
  n('2027-08-17', 'Proklamasi Kemerdekaan'),
  c('2027-12-24', 'Kelahiran Yesus Kristus'),
  n('2027-12-25', 'Kelahiran Yesus Kristus'),
  n('2027-12-26', 'Isra Mikraj Nabi Muhammad saw.')
];

export const nationalHolidayYears = [...new Set(nationalHolidays.map(day => Number(day.date.slice(0, 4))))];

const nextDay = (date: string) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const joinWords = (items: string[]) => items.length < 3 ? items.join(' dan ') : `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`;
/** "25 Maret 2026", or "25 dan 26 Maret 2026" for days of one month. */
function datesText(dates: string[]) {
  const groups: { month: string; days: string[] }[] = [];
  for (const date of dates) {
    const month = `${monthNames[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
    const last = groups[groups.length - 1];
    if (last?.month === month) last.days.push(String(Number(date.slice(8))));
    else groups.push({ month, days: [String(Number(date.slice(8)))] });
  }
  return joinWords(groups.map(group => `${joinWords(group.days)} ${group.month}`));
}

/**
 * Why a kept libur nasional or cuti bersama no longer matches the SKB list in this app (the SKB was revised after the
 * admin saved it), or null. Libur TPQ and years without an SKB list are never flagged. The admin keeps a deliberate
 * difference by changing its kind to Libur TPQ.
 */
export function skbChange(holiday: { startsOn: string; endsOn: string; kind: HolidayKind }): string | null {
  if (holiday.kind === 'tpq') return null;
  const byDate = new Map(nationalHolidays.map(day => [day.date, day]));
  const missing: string[] = [], otherKind: string[] = [];
  for (let date = holiday.startsOn; date <= holiday.endsOn; date = nextDay(date)) {
    if (!nationalHolidayYears.includes(Number(date.slice(0, 4)))) continue;
    const day = byDate.get(date);
    if (!day) missing.push(date);
    else if (day.kind !== holiday.kind) otherKind.push(date);
  }
  if (missing.length) return `${datesText(missing)} tidak ada di daftar SKB terbaru.`;
  if (otherKind.length) return `SKB terbaru mencatat ${datesText(otherKind)} sebagai ${holidayKinds[holiday.kind === 'nasional' ? 'cuti' : 'nasional'].toLowerCase()}.`;
  return null;
}

/** The SKB days from startsOn to endsOn, with back-to-back days of the same name and kind joined into one range. */
export function nationalHolidayRanges(startsOn: string, endsOn: string) {
  const ranges: { startsOn: string; endsOn: string; name: string; kind: Day['kind'] }[] = [];
  for (const day of nationalHolidays) {
    if (day.date < startsOn || day.date > endsOn) continue;
    const last = ranges[ranges.length - 1];
    if (last && last.name === day.name && last.kind === day.kind && nextDay(last.endsOn) === day.date) last.endsOn = day.date;
    else ranges.push({ startsOn: day.date, endsOn: day.date, name: day.name, kind: day.kind });
  }
  return ranges;
}
