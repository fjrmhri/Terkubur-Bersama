import type { Anggota } from '../../bersama/pesan';
import { durabilityMaks } from '../../bersama/armor';
import { adalahHantu, type Armor, type Barang, type Bawaan, type KeadaanTim } from '../../bersama/perlengkapan';
import { anomaliTerasa, sifatPemain } from '../../bersama/sifat';
import type { TandaAktif } from '../../bersama/tanda';
import { dataAnomali, type IdAnomali } from '../../data/anomali';
import { dataArmor } from '../../data/armor';
import { dataBekal, RAMUAN } from '../../data/bekal';
import { dataMonster } from '../../data/monster';
import { dataBos, type IdBos } from '../../data/bos';
import { ATURAN_BUNYI } from '../../data/bunyi';
import { DATA_DEBUFF, DEBUFF } from '../../data/debuff';
import { ISYARAT, TEKS_ISYARAT, type Isyarat } from '../../data/isyarat';
import { JATUH } from '../../data/karakter';
import { namaKode, type NamaTombol } from '../../data/kontrol';
import { DATA_JENIS, dataSenjata, IRAMA, NAMA_IRAMA, RARITY, type JenisSenjata } from '../../data/senjata';
import { VOLUME } from '../../data/suara';
import { NAMA_TANDA } from '../../data/tanda';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { StatusHost } from '../jaringan/sesi';
import type { PotretPemain } from '../jaringan/simulasi';
import type { ModeBicara } from '../suara/mikrofon';
import { ikonAnomali, ikonArmor, ikonBekal, ikonDebuff, ikonIrama, ikonIsyarat, ikonTanda } from './ikon';
import { kartuBarang } from './kartu-armor';
import type { LayarEkspedisi } from './layar-ekspedisi';
import { angka } from './kartu-senjata';
import { pilihanMode } from './layar-lobi';
import { Lilin } from './lilin';
import { PenunjukBunyi } from './penunjuk-bunyi';
import { PenunjukLuka } from './penunjuk-luka';
import type { Petunjuk } from './petunjuk';
import { Telinga } from './telinga';
import { pasTinggi } from './pas-layar';
import { el, tombolSalin } from './unsur';

export interface KeadaanHud {
  dt: number;
  jarakSuara: number;
  pemain: readonly PotretPemain[];
  saya: PotretPemain | undefined;
  /** Stamina dan jeda jurus dari prediksi sendiri, supaya langsung terasa. */
  stamina: number;
  staminaMaks: number;
  jedaJurus: number;
  /** Senjata atau armor di meja yang sedang dilihat. */
  tawaran: Barang | null;
  /** Benda lain yang sedang dilihat. */
  petunjuk: Petunjuk | null;
  roda: { terbuka: boolean; irama: number };
  isyarat: { terbuka: boolean; pilih: Isyarat | null };
  /** Bos yang sedang dilawan. */
  bos: BosHud | null;
  /** Voice tim sedang tertutup teriakan bos. */
  bungkam: boolean;
  /** Baris keadaan mini game, duel, atau siapa yang sedang memburu pemain ini. */
  permainan: string;
  /** Pergeseran titik bidik dari tengah layar, dalam piksel. */
  bidik: { x: number; y: number };
  /** Arah pandang, untuk memutar penunjuk serangan. */
  putar: number;
  /** Kuat denyut peringatan nyawa rendah, 0 sampai 1. */
  denyut: number;
}

export interface BosHud {
  jenis: IdBos;
  /** Dua angka untuk bos kembar. */
  nyawa: readonly number[];
  nyawaMaks: number;
  /** Sisa lapisan pelindungnya, 0 sampai 1. */
  lapis: number;
}

/** Perintah saat bos memakai mekanik yang harus dijawab seluruh tim. */
/** Lama peringatan tampil besar, dalam detik. */
const LAMA_PERINGATAN_PENUH = 4;
/** Milidetik efek anomali yang baru berlaku ikut dituliskan. */
const LAMA_ANOMALI_BARU = 9_000;
const PERINGATAN = {
  diam: ['Diam', 'Jangan bicara, berjalan, atau menyerang. Jongkok masih aman.'],
  runtuh: ['Atap runtuh', 'Lari ke dalam lingkaran cahaya di pilar.'],
  salin: ['Siapa temanmu?', 'Bicaralah, tulis chat, atau beri isyarat. Yang palsu tidak bisa menjawab.'],
  salinSendiri: ['Mereka memakai wajahmu', 'Hancurkan semua salinan sebelum waktunya habis.'],
} as const;

interface BarisTeman {
  unsur: HTMLElement;
  nyawa: HTMLElement;
  keterangan: HTMLElement;
}

function teksHantu(b: Bawaan, tim: KeadaanTim, sebab: string): string {
  if (Object.values(tim.pemain).every(adalahHantu)) return sebab && `Kamu gugur${sebab}.`;
  if (b.hantu) return `Kamu gugur${sebab}. Temanmu bisa menghidupkanmu di altar kebangkitan.`;
  return 'Kamu datang di tengah dungeon. Melayanglah bersama tim sampai Ruang Persenjataan berikutnya.';
}

const teksTanda = (t: TandaAktif) => `${NAMA_TANDA[t.tanda]} ${t.besar ? 'besar' : 'kecil'}`;

/** HUD dan menu selama berada di ruangan. */
/** Jarak kartu barang dari keterangan senjata sendiri di bawahnya, termasuk tepi layar. */
const TEPI_TAWARAN = 48;

export class LayarMain {
  readonly unsur: HTMLElement;
  readonly tempatObrolan = el('div');
  readonly bunyi = new PenunjukBunyi();
  readonly asalLuka = new PenunjukLuka();
  onLanjut: () => void = () => {};
  onMode: (m: ModeBicara) => void = () => {};
  onBisukan: (id: number) => void = () => {};
  onKeluar: () => void = () => {};
  onPengaturan: () => void = () => {};
  private readonly telinga = new Telinga();
  private readonly nyawa = new Lilin('Nyawa', '#b5452f');
  private readonly stamina = new Lilin('Stamina', '#c9b583');
  private readonly teman = el('ul', { class: 'anggota teman' });
  private readonly barisTeman = new Map<number, BarisTeman>();
  private readonly mik = el('p', { class: 'mik' });
  private readonly luka = el('div', { class: 'luka' });
  private readonly sekarat = el('div', { class: 'sekarat', 'aria-hidden': 'true' });
  private readonly bidik = el('div', { class: 'bidik' });
  private readonly senjata = el('section', { class: 'senjata', 'aria-label': 'Senjata' });
  private readonly jurus = el('div', { class: 'jurus' });
  private readonly sisaJurus = el('span', { class: 'sisa' });
  private readonly palsu = el('div', { class: 'jurus kecil', hidden: true });
  private readonly sisaPalsu = el('span', { class: 'sisa' });
  private readonly iramaAktif = el('ul', { class: 'irama-aktif' });
  private readonly armor = el('p', { class: 'armor-saya', hidden: true });
  private readonly anomali = el('ul', { class: 'anomali', 'aria-label': 'Anomali' });
  private anomaliLalu: readonly IdAnomali[] = [];
  private redupAnomali?: ReturnType<typeof setTimeout>;
  private readonly bekal = el('ul', { class: 'bekal', 'aria-label': 'Bekal' });
  private readonly pengaruh = el('ul', { class: 'pengaruh', role: 'status' });
  private readonly tawaran = el('div', { class: 'tawaran', role: 'status' });
  private readonly roda = el('div', { class: 'roda' }, ...IRAMA.map((i) => el('div', { class: `irama ${i}` }, ikonIrama(i), el('span', {}, NAMA_IRAMA[i]))));
  private readonly rodaIsyarat = el('div', { class: 'roda isyarat', hidden: true }, ...ISYARAT.map((i) => el('div', { class: `irama ${i}` }, ikonIsyarat(i), el('span', {}, TEKS_ISYARAT[i]))));
  private readonly nyawaBos = [el('i', {}), el('i', {})];
  private readonly hitungBangkit = el('span', { class: 'bangkit' });
  private readonly bos = el('div', { class: 'bos', role: 'status', hidden: true });
  private readonly lapisBos = el('i', {});
  private bosTampil: IdBos | null = null;
  private readonly sisaPeringatan = el('i', {});
  private readonly judulBahaya = el('strong', {});
  private readonly teksBahaya = el('span', {});
  private readonly peringatan = el('div', { class: 'peringatan', role: 'alert', hidden: true }, this.judulBahaya, this.teksBahaya, el('span', { class: 'bar' }, this.sisaPeringatan));
  private lamaPeringatan = 0;
  private waktuPeringatan = 0;
  /** Kembaran bos yang tumbang dan sisa waktunya sebelum bangkit. */
  private bangkit: { id: number; sisa: number } | null = null;
  private readonly petunjuk = el('p', { class: 'petunjuk', role: 'status', hidden: true });
  private readonly permainan = el('p', { class: 'permainan', role: 'status' });
  private readonly kabar = el('ul', { class: 'kabar', role: 'status' });
  private petunjukLalu = '';
  private readonly absen = el('ul', { class: 'absen' });
  private readonly hantu = el('p', { class: 'hantu-saya', role: 'status', hidden: true });
  private readonly gugur = el('div', { class: 'gugur', role: 'status' });
  /** Browser hanya mengunci kursor setelah pemain mengeklik, jadi yang dimulai host perlu diajak dulu. */
  private readonly ajakan = el('button', { type: 'button', class: 'ajakan', id: 'ajakan', click: () => this.onLanjut() });
  private readonly menu: HTMLElement;
  private readonly simpanan = el('p', { class: 'redup', id: 'simpanan', role: 'status' });
  private readonly kode = el('b', {});
  private readonly tempatMode = el('div');
  private mode: ModeBicara | null = null;
  private readonly daftarBisu = el('ul', { class: 'anggota' });
  private readonly bagianTim = el('section', { hidden: true }, el('h3', {}, 'Teman'), this.daftarBisu);
  /** `undefined` berarti kartunya harus disusun ulang atau disembunyikan. */
  private tawaranKini: Barang | null | undefined = null;
  /** Sisa Lempar Ulang yang bisa dipakai sekarang. */
  private acakUlang = 0;
  private jenisSaya: JenisSenjata | null = null;
  private armorSaya: Armor | null = null;
  private armorTampil = '';
  private jedaPalsu = 1;
  private tombol: Record<NamaTombol, string> | null = null;
  private cooldown = 1;
  private waktu = 0;
  private sisaGugur = 0;
  private sebabGugur = '';
  /** Penyebab gugur bisa tiba setelah keadaan timnya. */
  private tulisHantu: () => void = () => {};
  private faseJantung = 0;

  constructor(private readonly ekspedisi: LayarEkspedisi, private readonly markas: HTMLElement, private readonly modeBangun: HTMLElement, private readonly petunjukBaru: HTMLElement) {
    this.telinga.svg.classList.add('telinga');
    this.menu = el('div', { class: 'menu jeda', role: 'dialog', 'aria-label': 'Menu' },
      el('div', { class: 'lembar' },
        el('h2', {}, 'Terkubur Bersama'),
        el('div', { class: 'tumpuk' },
          el('button', { type: 'button', class: 'tombol utama', id: 'lanjut', click: () => this.onLanjut() }, 'Lanjutkan'),
          el('button', { type: 'button', class: 'tombol', id: 'pengaturan', click: () => this.onPengaturan() }, 'Pengaturan'),
          el('button', { type: 'button', class: 'tombol', id: 'keluar', click: () => this.onKeluar() }, 'Keluar dari tim'),
        ),
        el('section', { class: 'tersimpan' }, el('p', {}, 'Tim ', this.kode), tombolSalin(this.kode), this.simpanan),
        this.tempatMode,
        this.bagianTim,
      ),
    );
    this.unsur = el('main', { class: 'layar main' },
      el('div', { class: 'tabir-hantu' }), this.sekarat, this.luka, this.bidik, this.bunyi.lingkar, this.bunyi.teks, this.asalLuka.unsur, el('div', { class: 'tim' }, this.teman, this.absen),
      el('div', { class: 'tengah-bawah' }, this.nyawa.unsur, this.telinga.svg, this.stamina.unsur),
      this.petunjukBaru, this.pengaruh, this.bekal, this.anomali, this.mik, this.senjata, this.tawaran, this.petunjuk, this.permainan, this.modeBangun, this.kabar, this.bos, this.peringatan, this.roda, this.rodaIsyarat, this.hantu, this.gugur, this.ekspedisi.panel, this.ekspedisi.petaKini, this.ekspedisi.unsur, this.markas, this.tempatObrolan, this.menu, this.ajakan,
    );
    this.ajakan.hidden = this.tawaran.hidden = this.roda.hidden = this.gugur.hidden = true;
  }

  aturTombol(tombol: Record<NamaTombol, string>): void {
    this.tombol = tombol;
    if (this.mode) this.aturMode(this.mode);
  }

  aturMenu(terbuka: boolean): void {
    this.menu.hidden = !terbuka;
    this.ajakan.hidden = true;
  }

  /** `kapan` bernilai null kalau simpanan itu sudah ada sebelum pemain masuk. */
  aturSimpanan(kode: string, ada: boolean, kapan: Date | null, ekspedisi: boolean): void {
    this.kode.textContent = kode;
    const pukul = kapan ? ` pukul ${kapan.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}` : '';
    const teks = !ada ? 'Kemajuan belum tersimpan.' : `Kemajuan tersimpan${pukul}.${ekspedisi ? ' Kalau semua keluar sekarang, ekspedisi bisa diteruskan dari awal dungeon ini.' : ''}`;
    if (this.simpanan.textContent !== teks) this.simpanan.textContent = teks;
  }

  ajak(teks: string): void {
    this.menu.hidden = true;
    this.ajakan.textContent = teks;
    this.ajakan.hidden = false;
  }

  aturMode(mode: ModeBicara): void {
    this.mode = mode;
    this.tempatMode.replaceChildren(pilihanMode('mode-menu', mode, (m) => this.onMode(m), this.tombol?.bicara));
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
    this.bagianTim.hidden = !lain.length;
    this.daftarBisu.replaceChildren(
      ...lain.map((a) =>
        el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` },
          el('span', { class: 'sebaris' }, el('span', { class: 'api' }), el('span', { class: 'nama' }, a.nama)),
          el('button', { type: 'button', class: 'tombol kecil', click: () => this.onBisukan(a.id) }, bisu(a.id) ? 'Bunyikan' : 'Bisukan'),
        ),
      ),
    );
  }

  aturTim(tim: KeadaanTim, idSaya: number, acakUlang: number): void {
    this.acakUlang = acakUlang;
    this.tawaranKini = undefined;
    const saya = tim.pemain[idSaya];
    const s = saya?.senjata;
    const sifat = sifatPemain(tim, idSaya);
    for (const [id, b] of this.barisTeman) {
      if (adalahHantu(tim.pemain[id])) {
        b.keterangan.replaceChildren('Hantu');
        continue;
      }
      const milik = tim.pemain[id]?.senjata;
      const { tanda } = sifatPemain(tim, id);
      b.keterangan.replaceChildren(...(milik ? [DATA_JENIS[dataSenjata(milik.id).jenis].nama] : []), ...(tanda ? [ikonTanda(tanda.tanda), teksTanda(tanda)] : []));
    }
    this.absen.replaceChildren(...Object.keys(tim.ekspedisi?.absen ?? {}).map((nama) => el('li', {}, `${nama} terputus. Bawaannya disimpan.`)));
    const melayang = adalahHantu(saya);
    this.unsur.classList.toggle('hantu', melayang);
    this.hantu.hidden = !melayang;
    this.tulisHantu = () => {
      if (melayang) this.hantu.textContent = teksHantu(saya!, tim, this.sebabGugur);
    };
    this.tulisHantu();
    this.aturAnomali(tim, idSaya);
    this.bekal.replaceChildren(...(saya?.bekal ?? []).flatMap((b, i) => (b ? [el('li', { title: dataBekal(b).nama }, el('kbd', {}, String((i + 1) % 10)), ikonBekal(b))] : [])));
    this.jenisSaya = sifat.jenis;
    this.armorSaya = saya?.armor ?? null;
    this.armorTampil = '';
    this.palsu.hidden = !sifat.daya.suaraPalsu;
    this.jedaPalsu = sifat.daya.suaraPalsu?.jeda ?? 1;
    this.senjata.hidden = !s;
    if (!s) return;
    const data = dataSenjata(s.id);
    const jenis = DATA_JENIS[data.jenis];
    this.cooldown = jenis.jurus.cooldown * sifat.cooldown;
    this.palsu.replaceChildren(el('kbd', {}, namaKode(this.tombol?.palsu ?? 'KeyX')), this.sisaPalsu);
    this.jurus.replaceChildren(el('kbd', {}, namaKode(this.tombol?.jurus ?? 'KeyQ')), this.sisaJurus);
    this.senjata.replaceChildren(
      el('div', { class: 'nama-senjata' },
        el('strong', { style: `color:${RARITY[s.rarity].warna}` }, data.nama),
        el('span', { class: 'baris-tanda' }, ikonTanda(s.tanda), `Level ${s.level}`),
        el('span', { class: 'redup' }, jenis.jurus.nama),
        sifat.tanda && el('span', { class: `baris-tanda tanda-saya ${sifat.tanda.besar ? 'besar' : ''}` }, ikonTanda(sifat.tanda.tanda), teksTanda(sifat.tanda)),
      ),
      el('div', { class: 'para-jurus' }, this.jurus, this.palsu),
      this.armor,
      this.iramaAktif,
    );
  }

  private aturAnomali(tim: KeadaanTim, idSaya: number): void {
    const terasa = anomaliTerasa(tim, idSaya);
    const bekal = tim.pemain[idSaya]?.bekal ?? [];
    const berlaku = tim.babak === 'dungeon' ? (tim.ekspedisi?.anomali ?? []) : [];
    if (berlaku.some((a) => !this.anomaliLalu.includes(a))) {
      this.anomali.classList.add('baru');
      clearTimeout(this.redupAnomali);
      this.redupAnomali = setTimeout(() => this.anomali.classList.remove('baru'), LAMA_ANOMALI_BARU);
    }
    this.anomaliLalu = berlaku;
    this.anomali.replaceChildren(...berlaku.map((a) => {
      const { nama, efek, penangkal } = dataAnomali(a);
      const kena = terasa.includes(a);
      const slot = penangkal ? bekal.indexOf(penangkal) : -1;
      const cara = !penangkal ? ['Tanpa penangkal'] : !kena ? [`Ditangkal ${dataBekal(penangkal).nama}`] : slot < 0 ? [`Penangkal: ${dataBekal(penangkal).nama}`] : [el('kbd', {}, String((slot + 1) % 10)), ` ${dataBekal(penangkal).nama}`];
      return el('li', { class: kena ? 'kena' : 'ditangkal', title: efek }, el('span', {}, el('b', {}, nama), el('small', { class: 'efek' }, efek), el('small', {}, ...cara)), ikonAnomali(a));
    }));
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

    const sisaPalsu = k.saya?.jedaPalsu ?? 0;
    this.palsu.style.setProperty('--sisa', String(Math.min(1, sisaPalsu / this.jedaPalsu)));
    this.palsu.classList.toggle('siap', sisaPalsu <= 0);
    const teksPalsu = sisaPalsu > 0 ? angka(Math.ceil(sisaPalsu), 0) : '';
    if (this.sisaPalsu.textContent !== teksPalsu) this.sisaPalsu.textContent = teksPalsu;
    this.tampilkanArmor(k.saya?.armor ?? 0);
    const isi = `${k.saya?.debuff ?? 0}:${k.saya?.ramuan ?? 0}:${k.saya?.sembunyi}:${k.bungkam}`;
    if (this.pengaruh.dataset.isi !== isi) {
      this.pengaruh.dataset.isi = isi;
      this.pengaruh.replaceChildren(
        ...(k.bungkam ? [el('li', {}, ikonDebuff('tuli'), 'Voice tertutup')] : []),
        ...DEBUFF.filter((_, i) => (k.saya?.debuff ?? 0) & (1 << i)).map((d) => el('li', { title: DATA_DEBUFF[d].efek }, ikonDebuff(d), DATA_DEBUFF[d].nama)),
        ...RAMUAN.filter((_, i) => (k.saya?.ramuan ?? 0) & (1 << i)).map((r) => el('li', { class: 'baik', title: dataBekal(r).efek }, ikonBekal(r), dataBekal(r).nama)),
        ...(k.saya?.sembunyi ? [el('li', { class: 'baik' }, ikonTanda('bayangan'), 'Tidak terlihat')] : []),
      );
    }

    this.asalLuka.gerak(k.dt, k.putar);
    this.denyutkan(k);

    const irama = IRAMA.filter((_, i) => (k.saya?.irama ?? 0) & (1 << i));
    if (this.iramaAktif.childElementCount !== irama.length || this.iramaAktif.dataset.isi !== irama.join()) {
      this.iramaAktif.dataset.isi = irama.join();
      this.iramaAktif.replaceChildren(...irama.map((i) => el('li', {}, ikonIrama(i), NAMA_IRAMA[i])));
    }
    if (k.tawaran !== this.tawaranKini) {
      this.tawaranKini = k.tawaran;
      this.tawaran.hidden = !k.tawaran;
      if (k.tawaran) this.tawaran.replaceChildren(kartuBarang(k.tawaran, this.jenisSaya, el('div', { class: 'ajak-ambil' }, el('kbd', {}, namaKode(this.tombol?.interaksi ?? 'KeyE')), 'Ambil',
        ...(this.acakUlang ? [el('kbd', {}, namaKode(this.tombol?.putar ?? 'KeyR')), `Acak ulang meja, sisa ${this.acakUlang}`] : []))));
      if (k.tawaran) {
        this.tawaran.style.zoom = '1';
        pasTinggi(this.tawaran, innerHeight - this.tawaran.offsetTop - this.senjata.offsetHeight - TEPI_TAWARAN);
      }
    }
    this.tampilkanPetunjuk(k.petunjuk);
    if (this.permainan.textContent !== k.permainan) this.permainan.textContent = k.permainan;
    this.permainan.hidden = !k.permainan;
    this.bidik.style.translate = k.bidik.x || k.bidik.y ? `${k.bidik.x}px ${k.bidik.y}px` : '';
    this.roda.hidden = !k.roda.terbuka;
    [...this.roda.children].forEach((u, i) => u.classList.toggle('dipilih', i === k.roda.irama));
    this.rodaIsyarat.hidden = !k.isyarat.terbuka;
    ISYARAT.forEach((s, i) => this.rodaIsyarat.children[i]!.classList.toggle('dipilih', s === k.isyarat.pilih));
    if (this.bangkit && (this.bangkit.sisa -= k.dt) <= 0) this.bangkit = null;
    this.tampilkanBos(k.bos);
    this.waktuPeringatan = Math.max(0, this.waktuPeringatan - k.dt);
    this.peringatan.hidden = this.waktuPeringatan <= 0;
    this.peringatan.classList.toggle('ringkas', this.lamaPeringatan - this.waktuPeringatan > LAMA_PERINGATAN_PENUH);
    if (this.waktuPeringatan > 0) this.sisaPeringatan.style.width = `${(this.waktuPeringatan / this.lamaPeringatan) * 100}%`;

    this.sisaGugur = k.saya?.jatuh ? this.sisaGugur - k.dt : JATUH.lama;
    this.gugur.hidden = !k.saya?.jatuh;
    if (k.saya?.jatuh) this.gugur.textContent = `Kamu gugur${this.sebabGugur}. Bangkit dalam ${Math.max(1, Math.ceil(this.sisaGugur))} detik.`;

    for (const [id, b] of this.barisTeman) {
      const p = k.pemain.find((q) => q.id === id);
      b.unsur.classList.toggle('bicara', (p?.volume ?? 0) >= VOLUME.ambang);
      b.unsur.classList.toggle('redup', !p || p.jatuh || p.hantu);
      b.nyawa.style.width = `${p ? (p.nyawa / p.nyawaMaks) * 100 : 0}%`;
    }
  }

  /** Perintah besar di tengah layar dengan sisa waktunya. Lama nol berarti bahayanya lewat. */
  peringatkan(jenis: keyof typeof PERINGATAN, lama: number): void {
    this.lamaPeringatan = this.waktuPeringatan = lama;
    [this.judulBahaya.textContent, this.teksBahaya.textContent] = PERINGATAN[jenis];
  }

  /** Waktu peringatan yang sedang tampil terpotong. */
  potongPeringatan(sisa: number): void {
    this.waktuPeringatan = Math.min(this.waktuPeringatan, sisa);
  }

  /** Kembaran bos tumbang dan akan bangkit setelah `lama` detik. */
  tumbangkan(id: number, lama: number): void {
    this.bangkit = lama ? { id, sisa: lama } : null;
  }

  private tampilkanBos(b: KeadaanHud['bos']): void {
    this.bos.hidden = !b;
    if (!b) return;
    const { nama, fase, kembar } = dataBos(b.jenis);
    if (b.jenis !== this.bosTampil) {
      this.bosTampil = b.jenis;
      const berlapis = !!dataMonster(b.jenis).lapis;
      this.bos.replaceChildren(
        el('strong', {}, nama),
        ...(kembar ? this.nyawaBos : this.nyawaBos.slice(0, 1)).map((n) => el('span', { class: 'bar' }, n, ...fase.slice(1).map((f) => el('b', { style: `left:${f.mulai * 100}%` })))),
        ...(berlapis ? [el('span', { class: 'bar lapis' }, this.lapisBos)] : []),
        this.hitungBangkit,
      );
    }
    this.nyawaBos.forEach((n, i) => (n.style.width = `${((b.nyawa[i] ?? 0) / b.nyawaMaks) * 100}%`));
    this.lapisBos.style.width = `${b.lapis * 100}%`;
    const teks = this.bangkit ? `Kembarannya bangkit dalam ${Math.ceil(this.bangkit.sisa)} detik` : '';
    if (this.hitungBangkit.textContent !== teks) this.hitungBangkit.textContent = teks;
  }

  private tampilkanArmor(sisa: number): void {
    const a = this.armorSaya;
    const kunci = a ? `${a.n}:${sisa}` : 'kosong';
    if (kunci === this.armorTampil) return;
    this.armorTampil = kunci;
    this.armor.hidden = !a;
    if (!a) return;
    const maks = durabilityMaks(a);
    this.armor.classList.toggle('hancur', sisa <= 0);
    this.armor.replaceChildren(el('span', { style: `color:${RARITY[a.rarity].warna}` }, dataArmor(a.id).nama), el('b', {}, sisa > 0 ? `${sisa}/${maks}` : 'Hancur'), ikonArmor(sisa / maks, sisa > 0 ? RARITY[a.rarity].warna : '#6b6259'));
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

  terpukul(arah?: readonly [number, number]): void {
    if (arah) this.asalLuka.tambah(arah);
    this.luka.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
  }

  /** Dipanggil saat pemain ini gugur. `sebab` melanjutkan kata gugur. */
  gugurkan(sebab = ''): void {
    this.sebabGugur = sebab && ` ${sebab}`;
    this.asalLuka.kosongkan();
    this.tulisHantu();
  }

  /** Tepi layar memerah saat nyawa rendah, seirama dengan bunyi detak jantungnya. */
  private denyutkan({ saya, dt, denyut }: KeadaanHud): void {
    const nyawa = saya && !saya.jatuh && !saya.hantu ? saya.nyawa / Math.max(1, saya.nyawaMaks) : 1;
    const parah = Math.max(0, 1 - nyawa / ATURAN_BUNYI.nyawaRendah);
    this.faseJantung = parah ? (this.faseJantung + dt / (0.7 + nyawa * 1.6)) % 1 : 0;
    const detak = Math.exp(-this.faseJantung * 5) * denyut;
    this.sekarat.style.opacity = parah ? (0.4 + 0.35 * parah + 0.25 * detak).toFixed(2) : '0';
  }

  /** Empat garis di sekeliling titik bidik saat musuh yang terakhir dipukul mati. */
  membunuh(): void {
    this.bidik.classList.remove('bunuh');
    void this.bidik.offsetWidth;
    this.bidik.classList.add('bunuh');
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
