import { ALASAN_TOLAK, type PesanDariServer, type PesanKeServer } from '../../bersama/pesan';
import { JARINGAN, VERSI_PERMAINAN } from '../../data/jaringan';

const ALAMAT_SERVER: string = import.meta.env.VITE_ALAMAT_SERVER || location.origin;

export class GagalMasuk extends Error {
  constructor(readonly kode: number) {
    super(ALASAN_TOLAK[kode] ?? 'Server tidak bisa dihubungi. Periksa internetmu, lalu coba lagi.');
  }
}

export async function buatTim(): Promise<string> {
  const jawaban = await fetch(new URL('/api/tim', ALAMAT_SERVER), { method: 'POST' }).catch(() => null);
  const isi = (await jawaban?.json().catch(() => null)) as { kode?: string } | null;
  if (!jawaban?.ok || !isi?.kode) throw new GagalMasuk(0);
  return isi.kode;
}

type PesanMasuk = Extract<PesanDariServer, { j: 'masuk' }>;

/** Sambungan WebSocket ke room untuk daftar anggota, sinyal, dan chat. */
export class Sambungan {
  onPesan: (p: PesanDariServer) => void = () => {};
  onTutup: () => void = () => {};
  private pingTerakhir = 0;
  private pongTerakhir = performance.now();
  private selesai = false;

  private constructor(private readonly ws: WebSocket) {
    ws.addEventListener('message', (e) => {
      this.pongTerakhir = performance.now();
      if (e.data !== 'pong') this.onPesan(JSON.parse(e.data as string) as PesanDariServer);
    });
    ws.addEventListener('close', () => this.akhiri());
  }

  static buka(kode: string, nama: string, bermain = false): Promise<{ sambungan: Sambungan; masuk: PesanMasuk }> {
    const url = new URL('/api/sambung', ALAMAT_SERVER);
    url.protocol = url.protocol.replace('http', 'ws');
    url.search = new URLSearchParams({ kode, nama, versi: VERSI_PERMAINAN, ...(bermain && { bermain: '1' }) }).toString();
    return new Promise((selesai, gagal) => {
      const ws = new WebSocket(url);
      const sambungan = new Sambungan(ws);
      const batas = setTimeout(() => ws.close(), JARINGAN.batasPutusMs);
      ws.addEventListener('close', (e) => {
        clearTimeout(batas);
        gagal(new GagalMasuk(e.code));
      });
      sambungan.onPesan = (p) => {
        if (p.j !== 'masuk') return;
        clearTimeout(batas);
        selesai({ sambungan, masuk: p });
      };
    });
  }

  detak(kini: number): void {
    if (this.ws.readyState !== WebSocket.OPEN) return;
    if (kini - this.pongTerakhir > JARINGAN.pingBasiMs + JARINGAN.pingMs) {
      this.akhiri();
      return;
    }
    if (kini - this.pingTerakhir < JARINGAN.pingMs) return;
    this.pingTerakhir = kini;
    this.ws.send('ping');
  }

  kirim(p: PesanKeServer): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(p));
  }

  tutup(): void {
    this.selesai = true;
    this.ws.close();
  }

  private akhiri(): void {
    if (this.selesai) return;
    this.tutup();
    this.onTutup();
  }
}
