import type { Masukan } from '../../bersama/gerak';
import { ISYARAT, type Isyarat } from '../../data/isyarat';
import { TOMBOL, type NamaTombol } from '../../data/kontrol';

const KEPEKAAN = 0.0022;
const ANGGUK_MAKS = 1.5;
/** Lama jurus ditahan sebelum roda irama terbuka, dalam milidetik. */
const LAMA_RODA = 180;
const GESER_RODA = 14;
/** Geseran mouse terjauh yang dihitung di roda isyarat. */
const GESER_ISYARAT = 46;

/** Papan ketik dan mouse. Hanya aktif selama kursor terkunci. */
export class Kendali {
  putar = 0;
  angguk = 0;
  tombol: Record<NamaTombol, string> = { ...TOMBOL };
  /** Pengali kepekaan dari pengaturan dan dari bidikan yang diperbesar. */
  kepekaan = 1;
  /** Bell tree memilih irama dulu, jadi jurusnya keluar saat tombol dilepas. */
  pakaiIrama = false;
  irama = 0;
  onBicara: (ditahan: boolean) => void = () => {};
  onChat: () => void = () => {};
  onInteraksi: () => void = () => {};
  onTim: (ditahan: boolean) => void = () => {};
  onPeta: () => void = () => {};
  /** Tombol 1 sampai 0, dihitung dari nol. */
  onAngka: (n: number) => void = () => {};
  onPalsu: () => void = () => {};
  onIsyarat: (i: Isyarat) => void = () => {};
  onKunci: (terkunci: boolean) => void = () => {};
  /** Diberi kesempatan menangani tombol lebih dulu, misalnya oleh mode bangun. */
  tangkap: (kode: string) => boolean = () => false;
  onGulir: (arah: number) => void = () => {};
  /** Dipakai uji browser, karena kursor tidak selalu bisa dikunci di sana. */
  paksaAktif = false;
  private readonly ditahan = new Set<string>();
  jongkok = false;
  private mauHindar = false;
  private jurusSejak = 0;
  private denyutJurus = 0;
  /** Roda isyarat sedang terbuka. */
  memberiIsyarat = false;
  private geser = { x: 0, y: 0 };

  constructor(private readonly kanvas: HTMLElement) {
    document.addEventListener('pointerlockchange', () => {
      if (!this.aktif) this.lepasSemua();
      this.onKunci(this.aktif);
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === this.kanvas) this.gerakMouse(e.movementX, e.movementY);
    });
    addEventListener('mousedown', (e) => {
      if (this.aktif && !this.paksaAktif) this.tekan(`Mouse${e.button}`);
    });
    addEventListener('mouseup', (e) => this.lepas(`Mouse${e.button}`));
    addEventListener('wheel', (e) => {
      if (this.aktif && e.deltaY) this.onGulir(Math.sign(e.deltaY));
    }, { passive: true });
    addEventListener('contextmenu', (e) => {
      if (this.aktif) e.preventDefault();
    });
    addEventListener('keydown', (e) => {
      if (!this.aktif || mengetik(e.target)) return;
      if (['Space', 'Tab', 'Quote', 'Slash'].includes(e.code) || Object.values(this.tombol).includes(e.code)) e.preventDefault();
      if (!e.repeat) this.tekan(e.code);
    });
    addEventListener('keyup', (e) => this.lepas(e.code));
    addEventListener('blur', () => this.lepasSemua());
  }

  get aktif(): boolean {
    return this.paksaAktif || document.pointerLockElement === this.kanvas;
  }

  /** Roda irama sedang terbuka. */
  get memilih(): boolean {
    return this.jurusSejak > 0 && performance.now() - this.jurusSejak > LAMA_RODA;
  }

  /** Isyarat yang ditunjuk mouse, urut searah jarum jam dari atas. */
  get isyarat(): Isyarat | null {
    if (!this.memberiIsyarat || Math.hypot(this.geser.x, this.geser.y) < GESER_RODA) return null;
    const putaran = Math.atan2(this.geser.x, -this.geser.y) / (Math.PI * 2);
    return ISYARAT[(Math.round(putaran * ISYARAT.length) + ISYARAT.length) % ISYARAT.length]!;
  }

  /** Klik kanan dengan busur memperbesar pandangan. */
  get membidik(): boolean {
    return this.menahan('tahan');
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
    this.ditahan.clear();
    this.mauHindar = false;
    this.jurusSejak = 0;
    this.memberiIsyarat = false;
    this.jongkok = false;
    this.onBicara(false);
    this.onTim(false);
  }

  ambil(): Omit<Masukan, 'nomor' | 'volume'> {
    const t = (nama: NamaTombol) => (this.menahan(nama) ? 1 : 0);
    const maju = t('maju') - t('mundur');
    const lari = !!t('lari');
    if (this.jongkok && (t('lompat') || (lari && maju > 0))) this.jongkok = false;
    const hindar = this.mauHindar;
    this.mauHindar = false;
    const jurus = this.pakaiIrama ? this.denyutJurus-- > 0 : !!t('jurus');
    return {
      maju,
      samping: t('kanan') - t('kiri'),
      lari,
      jongkok: this.jongkok,
      lompat: !!t('lompat'),
      hindar,
      serang: !!t('serang'),
      tahan: !!t('tahan'),
      jurus,
      interaksi: !!t('interaksi'),
      irama: this.irama,
      putar: this.putar,
      angguk: this.angguk,
    };
  }

  private menahan(nama: NamaTombol): boolean {
    if (!this.aktif) return false;
    const kode = this.tombol[nama];
    return this.ditahan.has(kode) || (kode === 'ShiftLeft' && this.ditahan.has('ShiftRight'));
  }

  private gerakMouse(dx: number, dy: number): void {
    if (this.memberiIsyarat) {
      const [x, y] = [this.geser.x + dx, this.geser.y + dy];
      const kecil = Math.min(1, GESER_ISYARAT / Math.max(1, Math.hypot(x, y)));
      this.geser = { x: x * kecil, y: y * kecil };
      return;
    }
    if (this.memilih) {
      this.geser.x += dx;
      this.geser.y += dy;
      if (Math.hypot(this.geser.x, this.geser.y) < GESER_RODA) return;
      // Kiri untuk serang, atas untuk bertahan, kanan untuk lari.
      this.irama = -this.geser.y > Math.abs(this.geser.x) ? 1 : this.geser.x < 0 ? 0 : 2;
      this.geser = { x: 0, y: 0 };
      return;
    }
    const k = KEPEKAAN * this.kepekaan;
    this.putar -= dx * k;
    this.angguk = Math.min(ANGGUK_MAKS, Math.max(-ANGGUK_MAKS, this.angguk - dy * k));
  }

  private tekan(kode: string): void {
    if (this.tangkap(kode)) return;
    this.ditahan.add(kode);
    const t = this.tombol;
    const angka = /^Digit(\d)$/.exec(kode);
    if (angka) this.onAngka((Number(angka[1]) + 9) % 10);
    else if (kode === t.palsu) this.onPalsu();
    else if (kode === t.jongkok) this.jongkok = !this.jongkok;
    else if (kode === t.hindar) this.mauHindar = true;
    else if (kode === t.interaksi) this.onInteraksi();
    else if (kode === t.bicara) this.onBicara(true);
    else if (kode === t.tim) this.onTim(true);
    else if (kode === t.peta) this.onPeta();
    else if (kode === t.isyarat) {
      this.memberiIsyarat = true;
      this.geser = { x: 0, y: 0 };
    } else if (kode === t.jurus && this.pakaiIrama) {
      this.jurusSejak = performance.now();
      this.geser = { x: 0, y: 0 };
    } else if (kode === t.chat) {
      this.lepasSemua();
      this.onChat();
    }
  }

  private lepas(kode: string): void {
    this.ditahan.delete(kode);
    if (kode === this.tombol.bicara) this.onBicara(false);
    if (kode === this.tombol.tim) this.onTim(false);
    if (kode === this.tombol.isyarat && this.memberiIsyarat) {
      const { isyarat } = this;
      this.memberiIsyarat = false;
      if (isyarat) this.onIsyarat(isyarat);
    }
    if (kode === this.tombol.jurus && this.jurusSejak) {
      this.jurusSejak = 0;
      this.denyutJurus = 2;
    }
  }
}

function mengetik(t: EventTarget | null): boolean {
  return t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
}
