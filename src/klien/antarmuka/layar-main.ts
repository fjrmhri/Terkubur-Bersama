import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim, Senjata } from '../../bersama/perlengkapan';
import { sifatPemain } from '../../bersama/sifat';
import { JATUH } from '../../data/karakter';
import { KETERANGAN_TOMBOL, namaKode, type NamaTombol } from '../../data/kontrol';
import { DATA_JENIS, dataSenjata, IRAMA, NAMA_IRAMA, RARITY } from '../../data/senjata';
import { VOLUME } from '../../data/suara';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { StatusHost } from '../jaringan/sesi';
import type { PotretPemain } from '../jaringan/simulasi';
import type { ModeBicara } from '../suara/mikrofon';
import { ikonIrama, ikonTanda } from './ikon';
import type { LayarEkspedisi } from './layar-ekspedisi';
import { angka, kartuSenjata } from './kartu-senjata';
import { pilihanMode } from './layar-lobi';
import { Lilin } from './lilin';
import type { Petunjuk } from './petunjuk';
import { Telinga } from './telinga';
import { el } from './unsur';

export interface KeadaanHud {
  dt: number;
  jarakSuara: number;
  pemain: readonly PotretPemain[];
  saya: PotretPemain | undefined;
  /** Stamina dan jeda jurus dari prediksi sendiri, supaya langsung terasa. */
  stamina: number;
  staminaMaks: number;
  jedaJurus: number;
  /** Senjata di meja yang sedang dilihat. */
  tawaran: Senjata | null;
  /** Benda lain yang sedang dilihat. */
  petunjuk: Petunjuk | null;
  roda: { terbuka: boolean; irama: number };
}

interface BarisTeman {
  unsur: HTMLElement;
  nyawa: HTMLElement;
  keterangan: HTMLElement;
}

/** HUD dan menu selama berada di ruangan. */
export class LayarMain {
  readonly unsur: HTMLElement;
  readonly tempatObrolan = el('div');
  onLanjut: () => void = () => {};
  onMode: (m: ModeBicara) => void = () => {};
  onBisukan: (id: number) => void = () => {};
  onKeluar: () => void = () => {};
  private readonly telinga = new Telinga();
  private readonly nyawa = new Lilin('Nyawa', '#b5452f');
  private readonly stamina = new Lilin('Stamina', '#c9b583');
  private readonly teman = el('ul', { class: 'anggota teman' });
  private readonly barisTeman = new Map<number, BarisTeman>();
  private readonly mik = el('p', { class: 'mik' });
  private readonly luka = el('div', { class: 'luka' });
  private readonly bidik = el('div', { class: 'bidik' });
  private readonly senjata = el('section', { class: 'senjata', 'aria-label': 'Senjata' });
  private readonly jurus = el('div', { class: 'jurus' });
  private readonly sisaJurus = el('span', { class: 'sisa' });
  private readonly iramaAktif = el('ul', { class: 'irama-aktif' });
  private readonly tawaran = el('div', { class: 'tawaran', role: 'status' });
  private readonly roda = el('div', { class: 'roda' }, ...IRAMA.map((i) => el('div', { class: `irama ${i}` }, ikonIrama(i), el('span', {}, NAMA_IRAMA[i]))));
  private readonly petunjuk = el('p', { class: 'petunjuk', role: 'status', hidden: true });
  private readonly kabar = el('ul', { class: 'kabar', role: 'status' });
  private petunjukLalu = '';
  private readonly gugur = el('div', { class: 'gugur', role: 'status' });
  /** Browser hanya mengunci kursor setelah pemain mengeklik, jadi yang dimulai host perlu diajak dulu. */
  private readonly ajakan = el('button', { type: 'button', class: 'ajakan', id: 'ajakan', click: () => this.onLanjut() }, 'Permainan dimulai. Klik untuk bangun.');
  private readonly menu: HTMLElement;
  private readonly tuts = el('dl', { class: 'tuts' });
  private readonly tempatMode = el('div');
  private readonly daftarBisu = el('ul', { class: 'anggota' });
  private tawaranKini: Senjata | null = null;
  private tombol: Record<NamaTombol, string> | null = null;
  private cooldown = 1;
  private waktu = 0;
  private sisaGugur = 0;

  constructor(private readonly ekspedisi: LayarEkspedisi) {
    this.telinga.svg.classList.add('telinga');
    this.menu = el('div', { class: 'menu', role: 'dialog', 'aria-label': 'Menu' },
      el('div', { class: 'lembar' },
        el('h2', { class: 'penuh' }, 'Terkubur Bersama'),
        el('section', {}, this.tuts),
        el('section', {}, this.tempatMode, this.daftarBisu),
        el('div', { class: 'sebaris penuh' },
          el('button', { type: 'button', class: 'tombol utama', id: 'lanjut', click: () => this.onLanjut() }, 'Lanjutkan'),
          el('button', { type: 'button', class: 'tombol', click: () => this.onKeluar() }, 'Keluar dari tim'),
        ),
      ),
    );
    this.unsur = el('main', { class: 'layar main' },
      this.luka, this.bidik, this.teman,
      el('div', { class: 'tengah-bawah' }, this.nyawa.unsur, this.telinga.svg, this.stamina.unsur),
      this.mik, this.senjata, this.tawaran, this.petunjuk, this.kabar, this.roda, this.gugur, this.ekspedisi.panel, this.ekspedisi.petaKini, this.ekspedisi.unsur, this.tempatObrolan, this.menu, this.ajakan,
    );
    this.ajakan.hidden = this.tawaran.hidden = this.roda.hidden = this.gugur.hidden = true;
  }

  aturTombol(tombol: Record<NamaTombol, string>): void {
    this.tombol = tombol;
    const gerak = (['maju', 'kiri', 'mundur', 'kanan'] as const).map((n) => namaKode(tombol[n])).join(' ');
    const sisa = (Object.keys(tombol) as NamaTombol[]).filter((n) => !['maju', 'kiri', 'mundur', 'kanan'].includes(n));
    this.tuts.replaceChildren(
      el('dt', {}, gerak), el('dd', {}, 'Bergerak'),
      ...sisa.flatMap((n) => [el('dt', {}, namaKode(tombol[n])), el('dd', {}, KETERANGAN_TOMBOL[n])]),
      el('dt', {}, 'Esc'), el('dd', {}, 'Membuka menu ini'),
    );
  }

  aturMenu(terbuka: boolean): void {
    this.menu.hidden = !terbuka;
    this.ajakan.hidden = true;
  }

  ajak(): void {
    this.menu.hidden = true;
    this.ajakan.hidden = false;
  }

  aturMode(mode: ModeBicara): void {
    this.tempatMode.replaceChildren(pilihanMode('mode-menu', mode, (m) => this.onMode(m)));
  }

  perbaruiAnggota(anggota: readonly Anggota[], idSaya: number, bisu: (id: number) => boolean): void {
    const lain = anggota.filter((a) => a.id !== idSaya);
    this.barisTeman.clear();
    this.teman.replaceChildren(
      ...lain.map((a) => {
        const nyawa = el('i', {});
        const keterangan = el('span', { class: 'keterangan' });
        const unsur = el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` },
          el('span', { class: 'api' }),
          el('span', { class: 'isi' }, el('span', { class: 'nama' }, a.nama), el('span', { class: 'bar' }, nyawa)),
          keterangan,
        );
        this.barisTeman.set(a.id, { unsur, nyawa, keterangan });
        return unsur;
      }),
    );
    this.daftarBisu.replaceChildren(
      ...lain.map((a) =>
        el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` },
          el('span', { class: 'sebaris' }, el('span', { class: 'api' }), el('span', { class: 'nama' }, a.nama)),
          el('button', { type: 'button', class: 'tombol kecil', click: () => this.onBisukan(a.id) }, bisu(a.id) ? 'Bunyikan' : 'Bisukan'),
        ),
      ),
    );
  }

  aturTim(tim: KeadaanTim, idSaya: number): void {
    const s = tim.pemain[idSaya]?.senjata;
    for (const [id, b] of this.barisTeman) {
      const milik = tim.pemain[id]?.senjata;
      b.keterangan.replaceChildren(...(milik ? [ikonTanda(milik.tanda), DATA_JENIS[dataSenjata(milik.id).jenis].nama] : []));
    }
    this.senjata.hidden = !s;
    if (!s) return;
    const data = dataSenjata(s.id);
    const jenis = DATA_JENIS[data.jenis];
    this.cooldown = jenis.jurus.cooldown * sifatPemain(tim, idSaya).cooldown;
    this.jurus.replaceChildren(el('kbd', {}, namaKode(this.tombol?.jurus ?? 'KeyQ')), this.sisaJurus);
    this.senjata.replaceChildren(
      el('div', { class: 'nama-senjata' },
        el('strong', { style: `color:${RARITY[s.rarity].warna}` }, data.nama),
        el('span', { class: 'baris-tanda' }, ikonTanda(s.tanda), `Level ${s.level}`),
        el('span', { class: 'redup' }, jenis.jurus.nama),
      ),
      this.jurus,
      this.iramaAktif,
    );
  }

  aturMikrofon(keadaan: { ada: boolean; terbuka: boolean; mode: ModeBicara }): void {
    const teks = !keadaan.ada ? 'Tanpa mikrofon' : keadaan.mode === 'tekan' ? namaKode(this.tombol?.bicara ?? 'KeyV') : '';
    if (this.mik.textContent !== teks) this.mik.textContent = teks;
    this.mik.classList.toggle('nyala', keadaan.ada && keadaan.terbuka);
  }

  gerak(k: KeadaanHud): void {
    this.waktu += k.dt;
    this.telinga.atur(k.jarakSuara, k.dt);
    this.nyawa.atur(k.saya?.nyawa ?? 1, k.saya?.nyawaMaks ?? 1, k.dt, this.waktu, k.saya?.perisai ?? 0);
    this.stamina.atur(k.stamina, k.staminaMaks, k.dt, this.waktu + 3);
    const sisa = Math.max(0, k.jedaJurus);
    this.jurus.style.setProperty('--sisa', String(Math.min(1, sisa / this.cooldown)));
    this.jurus.classList.toggle('siap', sisa <= 0);
    const teks = sisa > 0 ? angka(Math.ceil(sisa), 0) : '';
    if (this.sisaJurus.textContent !== teks) this.sisaJurus.textContent = teks;

    const irama = IRAMA.filter((_, i) => (k.saya?.irama ?? 0) & (1 << i));
    if (this.iramaAktif.childElementCount !== irama.length || this.iramaAktif.dataset.isi !== irama.join()) {
      this.iramaAktif.dataset.isi = irama.join();
      this.iramaAktif.replaceChildren(...irama.map((i) => el('li', {}, ikonIrama(i), NAMA_IRAMA[i])));
    }
    if (k.tawaran !== this.tawaranKini) {
      this.tawaranKini = k.tawaran;
      this.tawaran.hidden = !k.tawaran;
      if (k.tawaran) this.tawaran.replaceChildren(kartuSenjata(k.tawaran, el('p', { class: 'ajak-ambil' }, el('kbd', {}, namaKode(this.tombol?.interaksi ?? 'KeyE')), 'Ambil')));
    }
    this.tampilkanPetunjuk(k.petunjuk);
    this.roda.hidden = !k.roda.terbuka;
    [...this.roda.children].forEach((u, i) => u.classList.toggle('dipilih', i === k.roda.irama));

    this.sisaGugur = k.saya?.jatuh ? this.sisaGugur - k.dt : JATUH.lama;
    this.gugur.hidden = !k.saya?.jatuh;
    if (k.saya?.jatuh) this.gugur.textContent = `Kamu gugur. Bangkit dalam ${Math.max(1, Math.ceil(this.sisaGugur))} detik.`;

    for (const [id, b] of this.barisTeman) {
      const p = k.pemain.find((q) => q.id === id);
      b.unsur.classList.toggle('bicara', (p?.volume ?? 0) >= VOLUME.ambang);
      b.unsur.classList.toggle('redup', !p || p.jatuh);
      b.nyawa.style.width = `${p ? (p.nyawa / p.nyawaMaks) * 100 : 0}%`;
    }
  }

  /** Kabar singkat untuk seluruh tim, misalnya isi peti. */
  beriKabar(teks: string): void {
    if (!teks) return;
    const baris = el('li', {}, teks);
    this.kabar.append(baris);
    while (this.kabar.childElementCount > 3) this.kabar.firstElementChild!.remove();
    setTimeout(() => baris.remove(), 4_000);
  }

  private tampilkanPetunjuk(p: Petunjuk | null): void {
    const kunci = p ? `${p.bisa}${p.teks}` : '';
    if (kunci !== this.petunjukLalu) {
      this.petunjukLalu = kunci;
      this.petunjuk.hidden = !p;
      if (p) this.petunjuk.replaceChildren(...(p.bisa ? [p.tahan ? 'Tahan ' : '', el('kbd', {}, namaKode(this.tombol?.interaksi ?? 'KeyE'))] : []), el('span', {}, p.teks));
    }
    this.petunjuk.style.setProperty('--kerja', String(p?.kerja ?? 0));
  }

  terpukul(): void {
    this.luka.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
  }

  /** Titik bidik melebar sebentar saat serangan sendiri mengenai musuh. */
  mengenai(keras: boolean): void {
    const warna = keras ? '#e3b04b' : '#e6dcc8';
    this.bidik.animate([{ transform: `scale(${keras ? 3.4 : 2.4})`, background: warna }, { transform: 'scale(1)' }], { duration: 190, easing: 'ease-out' });
  }
}

export function teksStatus(terputus: boolean, status: StatusHost): string {
  if (terputus) return 'Sambungan ke server putus. Menyambung lagi…';
  if (status === 'menyambung') return 'Menyambung ke host…';
  if (status === 'gagal') return 'Koneksi langsung ke host gagal. Jaringanmu atau jaringan host mungkin memblokirnya. Coba jaringan lain.';
  return '';
}
