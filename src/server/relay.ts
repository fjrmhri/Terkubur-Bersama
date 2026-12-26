import type { ServerRelay } from '../bersama/pesan';
import { RELAY } from '../data/jaringan';

/** Diisi pemilik lewat `wrangler secret put`. Tanpa keduanya, permainan hanya memakai koneksi langsung. */
interface RahasiaRelay {
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
}

type Minta = (url: string, isi: RequestInit) => Promise<Response>;

/** Meminta kredensial TURN berumur terbatas. Kegagalan tidak boleh menghalangi pemain masuk room. */
export async function ambilRelay(rahasia: object, minta: Minta = (url, isi) => fetch(url, isi)): Promise<ServerRelay[]> {
  const { TURN_KEY_ID: kunci, TURN_KEY_API_TOKEN: token } = rahasia as RahasiaRelay;
  if (!kunci || !token) return [];
  try {
    const jawaban = await minta(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(kunci)}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: RELAY.umurDetik }),
      signal: AbortSignal.timeout(RELAY.batasMintaMs),
    });
    if (!jawaban.ok) throw new Error(`status ${jawaban.status}`);
    const { iceServers } = (await jawaban.json()) as { iceServers: (ServerRelay | { urls: string[] })[] };
    return iceServers.filter((s): s is ServerRelay => 'credential' in s);
  } catch (e) {
    console.error('Kredensial relay tidak bisa diambil:', e instanceof Error ? e.message : e);
    return [];
  }
}

/** Kredensial yang sama dipakai semua anggota room, supaya layanannya tidak diminta setiap kali ada yang masuk. */
export class SimpananRelay {
  private isi: Promise<ServerRelay[]> | null = null;
  private diambil = 0;

  constructor(private readonly minta: () => Promise<ServerRelay[]>) {}

  async ambil(kini = Date.now()): Promise<ServerRelay[]> {
    if (!this.isi || kini - this.diambil > RELAY.simpanMs) {
      this.isi = this.minta();
      this.diambil = kini;
    }
    const isi = await this.isi;
    if (!isi.length) this.isi = null;
    return isi;
  }
}
