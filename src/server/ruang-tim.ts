import { DurableObject } from 'cloudflare:workers';
import { bolehMulai, pilihHost, TOLAK, type Anggota, type PesanDariServer, type PesanKeServer } from '../bersama/pesan';
import { bersihkanChat, bersihkanNama } from '../bersama/teks';
import { BATAS_TEKS, JARINGAN, VERSI_PERMAINAN } from '../data/jaringan';
import { SIMPAN } from '../data/markas';
import { ambilRelay, SimpananRelay } from './relay';
import { SimpananTim, type BarisSimpanan } from './simpanan-tim';

interface Tempelan extends Anggota {
  masuk: number;
}

/** Satu objek per kode tim: daftar anggota, pertukaran sinyal WebRTC, dan chat. */
export class RuangTim extends DurableObject<Env> {
  private readonly relay = new SimpananRelay(() => ambilRelay(this.env));

  private readonly simpanan: SimpananTim;
  private simpanLalu = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.simpanan = new SimpananTim(ctx.storage.kv);
    // Ping dijawab tanpa membangunkan objek, supaya jatah gratis tidak terpakai.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  /** `kunci` hanya diketahui pembuat tim. Mengembalikan false kalau kode ini sudah dipakai tim lain. */
  buat(kunci: string, isi: readonly BarisSimpanan[] = []): boolean {
    const { kv } = this.ctx.storage;
    if (kv.get('dibuat')) return false;
    kv.put('dibuat', Date.now());
    kv.put('kunci', kunci);
    this.simpanan.tempel(isi);
    return true;
  }

  /** Isi simpanan untuk dipindahkan ke kode baru. Hanya pembuat tim yang boleh, dan hanya sebelum permainan dimulai. */
  pindahkan(kunci: string): BarisSimpanan[] | 'kunci' | 'bermain' {
    if (!kunci || this.ctx.storage.kv.get('kunci') !== kunci) return 'kunci';
    return this.bermain && this.anggota().length ? 'bermain' : this.simpanan.salin();
  }

  /** Kode lama tidak berlaku lagi, dan semua yang masih tersambung diputus. */
  async hapus(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) ws.close(TOLAK.diganti);
    await this.ctx.storage.deleteAll();
  }

  ada(): boolean {
    return this.ctx.storage.kv.get('dibuat') !== undefined;
  }

  override async fetch(permintaan: Request): Promise<Response> {
    const url = new URL(permintaan.url);
    const [klien, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    const tolak = (kode: number) => {
      server.accept();
      server.close(kode);
      return new Response(null, { status: 101, webSocket: klien });
    };

    const nama = bersihkanNama(url.searchParams.get('nama'));
    if (url.searchParams.get('versi') !== VERSI_PERMAINAN) return tolak(TOLAK.versi);
    if (!nama) return tolak(TOLAK.nama);
    // Diambil sebelum daftar anggota dibaca, supaya dua pemain tidak mendapat tempat yang sama.
    const relay = await this.relay.ambil();
    this.buangBasi();
    const terpakai = new Set(this.anggota().map((a) => a.tempat));
    if (terpakai.size >= JARINGAN.maksPemain) return tolak(TOLAK.penuh);

    // Room yang kosong kembali ke lobi, kecuali yang datang adalah pemain yang menyambung ulang di tengah permainan.
    const bermain = url.searchParams.get('bermain') === '1' || (terpakai.size > 0 && this.bermain);
    this.aturBermain(bermain);
    const id = (this.ctx.storage.kv.get<number>('urutan') ?? 0) + 1;
    this.ctx.storage.kv.put('urutan', id);
    let tempat = 0;
    while (terpakai.has(tempat)) tempat++;
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, nama, tempat, siap: bermain, masuk: Date.now() } satisfies Tempelan);

    const anggota = this.anggota();
    this.kirim(server, { j: 'masuk', id, kode: url.searchParams.get('kode') ?? '', anggota, relay, bermain, simpanan: this.simpanan.muat() });
    this.siarkan({ j: 'anggota', anggota }, server);
    return new Response(null, { status: 101, webSocket: klien });
  }

  override webSocketMessage(ws: WebSocket, isi: string | ArrayBuffer): void {
    const pengirim = this.tempelan(ws);
    if (!pengirim || typeof isi !== 'string' || isi.length > BATAS_TEKS.pesanSimpan) return;
    let pesan: PesanKeServer | null;
    try {
      pesan = JSON.parse(isi) as PesanKeServer | null;
    } catch {
      return;
    }
    if (pesan?.j !== 'simpan' && isi.length > BATAS_TEKS.pesanServer) return;
    switch (pesan?.j) {
      case 'sinyal': {
        const tujuan = this.cari(pesan.ke);
        if (tujuan && tujuan !== ws) this.kirim(tujuan, { j: 'sinyal', dari: pengirim.id, isi: pesan.isi });
        break;
      }
      case 'chat': {
        const teks = bersihkanChat(pesan.teks);
        if (teks) this.siarkan({ j: 'chat', dari: pengirim.id, nama: pengirim.nama, teks });
        break;
      }
      case 'siap':
        ws.serializeAttachment({ ...pengirim, siap: pesan.siap === true } satisfies Tempelan);
        this.siarkan({ j: 'anggota', anggota: this.anggota() });
        break;
      case 'mulai':
        if (this.bermain || !bolehMulai(this.anggota(), pengirim.id)) break;
        this.aturBermain(true);
        this.siarkan({ j: 'mulai' });
        break;
      case 'simpan': {
        const kini = Date.now();
        const boleh = this.bermain && pilihHost(this.anggota()) === pengirim.id && kini - this.simpanLalu >= SIMPAN.jedaServerMs;
        const hasil = boleh ? this.simpanan.simpan(pesan.markas, pesan.potongan, kini, pengirim.id) : 'giliran';
        if (typeof hasil === 'number') this.simpanLalu = kini;
        this.kirim(ws, typeof hasil === 'number' ? { j: 'tersimpan', nomor: hasil } : { j: 'tolakSimpan', alasan: hasil });
        break;
      }
      case 'hilang': {
        const target = this.cari(pesan.id);
        if (target && target !== ws && this.basi(target)) this.keluarkan(target);
        break;
      }
    }
  }

  override webSocketClose(ws: WebSocket): void {
    this.kabariPergi((ws.deserializeAttachment() as Tempelan | null)?.id, ws);
  }

  override webSocketError(ws: WebSocket): void {
    this.webSocketClose(ws);
  }

  private get bermain(): boolean {
    return this.ctx.storage.kv.get('bermain') === true;
  }

  private aturBermain(bermain: boolean): void {
    if (bermain !== this.bermain) this.ctx.storage.kv.put('bermain', bermain);
  }

  private keluarkan(ws: WebSocket): void {
    const id = this.tempelan(ws)?.id;
    ws.serializeAttachment(null);
    ws.close(TOLAK.hilang);
    this.kabariPergi(id, ws);
  }

  /** Host yang menggantikan mendapat simpanan terbaru, kalau-kalau ia belum pernah menerima keadaan tim. */
  private kabariPergi(id: number | undefined, pergi: WebSocket): void {
    const anggota = this.anggota(pergi);
    const host = pilihHost(anggota);
    const pengganti = id !== undefined && host !== null && id < host ? this.cari(host) : undefined;
    this.siarkan({ j: 'anggota', anggota }, pergi, pengganti);
    if (pengganti) this.kirim(pengganti, { j: 'anggota', anggota, simpanan: this.simpanan.muat() });
  }

  private buangBasi(): void {
    for (const ws of this.ctx.getWebSockets()) if (this.tempelan(ws) && this.basi(ws)) this.keluarkan(ws);
  }

  private basi(ws: WebSocket): boolean {
    const terakhir = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? this.tempelan(ws)?.masuk ?? 0;
    return Date.now() - terakhir > JARINGAN.pingBasiMs;
  }

  private tempelan(ws: WebSocket): Tempelan | null {
    return ws.readyState === WebSocket.OPEN ? (ws.deserializeAttachment() as Tempelan | null) : null;
  }

  private anggota(kecuali?: WebSocket): Anggota[] {
    return this.ctx
      .getWebSockets()
      .filter((ws) => ws !== kecuali)
      .map((ws) => this.tempelan(ws))
      .filter((t) => t !== null)
      .map(({ id, nama, tempat, siap }) => ({ id, nama, tempat, siap }))
      .sort((a, b) => a.id - b.id);
  }

  private cari(id: number): WebSocket | undefined {
    return this.ctx.getWebSockets().find((ws) => this.tempelan(ws)?.id === id);
  }

  private kirim(ws: WebSocket, pesan: PesanDariServer): void {
    try {
      ws.send(JSON.stringify(pesan));
    } catch {
      // Soket yang baru saja putus dibersihkan lewat webSocketClose.
    }
  }

  private siarkan(pesan: PesanDariServer, ...kecuali: (WebSocket | undefined)[]): void {
    for (const ws of this.ctx.getWebSockets()) if (!kecuali.includes(ws) && this.tempelan(ws)) this.kirim(ws, pesan);
  }
}
