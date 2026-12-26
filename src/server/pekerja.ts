import { bacaKode, buatKode } from '../bersama/kode';
import { TOLAK } from '../bersama/pesan';
import { kelompokAlamat } from './batas-kode';

export { PenjagaKode } from './penjaga-kode';
export { RuangTim } from './ruang-tim';

/** Tempat itch.io menjalankan permainan HTML. */
const ASAL_ITCH = 'https://html-classic.itch.zone';

function asalDiizinkan(permintaan: Request): boolean {
  const asal = permintaan.headers.get('Origin');
  return !asal || asal === ASAL_ITCH || asal === new URL(permintaan.url).origin;
}

function json(isi: unknown, status = 200): Response {
  return Response.json(isi, { status, headers: { 'Cache-Control': 'no-store' } });
}

function tutup(kode: number): Response {
  const [klien, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
  server.accept();
  server.close(kode);
  return new Response(null, { status: 101, webSocket: klien });
}

async function buatTim(env: Env): Promise<Response> {
  for (let i = 0; i < 5; i++) {
    const kode = buatKode(crypto.getRandomValues(new Uint8Array(8)));
    if (await env.RUANG.getByName(kode).buat()) return json({ kode });
  }
  return json({ salah: 'Kode tim tidak bisa dibuat. Coba lagi.' }, 503);
}

async function sambung(permintaan: Request, url: URL, env: Env): Promise<Response> {
  if (permintaan.headers.get('Upgrade') !== 'websocket') return json({ salah: 'Butuh WebSocket.' }, 426);
  const teks = url.searchParams.get('kode') ?? '';
  const alamat = kelompokAlamat(permintaan.headers.get('CF-Connecting-IP') ?? 'lokal');
  const hasil = await env.PENJAGA.getByName(alamat).periksa(teks);
  if (hasil === 'dibatasi') return tutup(TOLAK.dibatasi);
  const kode = bacaKode(teks);
  if (hasil === 'salah' || !kode) return tutup(TOLAK.tidakAda);
  url.searchParams.set('kode', kode);
  return env.RUANG.getByName(kode).fetch(new Request(url, permintaan));
}

async function layani(permintaan: Request, env: Env): Promise<Response> {
  const url = new URL(permintaan.url);
  if (url.pathname === '/api/tim' && permintaan.method === 'POST') return buatTim(env);
  if (url.pathname === '/api/sambung' && permintaan.method === 'GET') return sambung(permintaan, url, env);
  return json({ salah: 'Alamat tidak dikenal.' }, 404);
}

export default {
  async fetch(permintaan, env): Promise<Response> {
    if (!asalDiizinkan(permintaan)) return json({ salah: 'Asal permintaan tidak diizinkan.' }, 403);
    const jawaban = await layani(permintaan, env);
    if (permintaan.headers.get('Origin') !== ASAL_ITCH || jawaban.status === 101) return jawaban;
    const salinan = new Response(jawaban.body, jawaban);
    salinan.headers.set('Access-Control-Allow-Origin', ASAL_ITCH);
    return salinan;
  },
} satisfies ExportedHandler<Env>;
