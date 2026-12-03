import { expect, test, vi } from 'vitest';
import type { Pool } from 'pg';
import { classReportCards } from './report-cards';

test.each(['wali','disabled'])('class matrix denies %s before reading roster or grades', async role => {
  const query = vi.fn(async (sql:string) => ({rowCount:role==='disabled'?0:1,rows:sql.includes('select role') && role!=='disabled'?[{role}]:[]}));
  const release = vi.fn(); const db = {connect:async()=>({query,release})} as unknown as Pool;
  await expect(classReportCards(db,'actor','class','period')).rejects.toMatchObject({status:403});
  expect(query.mock.calls.some(([sql])=>sql.includes('with latest'))).toBe(false);
  expect(release).toHaveBeenCalledOnce();
});
test('denies a teacher without the requested class and rejects invalid pagination',async()=>{
  const query=vi.fn(async(sql:string)=>({rowCount:sql.includes('select role')?1:0,rows:sql.includes('select role')?[{role:'guru'}]:[]}));
  const db={connect:async()=>({query,release:vi.fn()})} as unknown as Pool;
  await expect(classReportCards(db,'teacher','other-class','period')).rejects.toMatchObject({status:403});
  await expect(classReportCards(db,'teacher','class','period',-1)).rejects.toMatchObject({status:400});
});
