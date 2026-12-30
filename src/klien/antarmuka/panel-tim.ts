import type { Anggota } from '../../bersama/pesan';
import type { Armor, KeadaanTim } from '../../bersama/perlengkapan';
import { durabilityMaks, teksEfekArmor } from '../../bersama/armor';
import { anomaliTerasa } from '../../bersama/sifat';
import { gabunganAktif, gabunganTersedia, hitungTanda, kartuTimAktif, maksGabungan, tandaAktif, tandaTerbanyak } from '../../bersama/tanda';
import { dataAnomali } from '../../data/anomali';
import { dataArmor } from '../../data/armor';
import { BAHAN, NAMA_BAHAN } from '../../data/bahan';
import { dataBekal } from '../../data/bekal';
import { dataGabungan, type IdGabungan } from '../../data/gabungan';
import { dataKartu, type IdKartu } from '../../data/kartu';
import { dataSenjata, RARITY, type Rarity } from '../../data/senjata';
import { AMBANG_TANDA, EFEK_TANDA, NAMA_TANDA, TANDA, type Tanda } from '../../data/tanda';
import { WILAYAH } from '../../data/wilayah';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { AksiTim } from '../jaringan/simulasi';
import { bilangan } from './biaya';
import { ikonAnomali, ikonBekal, ikonTanda } from './ikon';
import { el } from './unsur';
import { barisMutu, butir, kalimat } from './uraian';

const daftarKartu = (id: readonly IdKartu[]) =>
  el('ul', { class: 'daftar-kartu' }, ...id.map((k) => butir(ikonTanda(dataKartu(k).tanda), dataKartu(k).nama, dataKartu(k).efek)));

const namaGabungan = (id: IdGabungan) => dataGabungan(id).tanda.map((t) => NAMA_TANDA[t]).join(' + ');
const bagian = (judul: string, ...isi: (Node | false)[]) => el('section', {}, el('h3', {}, judul), ...isi);
const berwarna = (nama: string, rarity: Rarity) => el('b', { style: `color:${RARITY[rarity].warna}` }, nama);
const durability = (a: Armor) => (a.sisa > 0 ? `Durability ${a.sisa}/${durabilityMaks(a)}` : 'Hancur');
const hitungan = (banyak: ReturnType<typeof hitungTanda>, aktif: Tanda | undefined, akhir?: string) =>
  el('ul', { class: 'hitungan-tanda', 'aria-label': 'Banyak tanda' }, ...TANDA.filter((t) => banyak[t]).map((t) => el('li', { class: aktif === t ? 'aktif' : '' }, ikonTanda(t), `${NAMA_TANDA[t]} ${banyak[t]}`)), !!akhir && el('li', {}, akhir));
const baris = (nama: string, ...isi: (Node | string | false)[]) => [el('dt', {}, nama), el('dd', {}, ...isi)];

/** Panel yang terbuka selama Tab ditahan. Kursor tetap terkunci, jadi pilihannya memakai angka. */
export class PanelTim {
  readonly unsur = el('aside', { class: 'panel-tim lembar', hidden: true, 'aria-label': 'Tim, tanda, dan kartu' });
  onAksi: (a: AksiTim) => void = () => {};
  private pilihan: AksiTim[] = [];

  get terbuka(): boolean {
    return !this.unsur.hidden;
  }

  /** Menjalankan pilihan bernomor. Mengembalikan false kalau panelnya tertutup. */
  pilih(n: number): boolean {
    const a = this.pilihan[n];
    if (this.terbuka && a) this.onAksi(a);
    return this.terbuka;
  }

  isi(tim: KeadaanTim, id: number, anggota: readonly Anggota[], bersiap: boolean): void {
    this.pilihan = [];
    const teman = Object.keys(tim.pemain).map(Number).filter((i) => i !== id);
    const siapa = (i: number) => anggota.find((a) => a.id === i);
    this.unsur.replaceChildren(
      this.kepala(tim),
      el('div', { class: 'kolom-panel' }, this.saya(tim, id, siapa(id)), ...this.bekal(tim, id)),
      el('div', { class: 'kolom-panel' },
        teman.length > 0 && bagian('Teman', el('ul', { class: 'daftar-teman' }, ...teman.map((i) => this.teman(tim, i, siapa(i))))),
        this.gabungan(tim, bersiap), ...this.tempat(tim, id)),
    );
  }

  /** Tempat tim sekarang, dan semua yang sudah terkumpul. */
  private kepala(tim: KeadaanTim): HTMLElement {
    const e = tim.ekspedisi;
    if (!e) return el('header', {}, el('h2', {}, 'Tim di markas'));
    const isi = [...BAHAN.filter((b) => e.hasil[b]).map((b) => [NAMA_BAHAN[b], e.hasil[b]!] as const), ['XP', e.xp] as const, ['Jiwa', e.jiwa] as const];
    return el('header', {},
      el('h2', {}, WILAYAH[e.wilayah].nama, el('small', {}, `Dungeon ${e.lapis}${e.kutukan ? ` · Kutukan ${e.kutukan}` : ''}`)),
      el('ul', { class: 'terkumpul', 'aria-label': 'Terkumpul di ekspedisi ini' }, ...isi.map(([nama, n]) => el('li', {}, el('span', { class: 'redup' }, nama), el('b', {}, bilangan(n))))));
  }

  private nomor(a: AksiTim): HTMLElement {
    this.pilihan.push(a);
    return el('kbd', {}, String(this.pilihan.length % 10));
  }

  /** Perlengkapan sendiri, lengkap dengan gunanya. */
  private saya(tim: KeadaanTim, id: number, a: Anggota | undefined): HTMLElement {
    const b = tim.pemain[id]!;
    const { banyak, aktif } = this.tanda(tim, id);
    const seri = tandaTerbanyak(banyak);
    const { senjata: s, armor } = b;
    return el('section', { style: `--warna:${WARNA_PEMAIN[a?.tempat ?? 0]}` },
      el('h3', { class: 'nama-panel' }, el('span', { class: 'api' }), a?.nama ?? '', b.hantu && el('small', {}, 'Gugur')),
      el('dl', { class: 'perlengkapan' },
        ...baris('Senjata', ...(s ? [el('b', {}, dataSenjata(s.id).nama), barisMutu(s.rarity, s.level)] : ['Belum memilih']), !!s && el('p', {}, kalimat(dataSenjata(s.id).efek))),
        ...baris('Armor', ...(armor ? [el('b', {}, dataArmor(armor.id).nama), barisMutu(armor.rarity, armor.level, durability(armor))] : ['Tidak memakai']), !!armor && armor.sisa > 0 && el('p', {}, kalimat(teksEfekArmor(armor.id, armor.rarity)))),
        ...baris('Tanda',
          hitungan(banyak, aktif?.tanda),
          aktif
            ? el('p', {}, el('b', {}, `Efek ${aktif.besar ? 'besar' : 'kecil'} ${NAMA_TANDA[aktif.tanda]}. `), kalimat(EFEK_TANDA[aktif.tanda][aktif.besar ? 'besar' : 'kecil'].efek))
            : el('p', { class: 'redup' }, `Butuh ${AMBANG_TANDA.kecil} tanda yang sama untuk mengaktifkan efeknya.`),
          seri.length > 1 && el('p', { class: 'pilih-angka' }, 'Jumlahnya seri. Pilih: ', ...seri.map((t) => el('span', { class: aktif?.tanda === t ? 'dipilih' : '' }, this.nomor({ a: 'tanda', tanda: t }), ikonTanda(t), NAMA_TANDA[t])))),
        ...(b.kartu.length ? baris('Kartu', daftarKartu(b.kartu)) : []),
      ),
    );
  }

  /** Perlengkapan teman, diringkas supaya empat pemain muat tanpa mengecilkan hurufnya. */
  private teman(tim: KeadaanTim, id: number, a: Anggota | undefined): HTMLElement {
    const { senjata: s, armor, kartu, hantu } = tim.pemain[id]!;
    const { banyak, aktif } = this.tanda(tim, id);
    return el('li', { style: `--warna:${WARNA_PEMAIN[a?.tempat ?? 0]}` },
      el('span', { class: 'api' }),
      el('div', {},
        el('p', {}, el('b', {}, a?.nama ?? ''), hantu && el('small', {}, 'Gugur')),
        el('p', {}, s ? berwarna(dataSenjata(s.id).nama, s.rarity) : 'Belum memilih senjata', ' · ', ...(armor ? [berwarna(dataArmor(armor.id).nama, armor.rarity), ` ${armor.sisa > 0 ? `${armor.sisa}/${durabilityMaks(armor)}` : 'hancur'}`] : ['Tanpa armor'])),
        hitungan(banyak, aktif?.tanda, aktif ? `Efek ${aktif.besar ? 'besar' : 'kecil'} ${NAMA_TANDA[aktif.tanda]}` : undefined),
        kartu.length > 0 && el('p', { class: 'redup' }, `Kartu: ${kartu.map((k) => dataKartu(k).nama).join(', ')}.`)));
  }

  private tanda(tim: KeadaanTim, id: number): { banyak: ReturnType<typeof hitungTanda>; aktif: ReturnType<typeof tandaAktif> } {
    const milik = kartuTimAktif(tim, id);
    return { banyak: hitungTanda(tim.pemain[id]!, milik), aktif: tandaAktif(tim.pemain[id]!, milik) };
  }

  private gabungan(tim: KeadaanTim, bersiap: boolean): HTMLElement {
    const aktif = gabunganAktif(tim);
    const tersedia = gabunganTersedia(tim);
    const maks = maksGabungan(tim);
    const bolehPilih = bersiap && tersedia.length > maks;
    return bagian('Gabungan tim',
      tersedia.length
        ? el('ul', { class: 'daftar-gabungan' }, ...tersedia.map((g) => el('li', { class: aktif.includes(g) ? 'aktif' : 'redup' },
          bolehPilih && this.nomor({ a: 'gabungan', id: g }),
          el('span', { class: 'baris-tanda' }, ...dataGabungan(g).tanda.map(ikonTanda)),
          el('p', {}, el('b', {}, `${namaGabungan(g)}. `), kalimat(dataGabungan(g).efek)),
        )))
        : el('p', { class: 'redup' }, 'Aktif kalau dua anggota tim punya tanda aktif yang berbeda.'),
      tersedia.length > maks && el('p', { class: 'redup' }, `Paling banyak ${maks} yang aktif. Dipilih di Ruang Persenjataan.`),
    );
  }

  private tempat(tim: KeadaanTim, id: number): HTMLElement[] {
    const e = tim.ekspedisi;
    if (!e) return [];
    const kartu = kartuTimAktif(tim);
    const { ciri, nama } = WILAYAH[e.wilayah];
    const terasa = anomaliTerasa(tim, id);
    const isi: HTMLElement[] = [];
    if (kartu.length) isi.push(bagian('Kartu tim', daftarKartu(kartu)));
    if (e.anomali.length) {
      isi.push(bagian('Anomali', el('ul', { class: 'daftar-kartu' }, ...e.anomali.map((a) => {
        const { efek, penangkal, nama: judul } = dataAnomali(a);
        const cara = !penangkal ? 'Tidak ada penangkalnya' : terasa.includes(a) ? `Penangkal: ${dataBekal(penangkal).nama}` : `Kamu terlindung ${dataBekal(penangkal).nama}`;
        return butir(ikonAnomali(a), judul, `${efek}. ${cara}`);
      }))));
    }
    if (ciri) isi.push(bagian(`Ciri ${nama}`, el('p', {}, kalimat(ciri.kerugian)), el('ul', { class: 'daftar-kartu' }, butir(ikonTanda(ciri.tanda), `Dengan tanda ${NAMA_TANDA[ciri.tanda]} aktif`, ciri.untung))));
    return isi;
  }

  /** Di HUD hanya ada ikonnya, jadi guna bekal dijelaskan di sini. */
  private bekal(tim: KeadaanTim, id: number): HTMLElement[] {
    const milik = [...new Set(tim.pemain[id]!.bekal.filter((b) => b !== null))];
    if (!milik.length) return [];
    return [bagian('Isi tasmu', el('ul', { class: 'daftar-kartu' }, ...milik.map((b) => butir(ikonBekal(b), dataBekal(b).nama, dataBekal(b).efek))))];
  }
}
