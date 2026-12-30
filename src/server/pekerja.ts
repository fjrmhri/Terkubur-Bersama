import { bacaKode, buatKode } from '../bersama/kode';
import { ALASAN_TOLAK, TOLAK } from '../bersama/pesan';
import { kelompokAlamat } from './batas-kode';
import type { BarisSimpanan } from './simpanan-tim';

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

async function buatTim(env: Env, kunci: string, isi?: BarisSimpanan[]): Promise<Response> {
  for (let i = 0; i < 5; i++) {
    const kode = buatKode(crypto.getRandomValues(new Uint8Array(8)));
    if (await env.RUANG.getByName(kode).buat(kunci, isi)) return json({ kode, kunci });
  }
  return json({ salah: 'Kode tim tidak bisa dibuat. Coba lagi.' }, 503);
}

/** Memindahkan seluruh simpanan tim ke kode baru. Kode lama langsung mati. */
async function gantiKode(permintaan: Request, env: Env): Promise<Response> {
  const isi = (await permintaan.json().catch(() => null)) as { kode?: unknown; kunci?: unknown } | null;
  if (typeof isi?.kode !== 'string' || typeof isi.kunci !== 'string') return json({ salah: 'Permintaan tidak lengkap.' }, 400);
  const hasil = await env.PENJAGA.getByName(kelompokAlamat(permintaan.headers.get('CF-Connecting-IP') ?? 'lokal')).periksa(isi.kode);
  const kode = bacaKode(isi.kode);
  if (hasil !== 'boleh' || !kode) return json({ salah: ALASAN_TOLAK[hasil === 'dibatasi' ? TOLAK.dibatasi : TOLAK.tidakAda] }, hasil === 'dibatasi' ? 429 : 404);
  const lama = env.RUANG.getByName(kode);
  const baris = await lama.pindahkan(isi.kunci);
  if (baris === 'kunci') return json({ salah: 'Hanya pembuat tim yang bisa mengganti kode.' }, 403);
  if (baris === 'bermain') return json({ salah: 'Kode tidak bisa diganti selama permainan berjalan.' }, 409);
  const jawaban = await buatTim(env, isi.kunci, baris);
  if (jawaban.ok) await lama.hapus();
  return jawaban;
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
  if (url.pathname === '/api/tim' && permintaan.method === 'POST') return buatTim(env, crypto.randomUUID());
  if (url.pathname === '/api/tim/ganti' && permintaan.method === 'POST') return gantiKode(permintaan, env);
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
