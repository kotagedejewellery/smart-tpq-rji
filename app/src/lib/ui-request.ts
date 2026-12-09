export class RequestError extends Error {
  constructor(message: string, public status = 0, public uncertain = false) { super(message); }
}

// Buffer the body within the deadline too; headers alone do not finish a request.
export async function uiRequest(url: string, init: RequestInit = {}, timeout = 30_000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const mutation = !['GET', 'HEAD'].includes(init.method ?? 'GET');
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const body = await response.blob();
    if (!response.ok) {
      let detail = '';
      try { detail = JSON.parse(await body.text()).message ?? ''; } catch { /* Non-JSON server errors use safe copy. */ }
      const messages: Record<number, string> = {
        401: 'Sesi Anda berakhir. Masuk kembali melalui tab baru, lalu coba lagi. Isian di halaman ini tetap tersedia.',
        // Only the application answers with a JSON reason; anything else was rejected upstream (proxy/WAF).
        403: detail
          ? `${detail.replace(/\.$/, '')}. Muat ulang halaman lalu coba lagi. Jika tetap ditolak, hubungi pengelola TPQ.`
          : 'Permintaan diblokir sebelum diproses aplikasi. Hubungi pengelola server dan sebutkan waktu kejadian.',
        409: `${detail || 'Data telah berubah.'} Muat ulang data terbaru sebelum mencoba lagi; periksa isian Anda terlebih dahulu.`,
        429: 'Terlalu banyak permintaan. Tunggu beberapa saat sebelum mencoba lagi.'
      };
      throw new RequestError(messages[response.status] || (response.status >= 500
        ? `Layanan sedang bermasalah.${mutation ? ' Hasil tindakan belum dapat dipastikan. Periksa data tersimpan sebelum mencoba lagi.' : ' Coba muat ulang beberapa saat lagi.'}`
        : detail || 'Permintaan tidak dapat diproses. Periksa isian Anda.'), response.status, mutation && response.status >= 500);
    }
    return new Response(response.status === 204 ? null : body, { status: response.status, headers: response.headers });
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(`${controller.signal.aborted ? 'Waktu tunggu habis.' : 'Koneksi terputus.'} ${mutation
      ? 'Hasil tindakan belum dapat dipastikan. Isian dipertahankan; periksa data tersimpan sebelum mencoba lagi.'
      : 'Periksa koneksi, lalu coba muat ulang.'}`, 0, mutation);
  } finally { clearTimeout(timer); }
}
