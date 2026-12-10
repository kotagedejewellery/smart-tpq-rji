import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { MasterError } from './master';

// How a hard delete is checked and recorded. Every deletion leaves one record_deletion_audit row holding
// the removed data, including any audit rows that had to go with it because they reference the record.
const kinds = {
  lesson: { category: 'pembelajaran', action: 'lesson_draft_deleted', audit: ['lesson_audit', 'session_id'] },
  report: { category: 'rapor', action: 'report_draft_deleted', audit: ['report_card_audit', 'report_id'] },
  period: { category: 'periode', action: 'period_deleted', audit: ['academic_period_audit', 'period_id'] },
  attendance: { category: 'presensi guru', action: 'teacher_attendance_deleted', audit: null }
} as const;
type Kind = keyof typeof kinds;
type WithAuditTrail = { [K in Kind]: (typeof kinds)[K]['audit'] extends null ? never : K }[Kind];

export function requireCurrentVersion(sent: unknown, stored: number) {
  if (!Number.isInteger(sent) || sent !== stored) throw new MasterError(409, 'Data berubah. Muat ulang sebelum menghapus.');
}

// Teachers may delete only drafts they created; admins any draft. `role` comes from authorizeClass.
export function requireDraftOwner(role: string, actorId: string, createdBy: string) {
  if (role !== 'admin' && createdBy !== actorId) throw new MasterError(403, 'Hanya pembuat draf atau admin yang dapat menghapus draf ini.');
}

// Removes the record's own audit rows (they block the delete through foreign keys) and returns them for the snapshot.
export async function takeAuditTrail(client: PoolClient, kind: WithAuditTrail, recordId: string) {
  const [table, column] = kinds[kind].audit;
  const rows = await client.query(`select id, actor_id as "actorId", action, before_data as "before", after_data as "after", created_at as "createdAt"
    from ${table} where ${column} = $1 order by created_at, id`, [recordId]);
  await client.query(`delete from ${table} where ${column} = $1`, [recordId]);
  return rows.rows;
}

export async function recordDeletion(client: PoolClient, actorId: string, kind: Kind, recordId: string, target: string, before: unknown) {
  const { category, action } = kinds[kind];
  await client.query(`insert into record_deletion_audit (id, actor_id, category, action, record_id, target, before_data)
    values ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), actorId, category, action, recordId, target, JSON.stringify(before)]);
}
