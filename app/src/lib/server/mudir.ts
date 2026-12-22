import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { adminTransaction, MasterError, requiredText, validDate } from './master';
import { parseField } from './student-profile';
import { mudirProfileFields } from '../mudir-profile-fields';

// Mudir (pimpinan TPQ): consecutive terms, one open at a time. A new term closes the previous one the day before it
// starts. Everyone signed in may read the current name; the phone, biodata and the history are for admins only.
const bioColumns = mudirProfileFields.map(f => `${f.column}${f.type === 'date' ? '::text' : ''} as "${f.key}"`).join(', ');
const columns = `id, name, phone, starts_on::text as "startsOn", ends_on::text as "endsOn", ${bioColumns}`;
type Bio = Record<string, string | null>;
type Term = { id: string; name: string; phone: string | null; startsOn: string; endsOn: string | null } & Bio;

// Biodata is optional. A field the client did not send keeps its stored value, so an older client never wipes it.
function parseBio(input: Record<string, unknown>, before?: Bio): Bio {
  return Object.fromEntries(mudirProfileFields.map(f => [f.key, f.key in input ? parseField(f, input[f.key]) as string | null : before?.[f.key] ?? null]));
}
const bioValues = (bio: Bio) => mudirProfileFields.map(f => bio[f.key]);
const bioInsert = mudirProfileFields.map(f => f.column).join(', ');
const bioParams = (from: number) => mudirProfileFields.map((_, i) => `$${i + from}`).join(', ');
const bioSet = (from: number) => mudirProfileFields.map((f, i) => `${f.column} = $${i + from}`).join(', ');

function parse(input: Record<string, unknown>) {
  const name = requiredText(input.name, 'Nama mudir', 150);
  const phone = input.phone === undefined || input.phone === null || (typeof input.phone === 'string' && !input.phone.trim()) ? null
    : requiredText(input.phone, 'No. HP/WA', 20);
  if (phone && !/^\+?[0-9][0-9 ()-]{5,19}$/.test(phone)) throw new MasterError(400, 'No. HP/WA tidak valid.');
  return { name, phone, startsOn: validDate(input.startsOn) };
}
const dayBefore = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);

async function audit(client: PoolClient, actorId: string, mudirId: string, action: string, before: unknown, after: unknown) {
  await client.query('insert into mudir_audit (id, actor_id, mudir_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)',
    [randomUUID(), actorId, mudirId, action, before === null ? null : JSON.stringify(before), after === null ? null : JSON.stringify(after)]);
}
// Every term, newest first, locked so concurrent changes queue behind each other.
async function terms(client: PoolClient): Promise<Term[]> {
  return (await client.query(`select ${columns} from mudir order by starts_on desc for update`)).rows;
}

export async function listMudir(db: Pool, actorId: string) {
  return adminTransaction(db, actorId, async client => (await client.query(`select ${columns} from mudir order by starts_on desc`)).rows as Term[]);
}

// The mudir in office on a date (today by default), for headers, dashboards and printed documents.
export async function currentMudir(db: Pool | PoolClient, actorId: string, date?: string) {
  if (!(await db.query('select 1 from user_role where user_id = $1 and enabled', [actorId])).rowCount) throw new MasterError(403, 'Akses ditolak.');
  return mudirOn(db, date);
}
export async function mudirOn(db: Pool | PoolClient, date?: string): Promise<{ name: string } | null> {
  const found = await db.query(`select name from mudir where starts_on <= coalesce($1::date, current_date)
    and (ends_on is null or ends_on >= coalesce($1::date, current_date)) order by starts_on desc limit 1`, [date ? validDate(date) : null]);
  return found.rows[0] ? { name: found.rows[0].name } : null;
}

export async function createMudir(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const data = { ...parse(input), ...parseBio(input) };
    const [latest] = await terms(client);
    if (latest && data.startsOn <= latest.startsOn) throw new MasterError(400, `Tanggal mulai harus setelah mudir sebelumnya mulai menjabat (${latest.startsOn}).`);
    if (latest) {
      await client.query('update mudir set ends_on = $2, updated_at = current_timestamp where id = $1', [latest.id, dayBefore(data.startsOn)]);
      await audit(client, actorId, latest.id, 'mudir_updated', latest, { ...latest, endsOn: dayBefore(data.startsOn) });
    }
    const id = randomUUID();
    await client.query(`insert into mudir (id, name, phone, starts_on, ${bioInsert}) values ($1,$2,$3,$4, ${bioParams(5)})`,
      [id, data.name, data.phone, data.startsOn, ...bioValues(data)]);
    const created = { id, ...data, endsOn: null };
    await audit(client, actorId, id, 'mudir_created', null, created);
    return created;
  });
}

// Corrects a name, phone or start date; the start stays between the neighbouring terms, whose end follows it.
export async function updateMudir(db: Pool, actorId: string, mudirId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const all = await terms(client);
    const index = all.findIndex(t => t.id === mudirId);
    if (index < 0) throw new MasterError(404, 'Data mudir tidak ditemukan.');
    const before = all[index], newer = all[index - 1], older = all[index + 1];
    const data = { ...parse(input), ...parseBio(input, before) };
    if (older && data.startsOn <= older.startsOn) throw new MasterError(400, `Tanggal mulai harus setelah mudir sebelumnya mulai menjabat (${older.startsOn}).`);
    if (newer && data.startsOn >= newer.startsOn) throw new MasterError(400, `Tanggal mulai harus sebelum mudir berikutnya mulai menjabat (${newer.startsOn}).`);
    if (older && data.startsOn !== before.startsOn) {
      await client.query('update mudir set ends_on = $2, updated_at = current_timestamp where id = $1', [older.id, dayBefore(data.startsOn)]);
      await audit(client, actorId, older.id, 'mudir_updated', older, { ...older, endsOn: dayBefore(data.startsOn) });
    }
    await client.query(`update mudir set name = $2, phone = $3, starts_on = $4, ${bioSet(5)}, updated_at = current_timestamp where id = $1`,
      [mudirId, data.name, data.phone, data.startsOn, ...bioValues(data)]);
    const after = { ...before, ...data };
    await audit(client, actorId, mudirId, 'mudir_updated', before, after);
    return after;
  });
}

// Only the latest term may be removed (a term entered by mistake); the previous one is reopened.
export async function deleteMudir(db: Pool, actorId: string, mudirId: string) {
  return adminTransaction(db, actorId, async client => {
    const all = await terms(client);
    const index = all.findIndex(t => t.id === mudirId);
    if (index < 0) throw new MasterError(404, 'Data mudir tidak ditemukan.');
    if (index > 0) throw new MasterError(409, 'Hanya data mudir terbaru yang dapat dihapus.');
    await client.query('delete from mudir where id = $1', [mudirId]);
    const previous = all[1];
    if (previous) await client.query('update mudir set ends_on = null, updated_at = current_timestamp where id = $1', [previous.id]);
    await audit(client, actorId, mudirId, 'mudir_deleted', all[0], null);
    return { id: mudirId, deleted: true };
  });
}

// The place written before the date above "Mengetahui," on printed documents. Admins change it in menu Mudir;
// print pages read it without a role check of their own (their loads already require a signed-in user).
export async function signaturePlace(db: Pool | PoolClient): Promise<string> {
  return (await db.query('select signature_place from institution_profile where id')).rows[0]?.signature_place ?? '';
}

export async function updateSignaturePlace(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const place = requiredText(input.place, 'Tempat penandatanganan', 60);
    const before = (await client.query('select signature_place from institution_profile where id for update')).rows[0]?.signature_place ?? null;
    await client.query(`insert into institution_profile (id, signature_place, updated_by) values (true, $1, $2)
      on conflict (id) do update set signature_place = excluded.signature_place, updated_by = excluded.updated_by, updated_at = current_timestamp`, [place, actorId]);
    if (before !== place) await client.query('insert into institution_profile_audit (id, actor_id, action, before_data, after_data) values ($1,$2,$3,$4,$5)',
      [randomUUID(), actorId, 'signature_place_updated', before === null ? null : JSON.stringify({ place: before }), JSON.stringify({ place })]);
    return { place };
  });
}
