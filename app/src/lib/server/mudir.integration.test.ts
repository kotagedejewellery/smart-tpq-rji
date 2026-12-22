import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createMudir, currentMudir, deleteMudir, listMudir, signaturePlace, updateMudir, updateSignaturePlace } from './mudir';
import { listAudit } from './audit';

const day = (iso: string, add: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + add * 86400000).toISOString().slice(0, 10);

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('mudir on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  // Mudir is one record for the whole TPQ: each test starts after every term already stored, far in the future.
  async function setup() {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-guru`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const last = (await db.query(`select greatest(coalesce(max(starts_on), '2200-01-01'), '2200-01-01')::text as d from mudir`)).rows[0].d;
    return { id, admin, teacher, guardian, start: day(last, 10) };
  }

  it('records the mudir for admins only and shows everyone the name, never the phone', async () => {
    const { id, admin, teacher, guardian, start } = await setup();
    const input = { name: `${id} Widodo S.E.I., M.E`, phone: '0852 2768 3832', startsOn: start };
    await expect(createMudir(db, teacher, input)).rejects.toMatchObject({ status: 403 });
    await expect(createMudir(db, admin, { ...input, name: ' ' })).rejects.toMatchObject({ status: 400 });
    await expect(createMudir(db, admin, { ...input, phone: 'abc' })).rejects.toMatchObject({ status: 400 });
    const created = await createMudir(db, admin, input);
    expect(created).toMatchObject({ name: input.name, phone: '0852 2768 3832', startsOn: start, endsOn: null });
    expect((await listMudir(db, admin))[0]).toMatchObject({ id: created.id, name: input.name, phone: '0852 2768 3832', startsOn: start, endsOn: null });
    await expect(listMudir(db, guardian)).rejects.toMatchObject({ status: 403 });
    for (const user of [admin, teacher, guardian]) expect(await currentMudir(db, user, start)).toEqual({ name: input.name });
    expect(await currentMudir(db, guardian, day(start, -1))).not.toEqual({ name: input.name });
    await expect(currentMudir(db, 'no-such-user', start)).rejects.toMatchObject({ status: 403 });
    const audit = await db.query('select action from mudir_audit where mudir_id = $1', [created.id]);
    expect(audit.rows.map(r => r.action)).toEqual(['mudir_created']);
  });

  it('keeps optional biodata for admins, refuses invalid values, and never wipes fields a client did not send', async () => {
    const { id, admin, start } = await setup();
    const bio = { gender: 'L', birthPlace: 'Purworejo', birthDate: '1975-04-12', address: 'Jl. Kenanga 3, Yogyakarta', education: 'S2 Ekonomi Syariah' };
    await expect(createMudir(db, admin, { name: `${id} Bio`, startsOn: start, gender: 'X' })).rejects.toMatchObject({ status: 400 });
    await expect(createMudir(db, admin, { name: `${id} Bio`, startsOn: start, birthDate: '1975-02-30' })).rejects.toMatchObject({ status: 400 });
    await expect(createMudir(db, admin, { name: `${id} Bio`, startsOn: start, address: 'x'.repeat(301) })).rejects.toMatchObject({ status: 400 });
    const created = await createMudir(db, admin, { name: `${id} Bio`, startsOn: start, ...bio });
    expect(created).toMatchObject(bio);
    expect((await listMudir(db, admin)).find(m => m.id === created.id)).toMatchObject(bio);
    // A correction that leaves out the biodata keeps it; an empty value clears one field.
    await updateMudir(db, admin, created.id, { name: `${id} Bio`, startsOn: start });
    expect((await listMudir(db, admin)).find(m => m.id === created.id)).toMatchObject(bio);
    await updateMudir(db, admin, created.id, { name: `${id} Bio`, startsOn: start, education: '' });
    expect((await listMudir(db, admin)).find(m => m.id === created.id)).toMatchObject({ ...bio, education: null });
    const audit = await db.query(`select after_data from mudir_audit where mudir_id = $1 and action = 'mudir_updated' order by created_at`, [created.id]);
    expect(audit.rows.at(-1).after_data).toMatchObject({ birthPlace: 'Purworejo', education: null });
  });

  it('closes the previous term the day before a new mudir starts, and keeps the history', async () => {
    const { id, admin, guardian, start } = await setup();
    const first = await createMudir(db, admin, { name: `${id} Pertama`, phone: '', startsOn: start });
    await expect(createMudir(db, admin, { name: `${id} Kedua`, startsOn: start })).rejects.toMatchObject({ status: 400 });
    const next = day(start, 30);
    const second = await createMudir(db, admin, { name: `${id} Kedua`, startsOn: next });
    const list = await listMudir(db, admin);
    expect(list.slice(0, 2).map(m => [m.id, m.startsOn, m.endsOn])).toEqual([[second.id, next, null], [first.id, start, day(next, -1)]]);
    expect(list[1].phone).toBeNull();
    expect(await currentMudir(db, guardian, day(next, -1))).toEqual({ name: `${id} Pertama` });
    expect(await currentMudir(db, guardian, next)).toEqual({ name: `${id} Kedua` });
  });

  it('corrects a term within its neighbours, and deletes only the latest one, reopening the previous', async () => {
    const { id, admin, teacher, start } = await setup();
    const first = await createMudir(db, admin, { name: `${id} Pertama`, startsOn: start });
    const second = await createMudir(db, admin, { name: `${id} Kedua`, startsOn: day(start, 30) });
    await expect(updateMudir(db, teacher, second.id, { name: 'x', startsOn: day(start, 30) })).rejects.toMatchObject({ status: 403 });
    // A start on or before the previous term's start is refused.
    await expect(updateMudir(db, admin, second.id, { name: `${id} Kedua`, startsOn: start })).rejects.toMatchObject({ status: 400 });
    await updateMudir(db, admin, second.id, { name: `${id} Kedua, S.Pd`, phone: '081200000000', startsOn: day(start, 20) });
    let list = await listMudir(db, admin);
    expect(list.slice(0, 2).map(m => [m.name, m.startsOn, m.endsOn])).toEqual([[`${id} Kedua, S.Pd`, day(start, 20), null], [`${id} Pertama`, start, day(start, 19)]]);
    // The earlier term cannot move past the next one.
    await expect(updateMudir(db, admin, first.id, { name: `${id} Pertama`, startsOn: day(start, 20) })).rejects.toMatchObject({ status: 400 });
    await expect(deleteMudir(db, admin, first.id)).rejects.toMatchObject({ status: 409 });
    await deleteMudir(db, admin, second.id);
    list = await listMudir(db, admin);
    expect(list[0]).toMatchObject({ id: first.id, endsOn: null });
    await expect(deleteMudir(db, admin, second.id)).rejects.toMatchObject({ status: 404 });
    const audit = await db.query('select action from mudir_audit where mudir_id = $1 order by created_at', [second.id]);
    expect(audit.rows.map(r => r.action)).toEqual(['mudir_created', 'mudir_updated', 'mudir_deleted']);
  });

  it('keeps the place written before the date on printed documents, changed by admins only and audited', async () => {
    const { id, admin, teacher } = await setup();
    const before = await signaturePlace(db);
    await expect(updateSignaturePlace(db, teacher, { place: 'Sleman' })).rejects.toMatchObject({ status: 403 });
    await expect(updateSignaturePlace(db, admin, { place: '  ' })).rejects.toMatchObject({ status: 400 });
    expect(await updateSignaturePlace(db, admin, { place: `  ${id} Yogyakarta ` })).toEqual({ place: `${id} Yogyakarta` });
    expect(await signaturePlace(db)).toBe(`${id} Yogyakarta`);
    const audited = (await listAudit(db, admin, 0, { category: 'mudir', actor: admin })).items;
    expect(audited.some((row: { target: string }) => row.target === `Tempat penandatanganan: ${id} Yogyakarta`)).toBe(true);
    await updateSignaturePlace(db, admin, { place: before || 'Yogyakarta' });
  });
});
