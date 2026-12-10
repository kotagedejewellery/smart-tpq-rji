// Contract between the admin page and its record workspaces (Kelas, Santri, Periode, Akun).
export type Ask = (options: { title: string; message: string; confirm?: string; danger?: boolean }) => Promise<boolean>;
// The page's request wrapper: throws a RequestError with the server's message for non-2xx responses.
export type RequestFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function sendJson(request: RequestFn, url: string, method: string, body: Record<string, unknown> = {}) {
  return (await request(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
}
