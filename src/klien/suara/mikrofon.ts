import type { HasilKalibrasi } from '../../bersama/suara';
import { KALIBRASI, VOLUME } from '../../data/suara';

export type ModeBicara = 'terus' | 'tekan';

let konteks: AudioContext | null = null;

/** Konteks audio bersama. Harus pertama kali dipanggil dari klik pemain. */
export function konteksAudio(): AudioContext {
  konteks ??= new AudioContext({ latencyHint: 'interactive' });
  if (konteks.state === 'suspended') void konteks.resume();
  return konteks;
}

/** Mikrofon sendiri: penguatan hasil kalibrasi, pengukur volume, dan mode bicara. */
export class Mikrofon {
  mode: ModeBicara = 'terus';
  /** Tombol bicara sedang ditahan. Hanya berpengaruh di mode tekan. */
  ditekan = false;
  bisu = false;
  readonly trek: MediaStreamTrack;
  private readonly penguat: GainNode;
  private readonly pengukur: AnalyserNode;
  private readonly cuplikan: Float32Array<ArrayBuffer>;
  private ambang = VOLUME.ambang;

  private constructor(private readonly aliran: MediaStream) {
    const k = konteksAudio();
    this.penguat = k.createGain();
    this.pengukur = k.createAnalyser();
    this.pengukur.fftSize = 2048;
    this.cuplikan = new Float32Array(this.pengukur.fftSize);
    const keluar = k.createMediaStreamDestination();
    k.createMediaStreamSource(aliran).connect(this.penguat);
    this.penguat.connect(this.pengukur);
    this.penguat.connect(keluar);
    this.trek = keluar.stream.getAudioTracks()[0]!;
    this.perbarui();
  }

  static async minta(): Promise<Mikrofon> {
    const aliran = await navigator.mediaDevices.getUserMedia({
      // Penguatan otomatis dimatikan supaya berbisik dan berteriak tetap berbeda.
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
    });
    return new Mikrofon(aliran);
  }

  get terbuka(): boolean {
    return !this.bisu && (this.mode === 'terus' || this.ditekan);
  }

  pakai(hasil: HasilKalibrasi): void {
    this.penguat.gain.value = hasil.penguatan;
    this.ambang = hasil.ambang;
  }

  /** RMS sebelum dikuatkan, untuk kalibrasi. */
  rmsMentah(): number {
    return this.rms() / this.penguat.gain.value;
  }

  /** Volume terkalibrasi tanpa memandang mode bicara, untuk penunjuk di lobi. */
  volumeMentah(): number {
    const v = this.rms() / KALIBRASI.rmsNormal;
    return v < this.ambang ? 0 : v;
  }

  /** Volume yang benar-benar terdengar orang lain dan dikirim ke host. */
  volume(): number {
    this.perbarui();
    return this.terbuka ? this.volumeMentah() : 0;
  }

  lepas(): void {
    this.trek.stop();
    for (const t of this.aliran.getTracks()) t.stop();
  }

  private perbarui(): void {
    this.trek.enabled = this.terbuka;
  }

  private rms(): number {
    this.pengukur.getFloatTimeDomainData(this.cuplikan);
    let jumlah = 0;
    for (const n of this.cuplikan) jumlah += n * n;
    return Math.sqrt(jumlah / this.cuplikan.length);
  }
}
