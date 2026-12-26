import type { Titik3 } from '../../bersama/suara';
import type { PenerimaSuara } from '../jaringan/sesi';
import { konteksAudio } from './mikrofon';

interface Teman {
  elemen: HTMLAudioElement;
  sumber: MediaStreamAudioSourceNode;
  penguat: GainNode;
  arah: PannerNode;
  bisu: boolean;
  sasaran: number;
}

/** Voice semua teman. Volume dihitung dari jarak, arah dari posisi mereka. */
export class Voice implements PenerimaSuara {
  private readonly teman = new Map<number, Teman>();
  private readonly dibisukan = new Set<number>();
  private bungkamSampai = 0;
  /** Pengali volume dari pengaturan. */
  kuat = 1;

  pasang(id: number, aliran: MediaStream): void {
    this.lepas(id);
    const k = konteksAudio();
    // Chrome hanya mengalirkan audio WebRTC ke Web Audio kalau alirannya juga dipasang di elemen media.
    const elemen = new Audio();
    elemen.muted = true;
    elemen.srcObject = aliran;
    void elemen.play().catch(() => {});
    const sumber = k.createMediaStreamSource(aliran);
    const penguat = k.createGain();
    penguat.gain.value = 0;
    // Peredaman jarak dihitung sendiri, jadi PannerNode hanya memberi arah.
    const arah = new PannerNode(k, { panningModel: 'HRTF', rolloffFactor: 0 });
    sumber.connect(penguat).connect(arah).connect(k.destination);
    this.teman.set(id, { elemen, sumber, penguat, arah, bisu: this.dibisukan.has(id), sasaran: -1 });
  }

  lepas(id: number): void {
    const t = this.teman.get(id);
    if (!t) return;
    t.sumber.disconnect();
    t.penguat.disconnect();
    t.arah.disconnect();
    t.elemen.srcObject = null;
    this.teman.delete(id);
  }

  aturVolume(id: number, penguat: number): void {
    const t = this.teman.get(id);
    if (!t) return;
    const sasaran = t.bisu || this.terbungkam ? 0 : penguat * this.kuat;
    if (Math.abs(sasaran - t.sasaran) < 0.004 && (sasaran > 0 || t.sasaran === 0)) return;
    t.sasaran = sasaran;
    t.penguat.gain.setTargetAtTime(sasaran, konteksAudio().currentTime, 0.05);
  }

  /** Teriakan bos menutup voice seluruh tim sebentar. */
  bungkam(lama: number): void {
    this.bungkamSampai = Math.max(this.bungkamSampai, performance.now() + lama * 1000);
  }

  get terbungkam(): boolean {
    return performance.now() < this.bungkamSampai;
  }

  /** Posisi teman relatif terhadap kepala pendengar yang menghadap ke -z. */
  aturArah(id: number, relatif: Titik3): void {
    const a = this.teman.get(id)?.arah;
    if (!a) return;
    a.positionX.value = relatif.x;
    a.positionY.value = relatif.y;
    a.positionZ.value = relatif.z;
  }

  bisukan(id: number, bisu: boolean): void {
    if (bisu) this.dibisukan.add(id);
    else this.dibisukan.delete(id);
    const t = this.teman.get(id);
    if (t) t.bisu = bisu;
  }

  apakahBisu(id: number): boolean {
    return this.dibisukan.has(id);
  }

  /** Penguat setiap teman saat ini, untuk uji browser. */
  daftarPenguat(): Record<number, number> {
    return Object.fromEntries([...this.teman].map(([id, t]) => [id, t.penguat.gain.value]));
  }
}
