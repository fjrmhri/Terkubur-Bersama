import type { Masukan } from '../../bersama/gerak';

const KEPEKAAN = 0.0022;
const ANGGUK_MAKS = 1.5;

/** Papan ketik dan mouse. Hanya aktif selama kursor terkunci. */
export class Kendali {
  putar = 0;
  angguk = 0;
  onBicara: (ditahan: boolean) => void = () => {};
  onChat: () => void = () => {};
  onKunci: (terkunci: boolean) => void = () => {};
  /** Dipakai uji browser, karena kursor tidak selalu bisa dikunci di sana. */
  paksaAktif = false;
  private readonly tahan = new Set<string>();
  private jongkok = false;
  private mauHindar = false;

  constructor(private readonly kanvas: HTMLElement) {
    document.addEventListener('pointerlockchange', () => {
      if (!this.aktif) this.lepasSemua();
      this.onKunci(this.aktif);
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.kanvas) return;
      this.putar -= e.movementX * KEPEKAAN;
      this.angguk = Math.min(ANGGUK_MAKS, Math.max(-ANGGUK_MAKS, this.angguk - e.movementY * KEPEKAAN));
    });
    window.addEventListener('keydown', (e) => this.turun(e));
    window.addEventListener('keyup', (e) => {
      this.tahan.delete(e.code);
      if (e.code === 'KeyV') this.onBicara(false);
    });
    window.addEventListener('blur', () => this.lepasSemua());
  }

  get aktif(): boolean {
    return this.paksaAktif || document.pointerLockElement === this.kanvas;
  }

  async kunci(): Promise<boolean> {
    try {
      await this.kanvas.requestPointerLock();
      return true;
    } catch {
      return false;
    }
  }

  lepasSemua(): void {
    this.tahan.clear();
    this.mauHindar = false;
    this.onBicara(false);
  }

  ambil(): Omit<Masukan, 'nomor' | 'volume'> {
    const t = (kode: string) => (this.aktif && this.tahan.has(kode) ? 1 : 0);
    const lari = !!(t('ShiftLeft') || t('ShiftRight'));
    const maju = t('KeyW') - t('KeyS');
    if (this.jongkok && (t('Space') || (lari && maju > 0))) this.jongkok = false;
    const hindar = this.mauHindar;
    this.mauHindar = false;
    return {
      maju,
      samping: t('KeyD') - t('KeyA'),
      lari,
      jongkok: this.jongkok,
      lompat: !!t('Space'),
      hindar,
      putar: this.putar,
      angguk: this.angguk,
    };
  }

  private turun(e: KeyboardEvent): void {
    if (!this.aktif || mengetik(e.target)) return;
    if (['Space', 'Tab', 'KeyT', 'Quote', 'Slash'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.tahan.add(e.code);
    if (e.code === 'KeyC') this.jongkok = !this.jongkok;
    else if (e.code === 'KeyF') this.mauHindar = true;
    else if (e.code === 'KeyV') this.onBicara(true);
    else if (e.code === 'KeyT') {
      this.lepasSemua();
      this.onChat();
    }
  }
}

function mengetik(t: EventTarget | null): boolean {
  return t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
}
