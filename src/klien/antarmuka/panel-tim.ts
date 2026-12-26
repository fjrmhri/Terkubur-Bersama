import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import { durabilityMaks, teksEfekArmor } from '../../bersama/armor';
import { anomaliTerasa } from '../../bersama/sifat';
import { gabunganAktif, gabunganTersedia, hitungTanda, kartuTimAktif, maksGabungan, tandaAktif, tandaTerbanyak } from '../../bersama/tanda';
import { dataAnomali } from '../../data/anomali';
import { dataArmor } from '../../data/armor';
import { BAHAN, NAMA_BAHAN } from '../../data/bahan';
import { dataBekal } from '../../data/bekal';
import { dataGabungan, type IdGabungan } from '../../data/gabungan';
import { dataKartu, type IdKartu } from '../../data/kartu';
import { dataSenjata, RARITY } from '../../data/senjata';
import { AMBANG_TANDA, EFEK_TANDA, NAMA_TANDA, TANDA } from '../../data/tanda';
import { WILAYAH } from '../../data/wilayah';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { AksiTim } from '../jaringan/simulasi';
import { ikonAnomali, ikonArmor, ikonTanda } from './ikon';
import { el } from './unsur';

const daftarKartu = (id: readonly IdKartu[]) =>
  el('ul', { class: 'daftar-kartu' }, ...id.map((k) => el('li', {}, ikonTanda(dataKartu(k).tanda), el('b', {}, dataKartu(k).nama), el('span', { class: 'redup' }, dataKartu(k).efek))));

const namaGabungan = (id: IdGabungan) => dataGabungan(id).tanda.map((t) => NAMA_TANDA[t]).join(' + ');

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
    const urut = [id, ...Object.keys(tim.pemain).map(Number).filter((i) => i !== id)].filter((i) => tim.pemain[i]);
    this.unsur.replaceChildren(
      el('div', { class: 'para-pemain' }, ...urut.map((i) => this.pemain(tim, i, i === id, anggota.find((a) => a.id === i)))),
      this.gabungan(tim, bersiap),
      ...this.tempat(tim, id),
    );
  }

  private nomor(a: AksiTim): HTMLElement {
    this.pilihan.push(a);
    return el('kbd', {}, String(this.pilihan.length % 10));
  }

  private pemain(tim: KeadaanTim, id: number, saya: boolean, a: Anggota | undefined): HTMLElement {
    const b = tim.pemain[id]!;
    const milik = kartuTimAktif(tim, id);
    const banyak = hitungTanda(b, milik);
    const aktif = tandaAktif(b, milik);
    const seri = tandaTerbanyak(banyak);
    const { senjata: s, armor } = b;
    return el('section', { style: `--warna:${WARNA_PEMAIN[a?.tempat ?? 0]}` },
      el('h3', {}, el('span', { class: 'api' }), a?.nama ?? ''),
      s ? el('p', { class: 'baris-tanda' }, ikonTanda(s.tanda), el('span', { style: `color:${RARITY[s.rarity].warna}` }, dataSenjata(s.id).nama), el('span', { class: 'redup' }, `level ${s.level}`)) : el('p', { class: 'redup' }, 'Belum memilih senjata'),
      armor
        ? el('p', { class: 'baris-tanda' }, armor.sisa > 0 ? ikonTanda(armor.tanda) : ikonArmor(0, '#6b6259'),
          el('span', { style: `color:${RARITY[armor.rarity].warna}` }, dataArmor(armor.id).nama),
          el('span', { class: 'redup' }, armor.sisa > 0 ? `${armor.sisa}/${durabilityMaks(armor)}` : 'hancur'))
        : el('p', { class: 'redup' }, 'Tanpa armor'),
      armor && armor.sisa > 0 && saya && el('p', { class: 'kecil redup' }, teksEfekArmor(armor.id, armor.rarity)),
      el('ul', { class: 'hitungan-tanda', 'aria-label': 'Banyak tanda' }, ...TANDA.filter((t) => banyak[t]).map((t) => el('li', { class: aktif?.tanda === t ? 'aktif' : '' }, ikonTanda(t), String(banyak[t])))),
      aktif
        ? el('p', {}, el('b', {}, `Tanda ${NAMA_TANDA[aktif.tanda]}, efek ${aktif.besar ? 'besar' : 'kecil'}: `), `${EFEK_TANDA[aktif.tanda][aktif.besar ? 'besar' : 'kecil'].efek}.`)
        : el('p', { class: 'redup' }, `Butuh ${AMBANG_TANDA.kecil} tanda yang sama untuk mengaktifkan efeknya.`),
      saya && seri.length > 1 && el('p', { class: 'pilih-angka' }, 'Tandanya seri. Pilih: ', ...seri.map((t) => el('span', { class: aktif?.tanda === t ? 'dipilih' : '' }, this.nomor({ a: 'tanda', tanda: t }), ikonTanda(t), NAMA_TANDA[t]))),
      b.kartu.length > 0 && daftarKartu(b.kartu),
    );
  }

  private gabungan(tim: KeadaanTim, bersiap: boolean): HTMLElement {
    const aktif = gabunganAktif(tim);
    const tersedia = gabunganTersedia(tim);
    const maks = maksGabungan(tim);
    const bolehPilih = bersiap && tersedia.length > maks;
    return el('section', {},
      el('h3', {}, 'Gabungan tim'),
      tersedia.length
        ? el('ul', { class: 'daftar-gabungan' }, ...tersedia.map((g) => el('li', { class: aktif.includes(g) ? 'aktif' : 'redup' },
          bolehPilih && this.nomor({ a: 'gabungan', id: g }),
          el('span', { class: 'baris-tanda' }, ...dataGabungan(g).tanda.map(ikonTanda)),
          el('b', {}, namaGabungan(g)),
          el('span', {}, dataGabungan(g).efek),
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
    if (kartu.length) isi.push(el('section', {}, el('h3', {}, 'Kartu tim'), daftarKartu(kartu)));
    if (e.anomali.length) {
      isi.push(el('section', {}, el('h3', {}, 'Anomali'), ...e.anomali.map((a) => {
        const { efek, penangkal, nama: judul } = dataAnomali(a);
        const cara = !penangkal ? 'Tidak ada penangkalnya' : terasa.includes(a) ? `Penangkal: ${dataBekal(penangkal).nama}` : `Kamu terlindung ${dataBekal(penangkal).nama}`;
        return el('p', { class: 'baris-tanda' }, ikonAnomali(a), el('span', {}, el('b', {}, `${judul}. `), `${efek}. `, el('span', { class: 'redup' }, `${cara}.`)));
      })));
    }
    if (ciri) isi.push(el('section', {}, el('h3', {}, nama), el('p', { class: 'baris-tanda' }, ikonTanda(ciri.tanda), el('span', {}, `${ciri.untung} dengan tanda ${NAMA_TANDA[ciri.tanda]} aktif. ${ciri.kerugian}.`))));
    isi.push(el('section', {}, el('h3', {}, 'Terkumpul'), el('p', {}, `${BAHAN.filter((b) => e.hasil[b]).map((b) => `${e.hasil[b]} ${NAMA_BAHAN[b]}`).join(', ') || 'Belum ada bahan'}. ${e.xp} XP, ${e.jiwa} Jiwa.`)));
    return isi;
  }
}
