import type { ServerRelay, Sinyal } from '../../bersama/pesan';
import { JARINGAN } from '../../data/jaringan';

export type StatusTeman = 'menyambung' | 'tersambung' | 'gagal';

interface Rekan {
  id: number;
  pc: RTCPeerConnection;
  gerak: RTCDataChannel;
  penting: RTCDataChannel;
  tertunda: string[];
  audio: RTCRtpTransceiver | null;
  status: StatusTeman;
  menawarkan: boolean;
  batas: ReturnType<typeof setTimeout>;
}

/**
 * Koneksi langsung ke semua anggota lain. Setiap pasangan memakai satu koneksi untuk voice,
 * kanal gerak tanpa jaminan urutan, dan kanal penting yang terjamin.
 */
export class Jala {
  onGerak: (dari: number, paket: ArrayBuffer) => void = () => {};
  onPenting: (dari: number, pesan: unknown) => void = () => {};
  onSiap: (id: number) => void = () => {};
  onAudio: (id: number, aliran: MediaStream) => void = () => {};
  onLepas: (id: number) => void = () => {};
  onStatus: () => void = () => {};
  private readonly rekan = new Map<number, Rekan>();
  private trek: MediaStreamTrack | null = null;

  constructor(
    private readonly idSaya: number,
    private readonly relay: readonly ServerRelay[],
    private readonly kirimSinyal: (ke: number, isi: Sinyal) => void,
  ) {}

  perbarui(id: readonly number[]): void {
    for (const r of [...this.rekan.values()]) if (!id.includes(r.id)) this.lepas(r);
    for (const i of id) if (i !== this.idSaya && !this.rekan.has(i)) this.hubungkan(i);
  }

  async terimaSinyal(dari: number, isi: Sinyal): Promise<void> {
    const r = this.rekan.get(dari);
    if (!r) return;
    try {
      if ('ulang' in isi) {
        if (this.memulai(dari)) await this.tawarkan(r, true);
      } else if ('ice' in isi) {
        await r.pc.addIceCandidate(isi.ice as RTCIceCandidateInit);
      } else {
        await r.pc.setRemoteDescription(isi.sdp);
        if (isi.sdp.type === 'offer') {
          this.siapkanAudio(r);
          await r.pc.setLocalDescription(await r.pc.createAnswer());
          this.kirimSdp(r);
        }
        void this.aturBitrate(r);
      }
    } catch (e) {
      if (r.pc.signalingState !== 'closed') console.warn('Sinyal WebRTC gagal diproses', e);
    }
  }

  pasangMikrofon(trek: MediaStreamTrack | null): void {
    this.trek = trek;
    for (const r of this.rekan.values()) void r.audio?.sender.replaceTrack(trek);
  }

  kirimGerak(ke: number, paket: ArrayBuffer): void {
    const kanal = this.rekan.get(ke)?.gerak;
    // Paket gerak yang menumpuk lebih baik dibuang daripada datang terlambat.
    if (kanal?.readyState === 'open' && kanal.bufferedAmount < 8_192) kanal.send(paket);
  }

  kirimPenting(ke: number, pesan: unknown): void {
    const r = this.rekan.get(ke);
    if (!r) return;
    const teks = JSON.stringify(pesan);
    if (r.penting.readyState === 'open') r.penting.send(teks);
    else r.tertunda.push(teks);
  }

  siap(id: number): boolean {
    const r = this.rekan.get(id);
    return r?.gerak.readyState === 'open' && r.pc.connectionState === 'connected';
  }

  status(id: number): StatusTeman {
    return this.rekan.get(id)?.status ?? 'menyambung';
  }

  tutup(): void {
    for (const r of [...this.rekan.values()]) this.lepas(r);
  }

  /** Anggota yang masuk belakangan selalu memulai, supaya tawaran tidak bertabrakan. */
  private memulai(id: number): boolean {
    return this.idSaya > id;
  }

  private hubungkan(id: number): void {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: JARINGAN.stun }, ...this.relay] });
    const r: Rekan = {
      id,
      pc,
      gerak: pc.createDataChannel('gerak', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }),
      penting: pc.createDataChannel('penting', { negotiated: true, id: 1 }),
      tertunda: [],
      audio: null,
      status: 'menyambung',
      menawarkan: false,
      batas: setTimeout(() => r.status === 'menyambung' && this.ubahStatus(r, 'gagal'), JARINGAN.batasSambungMs),
    };
    this.rekan.set(id, r);
    r.gerak.binaryType = 'arraybuffer';
    r.gerak.onmessage = (e) => this.onGerak(id, e.data as ArrayBuffer);
    r.penting.onmessage = (e) => {
      try {
        this.onPenting(id, JSON.parse(e.data as string));
      } catch {
        // Pesan rusak dari teman diabaikan.
      }
    };
    r.penting.onopen = () => {
      for (const t of r.tertunda.splice(0)) r.penting.send(t);
      this.onSiap(id);
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) this.kirimSinyal(id, { ice: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => this.onAudio(id, new MediaStream([e.track]));
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') this.ubahStatus(r, 'tersambung');
      if (pc.connectionState !== 'failed') return;
      this.ubahStatus(r, 'gagal');
      if (this.memulai(id)) void this.tawarkan(r, true);
      else this.kirimSinyal(id, { ulang: true });
    };
    if (this.memulai(id)) {
      r.audio = pc.addTransceiver('audio', { direction: 'sendrecv' });
      void r.audio.sender.replaceTrack(this.trek);
      void this.tawarkan(r, false);
    }
  }

  private async tawarkan(r: Rekan, ulang: boolean): Promise<void> {
    if (r.menawarkan || r.pc.signalingState !== 'stable') return;
    r.menawarkan = true;
    try {
      await r.pc.setLocalDescription(await r.pc.createOffer({ iceRestart: ulang }));
      this.kirimSdp(r);
    } finally {
      r.menawarkan = false;
    }
  }

  private kirimSdp(r: Rekan): void {
    const d = r.pc.localDescription;
    if (d) this.kirimSinyal(r.id, { sdp: { type: d.type as 'offer' | 'answer', sdp: d.sdp } });
  }

  private siapkanAudio(r: Rekan): void {
    if (r.audio) return;
    r.audio = r.pc.getTransceivers()[0] ?? null;
    if (!r.audio) return;
    r.audio.direction = 'sendrecv';
    void r.audio.sender.replaceTrack(this.trek);
  }

  private async aturBitrate(r: Rekan): Promise<void> {
    const pengirim = r.audio?.sender;
    const atur = pengirim?.getParameters();
    if (!pengirim || !atur?.encodings?.length) return;
    atur.encodings[0]!.maxBitrate = JARINGAN.bitrateVoice;
    await pengirim.setParameters(atur).catch(() => {});
  }

  private ubahStatus(r: Rekan, status: StatusTeman): void {
    if (r.status === status) return;
    r.status = status;
    this.onStatus();
  }

  private lepas(r: Rekan): void {
    clearTimeout(r.batas);
    this.rekan.delete(r.id);
    r.pc.onconnectionstatechange = null;
    r.pc.close();
    this.onLepas(r.id);
  }
}
