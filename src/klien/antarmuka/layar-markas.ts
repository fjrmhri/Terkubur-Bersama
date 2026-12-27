import { pilihHost, type Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import {
  adalahIdArmor, batasLevelArsip, batasUpgrade, biayaLevel, biayaTingkat, bisaBuat, bisaDikutuk, cukup, hargaUpgrade, ID_PERLENGKAPAN, kapasitas, levelDariXp, type CatatanArsip, type IdPerlengkapan, type Markas,
} from '../../bersama/simpanan';
import { wilayahTertinggi } from '../../bersama/dungeon';
import { maksAnomali } from '../../bersama/peta';
import { teksEfekArmor } from '../../bersama/armor';
import { dataArmor, KELAS_ARMOR } from '../../data/armor';
import { dataBekal, ID_BEKAL, type IdBekal } from '../../data/bekal';
import { bosAsli, dataBos } from '../../data/bos';
import { dataKostum, ID_KOSTUM } from '../../data/hadiah';
import { KUTUKAN, TINGKAT_KUTUKAN, type TingkatKutukan } from '../../data/kutukan';
import {
  BANGUNAN, dataPotongan, ID_UPGRADE, IKAN_JADI_MAKANAN, MAKAN_BERSAMA, TINGKAT_MAKS, UPGRADE, UPGRADE_ARSIP, type IdBangunan, type IdPotongan, type IdSantai,
} from '../../data/markas';
import { DATA_JENIS, dataSenjata, RARITY, type Rarity } from '../../data/senjata';
import { WILAYAH, type NomorWilayah } from '../../data/wilayah';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import { hargaPedagang } from '../jaringan/ekspedisi';
import { namaPerlengkapan } from '../jaringan/markas';
import type { AksiTim } from '../jaringan/simulasi';
import { bilangan, biaya, daftarBahan, teksBahan } from './biaya';
import { ikonBekal } from './ikon';
import { layarArena, layarKedai } from './layar-santai';
import { el, tombol } from './unsur';

export type JenisLayar = IdBangunan | Extract<IdSantai, 'arena' | 'kedai'> | 'pedagang';

export interface Konteks {
  tim: KeadaanTim;
  markas: Markas;
  id: number;
  host: boolean;
  anggota: readonly Anggota[];
  lakukan: (a: AksiTim) => void;
}

/** Satu layar untuk setiap bangunan, kedai, arena, dan Pedagang di dungeon. */
export class LayarMarkas {
  readonly unsur = el('div', { class: 'pilihan-tim layar-markas', hidden: true });
  onAksi: (a: AksiTim) => void = () => {};
  /** Dipanggil setelah layar dibuka atau ditutup, untuk melepas atau mengunci kursor. */
  onTukar: () => void = () => {};
  onChat: () => void = () => {};
  private jenis: JenisLayar | null = null;
  private konteks: Konteks | null = null;

  constructor() {
    addEventListener('keydown', (e) => {
      if (!this.terbuka || e.repeat || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.tutup();
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        this.onChat();
      }
    }, { capture: true });
  }

  get terbuka(): boolean {
    return this.jenis !== null;
  }

  get kini(): JenisLayar | null {
    return this.jenis;
  }

  buka(jenis: JenisLayar): void {
    this.jenis = jenis;
    if (jenis === 'kedai') this.onAksi({ a: 'kedai', lakukan: 'ikut' });
    this.unsur.hidden = false;
    this.tampilkan(true);
    this.onTukar();
  }

  tutup(kabari = true): void {
    if (!this.jenis) return;
    if (kabari && this.jenis === 'kedai') this.onAksi({ a: 'kedai', lakukan: 'pergi' });
    if (kabari && this.jenis === 'arena') this.onAksi({ a: 'duel', lakukan: 'pergi' });
    this.jenis = null;
    this.unsur.hidden = true;
    this.unsur.replaceChildren();
    this.onTukar();
  }

  atur(k: Konteks | null): void {
    this.konteks = k;
    if (!this.jenis) return;
    // Layar bangunan ditutup sendiri saat tim berpindah tempat atau duelnya dimulai.
    const cocok = k && (this.jenis === 'pedagang' ? k.tim.tempat.jenis === 'dungeon' && k.tim.babak === 'dungeon' : k.tim.tempat.jenis === 'markas');
    if (!cocok || (this.jenis === 'arena' && k.tim.santai.duel.babak !== 'pilih')) this.tutup(false);
    else this.tampilkan(false);
  }

  private tampilkan(baru: boolean): void {
    const k = this.konteks;
    const { jenis } = this;
    if (!k || !jenis) return;
    // Isinya diganti utuh, jadi letak gulir dan fokus dikembalikan sesudahnya.
    const { scrollTop } = this.unsur;
    const lama = [...this.unsur.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    const isi = this.isi(jenis, k);
    if (baru) isi.classList.add('buka');
    this.unsur.replaceChildren(isi);
    this.unsur.scrollTop = scrollTop;
    if (baru) this.unsur.querySelector<HTMLButtonElement>('.tutup')?.focus();
    else if (lama >= 0) [...this.unsur.querySelectorAll('button')][lama]?.focus();
  }

  private isi(jenis: JenisLayar, k: Konteks): HTMLElement {
    const { markas: m } = k;
    const nama = jenis === 'pedagang' ? 'Pedagang' : dataPotongan(jenis as IdPotongan).nama;
    const tingkat = jenis in BANGUNAN ? m.bangunan[jenis as IdBangunan] : 0;
    return el('section', { class: `babak lembar markas ${jenis}` },
      el('header', {},
        el('h2', {}, nama, tingkat > 0 && el('small', {}, `Tingkat ${tingkat}`)),
        el('button', { type: 'button', class: 'tombol kecil tutup', click: () => this.tutup() }, el('kbd', {}, 'E'), ' Tutup'),
      ),
      jenis !== 'kedai' && jenis !== 'arena' && jenis !== 'pedagang' && daftarBahan(m),
      ...this.badan(jenis, k),
      jenis in BANGUNAN && kaki(jenis as IdBangunan, k),
    );
  }

  private badan(jenis: JenisLayar, k: Konteks): (HTMLElement | false)[] {
    switch (jenis) {
      case 'mejaPeta': return mejaPeta(k);
      case 'arsip': return arsip(k);
      case 'altarJiwa': return altar(k);
      case 'dapur': return [...dapur(k), resep('dapur', k)];
      case 'alkimia':
      case 'bengkel': return [resep(jenis, k)];
      case 'arena': return layarArena(k);
      case 'kedai': return layarKedai(k);
      case 'pedagang': return pedagang(k);
      case 'gudang': return [el('p', {}, `Setiap bahan bisa disimpan sampai ${bilangan(kapasitas(k.markas))}. Kelebihannya hilang saat tim pulang.`)];
      default: return [el('p', {}, `${dataPotongan(jenis).nama} memberi ${BANGUNAN[jenis].tingkat[k.markas.bangunan[jenis] - 1]} setiap kali ekspedisi selesai.`)];
    }
  }
}

/** Keterangan tingkat dan tombol menaikkannya. */
function kaki(id: IdBangunan, { markas: m, lakukan }: Konteks): HTMLElement {
  const kini = m.bangunan[id];
  const data = BANGUNAN[id];
  const daftar = el('ol', { class: 'para-tingkat' }, ...data.tingkat.map((t, i) => el('li', { class: i < kini ? 'aktif' : '' }, t)));
  if (kini >= TINGKAT_MAKS) return el('footer', {}, daftar, el('p', { class: 'redup' }, 'Sudah di tingkat tertinggi.'));
  const harga = biayaTingkat(id, kini + 1);
  return el('footer', {}, daftar, el('div', { class: 'sebaris' }, tombol(`Naikkan ke tingkat ${kini + 1}`, () => lakukan({ a: 'tingkat', id }), { bisa: cukup(m, harga), id: 'naik-tingkat' }), biaya(m, harga)));
}

const persen = (n: number) => `${Math.round(n * 100)}%`;

function teksKutukan(wilayah: NomorWilayah, t: TingkatKutukan): string {
  if (!t) return wilayah < 5 ? 'Bos aslinya sudah mati. Yang menunggu di ujung hanya sisanya, dan ia memberi Serpihan Jantung.' : 'Raja bangkit lagi, tetapi jantungnya sudah hancur. Ia hanya memberi Serpihan Jantung.';
  return `Nyawa monster +${persen(KUTUKAN.nyawa * t)}, damage monster +${persen(KUTUKAN.damage * t)}, bahan +${persen(KUTUKAN.bahan * t)}, dan sampai ${maksAnomali(wilayah, t)} anomali per dungeon. ${dataBos(bosAsli(wilayah)).nama} kembali dengan Jantung utuh.`;
}

function mejaPeta({ tim, markas: m, id, host, anggota, lakukan }: Konteks): (HTMLElement | false)[] {
  const saya = tim.pemain[id]!;
  const penuh = !saya.bekal.includes(null);
  const idHost = pilihHost(anggota);
  const belum = anggota.filter((a) => a.id !== idHost && !tim.siap.includes(a.id));
  const wilayah = (Object.keys(WILAYAH).map(Number) as NomorWilayah[]).map((n) => {
    const w = WILAYAH[n];
    const buka = n <= wilayahTertinggi(m);
    return el('button', { type: 'button', class: `cabang ${tim.tujuan === n ? 'dipilih' : ''}`, disabled: !buka || !host, 'aria-pressed': String(tim.tujuan === n), 'data-wilayah': String(n), click: () => lakukan({ a: 'tujuan', wilayah: n }) },
      el('div', { class: 'isi-cabang' },
        el('h3', {}, w.nama),
        el('p', { class: 'redup' }, w.level[0] === w.level[1] ? `Level ${w.level[0]}` : `Level ${w.level[0]} sampai ${w.level[1]}`),
        el('p', { class: 'kecil' }, buka ? w.suasana : `Terkunci. Kalahkan bos ${WILAYAH[(n - 1) as NomorWilayah].nama} dulu.`),
      ));
  });
  const ada = ID_BEKAL.filter((b) => m.bekal[b]);
  const kutukan = bisaDikutuk(m) && el('section', { class: 'kutukan' },
    el('h3', {}, 'Tingkat Kutukan'),
    el('div', { class: 'sebaris' }, ...TINGKAT_KUTUKAN.map((t) =>
      el('button', { type: 'button', class: `tombol kecil ${tim.kutukan === t ? 'dipilih' : ''}`, disabled: !host, 'aria-pressed': String(tim.kutukan === t), 'data-kutukan': String(t), click: () => lakukan({ a: 'kutukan', tingkat: t }) }, t ? String(t) : 'Tanpa'))),
    el('p', { class: 'redup kecil' }, teksKutukan(tim.tujuan, tim.kutukan)));
  return [
    el('section', {}, el('h3', {}, 'Tujuan'), el('div', { class: 'jejer-cabang' }, ...wilayah), !host && el('p', { class: 'redup kecil' }, 'Tujuan dipilih oleh host.')),
    kutukan,
    el('div', { class: 'dua-kolom' },
      el('section', {},
        el('h3', {}, `Bekalmu, ${saya.bekal.filter((b) => b).length} dari ${saya.bekal.length} slot`),
        el('ol', { class: 'slot-bekal' }, ...saya.bekal.map((b, i) => el('li', {}, el('kbd', {}, String((i + 1) % 10)),
          b ? el('button', { type: 'button', class: 'isi-slot', title: 'Kembalikan ke gudang', click: () => lakukan({ a: 'turunkan', slot: i }) }, ikonBekal(b), dataBekal(b).nama) : el('span', { class: 'redup' }, 'Kosong')))),
        el('p', { class: 'redup kecil' }, 'Klik bekal di gudang untuk membawanya, atau klik slot untuk mengembalikannya. Bekal hilang kalau seluruh tim gugur.'),
      ),
      el('section', {},
        el('h3', {}, 'Bekal di gudang'),
        ada.length
          ? el('ul', { class: 'gudang-bekal' }, ...ada.map((b) => el('li', {}, el('button', { type: 'button', class: 'isi-slot', disabled: penuh, 'data-bekal': b, click: () => lakukan({ a: 'muat', id: b }) }, ikonBekal(b), el('span', {}, el('b', {}, `${dataBekal(b).nama} ×${m.bekal[b]}`), el('small', {}, dataBekal(b).efek))))))
          : el('p', { class: 'redup' }, 'Kosong. Buat bekal di dapur, Meja Alkimia, atau Bengkel Perkakas.'),
      ),
    ),
    el('section', { class: 'berangkat' },
      el('ul', { class: 'anggota' }, ...anggota.map((a) => {
        const lv = levelDariXp(m.anggota[tim.pemain[a.id]?.nama ?? '']?.xp ?? 0);
        const siap = a.id === idHost ? 'host' : tim.siap.includes(a.id) ? 'siap' : 'belum siap';
        return el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` }, el('span', { class: 'api' }), el('span', { class: 'nama' }, a.nama), el('span', { class: 'redup' }, `level ${lv.level}, ${lv.sisa}/${lv.butuh} XP`), el('span', { class: siap === 'siap' ? 'tanda-siap' : 'redup' }, siap));
      })),
      el('div', { class: 'sebaris' },
        host
          ? tombol(`Berangkat ke ${WILAYAH[tim.tujuan].nama}`, () => lakukan({ a: 'berangkat' }), { utama: true, bisa: !belum.length, id: 'berangkat' })
          : tombol(tim.siap.includes(id) ? 'Batal siap' : 'Siap berangkat', () => lakukan({ a: 'siap' }), { utama: !tim.siap.includes(id), id: 'siap-berangkat' }),
        el('p', { class: 'redup', role: 'status' }, belum.length ? `Menunggu ${belum.map((a) => a.nama).join(', ')} siap.` : host ? '' : 'Semua siap. Menunggu host berangkat.'),
      ),
    ),
  ];
}

const teksPerlengkapan = (id: IdPerlengkapan, rarity: Rarity): [string, string] =>
  adalahIdArmor(id) ? [`Armor ${KELAS_ARMOR[dataArmor(id).kelas].nama.toLowerCase()}`, teksEfekArmor(id, rarity)] : [DATA_JENIS[dataSenjata(id).jenis].nama, dataSenjata(id).efek];

function arsip({ markas: m, tim, id: idSaya, lakukan }: Konteks): HTMLElement[] {
  const tercatat = ID_PERLENGKAPAN.filter((i) => m.arsip[i]);
  const batas = batasLevelArsip(m);
  const halaman = (id: IdPerlengkapan) => {
    const c = m.arsip[id] as CatatanArsip;
    const [jenis, efek] = teksPerlengkapan(id, c.rarity);
    const r = RARITY[c.rarity];
    const hargaLevel = biayaLevel(id, c.level);
    const berikut = UPGRADE_ARSIP.rarity[c.rarity + 1];
    return el('li', { class: 'halaman', style: `--rarity:${r.warna}` },
      el('h4', {}, namaPerlengkapan(id)),
      el('p', { class: 'redup' }, `${r.nama}, level ${c.level} · ${jenis} · dipakai ${bilangan(c.dipakai)} kali`),
      el('p', { class: 'kecil' }, efek),
      c.level < UPGRADE_ARSIP.levelMaks && el('div', { class: 'sebaris' },
        tombol(`Level ${c.level + 1}`, () => lakukan({ a: 'arsip', id, naik: 'level' }), { kecil: true, bisa: c.level < batas && cukup(m, hargaLevel) }),
        c.level < batas ? biaya(m, hargaLevel) : el('span', { class: 'redup kecil' }, 'Butuh Arsip tingkat berikutnya')),
      berikut && el('div', { class: 'sebaris' },
        tombol(RARITY[(c.rarity + 1) as Rarity].nama, () => lakukan({ a: 'arsip', id, naik: 'rarity' }), { kecil: true, bisa: c.level >= berikut.level && cukup(m, berikut.biaya) }),
        c.level >= berikut.level ? biaya(m, berikut.biaya) : el('span', { class: 'redup kecil' }, `Butuh level ${berikut.level}`)),
    );
  };
  const kostum = ID_KOSTUM.filter((k) => m.kostum.includes(k));
  const dipakai = m.anggota[tim.pemain[idSaya]?.nama ?? '']?.kostum ?? null;
  return [
    el('p', { class: 'redup' }, 'Perlengkapan tercatat setelah dibawa masuk dungeon. Yang sudah ditingkatkan muncul lebih sering dan langsung memakai level barunya di meja senjata.'),
    tercatat.length ? el('ul', { class: 'para-halaman' }, ...tercatat.map(halaman)) : el('p', {}, 'Belum ada catatan. Pilih senjata di ekspedisi pertamamu.'),
    el('section', {}, el('h3', {}, 'Kostum'),
      kostum.length
        ? el('div', { class: 'sebaris bungkus' }, tombol('Jubah biasa', () => lakukan({ a: 'kostum', id: null }), { kecil: true, dipilih: dipakai === null }), ...kostum.map((k) => tombol(dataKostum(k).nama, () => lakukan({ a: 'kostum', id: k }), { kecil: true, dipilih: dipakai === k })))
        : el('p', { class: 'redup' }, 'Menangkan kostum di Arena Latihan atau papan lempar kapak. Kostum hanya mengubah tampilan.')),
  ];
}

function resep(di: IdBangunan, { markas: m, lakukan }: Konteks): HTMLElement {
  return el('ul', { class: 'para-resep' }, ...ID_BEKAL.filter((b) => dataBekal(b).buat.di === di).map((b: IdBekal) => {
    const d = dataBekal(b);
    const buka = bisaBuat(m, b);
    return el('li', { class: buka ? '' : 'terkunci', 'data-resep': b }, ikonBekal(b),
      el('span', { class: 'isi-resep' }, el('b', {}, d.nama, el('span', { class: 'redup' }, ` punya ${m.bekal[b] ?? 0}`)), el('small', {}, d.efek), buka ? biaya(m, d.resep) : el('span', { class: 'redup kecil' }, `Butuh tingkat ${d.buat.tingkat}`)),
      ...(buka ? [1, 5].map((n) => tombol(`Buat ${n}`, () => lakukan({ a: 'racik', id: b, banyak: n }), { kecil: true, bisa: cukup(m, d.resep, n) })) : []),
    );
  }));
}

function dapur({ markas: m, lakukan }: Konteks): HTMLElement[] {
  const nyawa = MAKAN_BERSAMA.nyawa[m.bangunan.dapur]!;
  const persen = Math.round(nyawa * 100);
  const sudah = m.makan >= nyawa;
  return [el('div', { class: 'dua-kolom' },
    el('section', {}, el('h3', {}, 'Makan bersama'), el('p', {}, sudah ? `Tim sudah kenyang. Nyawa +${Math.round(m.makan * 100)}% di ekspedisi berikutnya.` : `Nyawa seluruh tim +${persen}% di ekspedisi berikutnya.`),
      el('div', { class: 'sebaris' }, tombol('Makan bersama', () => lakukan({ a: 'makan' }), { bisa: !sudah && cukup(m, MAKAN_BERSAMA.biaya) }), biaya(m, MAKAN_BERSAMA.biaya))),
    el('section', {}, el('h3', {}, 'Ikan'), el('p', {}, m.ikan ? `Ada ${m.ikan} ikan dari kolam.` : 'Belum ada ikan. Memancinglah di kolam.'),
      el('div', { class: 'sebaris' }, tombol('Masak satu ikan', () => lakukan({ a: 'masakIkan' }), { bisa: m.ikan > 0 && m.bahan.makanan + IKAN_JADI_MAKANAN <= kapasitas(m) }), el('span', { class: 'redup' }, `Menjadi ${IKAN_JADI_MAKANAN} bahan makanan`))),
  )];
}

function altar({ markas: m, lakukan }: Konteks): HTMLElement[] {
  return [
    el('p', { class: 'redup' }, 'Upgrade dibeli dengan Jiwa dan berlaku untuk seluruh tim.'),
    el('ul', { class: 'para-resep' }, ...ID_UPGRADE.map((u) => {
      const { nama, efek, maks } = UPGRADE[u];
      const kini = m.upgrade[u];
      const harga = hargaUpgrade(u, kini + 1);
      const batas = batasUpgrade(m, u);
      return el('li', {}, el('span', { class: 'tingkat-jiwa', 'aria-label': `Tingkat ${kini} dari ${maks}` }, `${kini}/${maks}`),
        el('span', { class: 'isi-resep' }, el('b', {}, nama), el('small', {}, `${efek} per tingkat`)),
        kini >= maks ? el('span', { class: 'redup' }, 'Penuh') : kini >= batas ? el('span', { class: 'redup kecil' }, 'Butuh Altar Jiwa tingkat berikutnya') : tombol(`${bilangan(harga)} Jiwa`, () => lakukan({ a: 'upgrade', id: u }), { kecil: true, bisa: m.jiwa >= harga }));
    })),
  ];
}

function pedagang({ tim, id, lakukan }: Konteks): HTMLElement[] {
  const e = tim.ekspedisi!;
  const penuh = !tim.pemain[id]!.bekal.includes(null);
  return [
    el('p', {}, 'Bekal ditukar dengan bahan yang terkumpul di ekspedisi ini.'),
    el('p', { class: 'redup' }, `Terkumpul: ${teksBahan(e.hasil) || 'belum ada bahan'}.${penuh ? ' Slot bekalmu penuh.' : ''}`),
    el('ul', { class: 'para-resep' }, ...ID_BEKAL.map((b) => {
      const harga = hargaPedagang(b);
      const bisa = !penuh && Object.entries(harga).every(([n, v]) => (e.hasil[n as keyof typeof harga] ?? 0) >= v);
      return el('li', {}, ikonBekal(b), el('span', { class: 'isi-resep' }, el('b', {}, dataBekal(b).nama), el('small', {}, dataBekal(b).efek)), el('span', { class: 'redup' }, teksBahan(harga)), tombol('Tukar', () => lakukan({ a: 'beli', id: b }), { kecil: true, bisa }));
    })),
  ];
}
