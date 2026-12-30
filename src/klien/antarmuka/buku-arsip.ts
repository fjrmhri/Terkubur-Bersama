import { teksEfekArmor } from '../../bersama/armor';
import { adalahIdArmor, batasLevelArsip, biayaLevel, cukup, ID_PERLENGKAPAN, type CatatanArsip, type IdPerlengkapan } from '../../bersama/simpanan';
import { dataArmor, KELAS_ARMOR } from '../../data/armor';
import { dataKostum, ID_KOSTUM, type IdKostum } from '../../data/hadiah';
import { UPGRADE_ARSIP } from '../../data/markas';
import { DATA_JENIS, dataSenjata, RARITY, type IdSenjata, type Rarity } from '../../data/senjata';
import type { Potretan } from '../dunia/juru-potret';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import { namaPerlengkapan } from '../jaringan/markas';
import { bilangan, biaya } from './biaya';
import { BarisTingkat, isiUlang, kurangiGerak, PapanNama, type Halaman, type Pemotret } from './halaman';
import type { Konteks } from './layar-markas';
import { angkaArmor } from './kartu-armor';
import { angkaSenjata, daftarAngka } from './kartu-senjata';
import { barisMutu, uraian } from './uraian';
import { el, tombol } from './unsur';

const PITA = { senjata: 'Senjata', armor: 'Armor', kostum: 'Kostum' } as const;
type Pita = keyof typeof PITA;
/** Satu baris di halaman kiri. `null` adalah jubah biasa. */
type Isi = IdPerlengkapan | IdKostum | null;
const BARIS = 7;
const LAMA_BALIK = 480;
const PUTAR = 0.7;
const GAMBAR = { lebar: 600, tinggi: 357, kecil: 128 };

/** Buku besar di mimbar. Halaman kiri berisi daftar, dan halaman kanan satu catatan. */
export class BukuArsip implements Halaman {
  readonly unsur: HTMLElement;
  private readonly papan: PapanNama;
  private readonly tingkat = new BarisTingkat('arsip');
  private readonly pita = el('nav', { class: 'pita-buku', 'aria-label': 'Bab' });
  private readonly kiri = el('div', { class: 'halaman-buku kiri' });
  private readonly kanan = el('div', { class: 'halaman-buku kanan' });
  private readonly buku = el('div', { class: 'buku' }, this.kiri, this.kanan);
  private readonly gambar = el('canvas', { class: 'gambar-buku', width: String(GAMBAR.lebar), height: String(GAMBAR.tinggi), 'aria-hidden': 'true' });
  /** Gambar kecil di daftar, dibuat sekali untuk setiap benda. */
  private readonly kecil = new Map<Isi, HTMLCanvasElement>();
  private antre: Isi[] = [];
  private konteks!: Konteks;
  private bab: Pita = 'senjata';
  private lembar = 0;
  private readonly pilih: Record<Pita, Isi> = { senjata: null, armor: null, kostum: null };
  private sudut = 0;
  /** Sebelum memilih sendiri, yang terbuka adalah kostum yang sedang dipakai. */
  private kostumDilihat = false;
  /** Level dan rarity catatan yang terbuka, untuk mengetahui kapan capnya baru ditekan. */
  private cap = '';

  constructor(tutup: () => void) {
    this.papan = new PapanNama('arsip', tutup);
    this.unsur = el('section', { class: 'layar-benda buku-arsip', 'aria-label': 'Arsip Perlengkapan' }, this.papan.unsur, el('div', { class: 'wadah-buku' }, this.pita, this.buku), this.tingkat.unsur);
  }

  atur(k: Konteks): void {
    this.konteks = k;
    this.papan.atur(k);
    this.tingkat.atur(k);
    this.susun();
  }

  gerak(dt: number, potret: Pemotret): void {
    this.sudut += dt * PUTAR;
    // Satu gambar kecil setiap bingkai, supaya halaman baru tidak tersendat.
    const satu = this.antre.shift();
    if (satu !== undefined) potret(this.kecil.get(satu)!, this.potretan(satu), 0.35);
    const pilih = this.terpilih();
    if (pilih !== undefined) potret(this.gambar, this.potretan(pilih), this.sudut);
  }

  private potretan(i: Isi): Potretan {
    if (i !== null && (ID_PERLENGKAPAN as readonly string[]).includes(i)) return { perlengkapan: i as IdPerlengkapan };
    const { anggota, id } = this.konteks;
    return { kostum: i as IdKostum | null, warna: WARNA_PEMAIN[anggota.find((a) => a.id === id)?.tempat ?? 0]! };
  }

  private daftar(bab: Pita): Isi[] {
    const { markas: m } = this.konteks;
    if (bab === 'kostum') return m.kostum.length ? [null, ...ID_KOSTUM.filter((k) => m.kostum.includes(k))] : [];
    return ID_PERLENGKAPAN.filter((i) => m.arsip[i] && adalahIdArmor(i) === (bab === 'armor'));
  }

  private terpilih(): Isi | undefined {
    const isi = this.daftar(this.bab);
    if (this.bab === 'kostum' && !this.kostumDilihat) return isi.length ? this.dipakai() : undefined;
    return isi.includes(this.pilih[this.bab]) ? this.pilih[this.bab] : isi[0];
  }

  private susun(): void {
    isiUlang(this.pita, ...(Object.keys(PITA) as Pita[]).map((b) =>
      el('button', { type: 'button', class: `pita ${b === this.bab ? 'dipilih' : ''}`, 'aria-pressed': String(b === this.bab), 'data-bab': b, click: () => this.bukaBab(b) }, PITA[b], el('small', {}, String(Math.max(0, this.daftar(b).length - (b === 'kostum' ? 1 : 0)))))));
    this.susunKiri();
    this.susunKanan();
  }

  private bukaBab(b: Pita): void {
    if (b === this.bab) return;
    const urutan = Object.keys(PITA);
    this.balik(urutan.indexOf(b) > urutan.indexOf(this.bab), () => {
      this.bab = b;
      this.lembar = 0;
      this.susun();
    });
  }

  private gambarKecil(i: Isi): HTMLCanvasElement {
    let k = this.kecil.get(i);
    if (!k) {
      this.kecil.set(i, (k = el('canvas', { width: String(GAMBAR.kecil), height: String(GAMBAR.kecil), 'aria-hidden': 'true' })));
      this.antre.push(i);
    }
    return k;
  }

  private nama(i: Isi): string {
    if (i === null) return 'Jubah biasa';
    return this.bab === 'kostum' ? dataKostum(i as IdKostum).nama : namaPerlengkapan(i as IdPerlengkapan);
  }

  private susunKiri(): void {
    const { markas: m } = this.konteks;
    const semua = this.daftar(this.bab);
    const lembar = Math.max(1, Math.ceil(semua.length / BARIS));
    this.lembar = Math.min(this.lembar, lembar - 1);
    const terpilih = this.terpilih();
    const geser = (n: number) => () => this.balik(n > 0, () => {
      this.lembar += n;
      this.pilih[this.bab] = this.daftar(this.bab)[this.lembar * BARIS]!;
      this.susun();
    });
    isiUlang(this.kiri,
      el('h3', {}, PITA[this.bab]),
      semua.length > 0 && el('ul', { class: 'daftar-buku' }, ...semua.slice(this.lembar * BARIS, (this.lembar + 1) * BARIS).map((i) => {
        const c = this.bab === 'kostum' ? null : m.arsip[i as IdPerlengkapan]!;
        return el('li', {}, el('button', { type: 'button', class: `entri ${i === terpilih ? 'dipilih' : ''}`, 'aria-pressed': String(i === terpilih), 'data-catatan': String(i), style: `--rarity:${c ? RARITY[c.rarity].warna : '#6b4a26'}`, click: () => this.buka(i) },
          this.gambarKecil(i), el('span', {}, this.nama(i)), el('small', {}, c ? `Level ${c.level}` : i === this.dipakai() ? 'Dipakai' : '')));
      })),
      !semua.length && el('p', { class: 'kosong' }, this.bab === 'kostum' ? 'Menangkan kostum di Arena Latihan atau papan lempar kapak. Kostum hanya mengubah tampilan.' : 'Belum ada catatan. Bawa perlengkapan masuk ke dungeon, dan namanya akan ditulis di sini.'),
      lembar > 1 && el('div', { class: 'nomor-halaman' }, tombol('Sebelumnya', geser(-1), { kecil: true, bisa: this.lembar > 0 }), el('span', {}, `${this.lembar + 1} / ${lembar}`), tombol('Berikutnya', geser(1), { kecil: true, bisa: this.lembar < lembar - 1 })));
  }

  private dipakai(): IdKostum | null {
    const { markas: m, tim, id } = this.konteks;
    return m.anggota[tim.pemain[id]?.nama ?? '']?.kostum ?? null;
  }

  private buka(i: Isi): void {
    const isi = this.daftar(this.bab);
    const lalu = this.terpilih();
    if (i === lalu) return;
    this.balik(isi.indexOf(i) > isi.indexOf(lalu ?? null), () => {
      this.pilih[this.bab] = i;
      if (this.bab === 'kostum') this.kostumDilihat = true;
      this.sudut = 0;
      this.susun();
    });
  }

  private susunKanan(): void {
    const i = this.terpilih();
    if (i === undefined) {
      this.cap = '';
      return isiUlang(this.kanan, el('p', { class: 'kosong' }, 'Yang sudah ditingkatkan muncul lebih sering dan langsung memakai level barunya di meja senjata.'));
    }
    if (this.bab === 'kostum') return this.susunKostum(i as IdKostum | null);
    const { markas: m, lakukan } = this.konteks;
    const id = i as IdPerlengkapan;
    const c = m.arsip[id]!;
    const r = RARITY[c.rarity];
    const [jenis, efek] = adalahIdArmor(id) ? [`Armor ${KELAS_ARMOR[dataArmor(id).kelas].nama}`, teksEfekArmor(id, c.rarity)] : [DATA_JENIS[dataSenjata(id).jenis].nama, dataSenjata(id).efek];
    const batas = batasLevelArsip(m);
    const harga = biayaLevel(id, c.level);
    const berikut = UPGRADE_ARSIP.rarity[c.rarity + 1];
    this.kanan.style.setProperty('--rarity', r.warna);
    isiUlang(this.kanan, this.gambar,
      el('h3', {}, namaPerlengkapan(id)),
      barisMutu(c.rarity, c.level, jenis),
      el('div', { class: 'isi-catatan' }, daftarAngka([...this.angka(id, c), ['Dipakai', `${bilangan(c.dipakai)} kali`]]), uraian('Efek khas', efek)),
      el('div', { class: 'para-cap' },
        c.level < UPGRADE_ARSIP.levelMaks && el('div', { class: 'cap-buku' },
          tombol(`Naikkan ke level ${c.level + 1}`, () => lakukan({ a: 'arsip', id, naik: 'level' }), { bisa: c.level < batas && cukup(m, harga) }),
          c.level < batas ? biaya(m, harga) : el('span', { class: 'syarat' }, `Butuh Arsip Perlengkapan tingkat ${m.bangunan.arsip + 1}.`)),
        berikut && el('div', { class: 'cap-buku' },
          tombol(`Naikkan ke ${RARITY[(c.rarity + 1) as Rarity].nama}`, () => lakukan({ a: 'arsip', id, naik: 'rarity' }), { bisa: c.level >= berikut.level && cukup(m, berikut.biaya) }),
          c.level >= berikut.level ? biaya(m, berikut.biaya) : el('span', { class: 'syarat' }, `Butuh level ${berikut.level}.`))));
    this.tekanCap(id, `${c.rarity}:${c.level}`, `Level ${c.level}`);
  }

  /** Angka pada level ini, dan angkanya setelah naik satu level. */
  private angka(id: IdPerlengkapan, { level, rarity }: CatatanArsip): [string, Node | string][] {
    const pada = (l: number) => (adalahIdArmor(id) ? angkaArmor({ n: 0, id, level: l, rarity, tanda: 'api', sisa: 1 }) : angkaSenjata(id as IdSenjata, l, rarity));
    const naik = level < UPGRADE_ARSIP.levelMaks ? pada(level + 1) : [];
    return pada(level).map(([nama, kini], i) => [nama, naik[i] && naik[i][1] !== kini ? el('span', {}, kini, el('small', {}, ` jadi ${naik[i][1]}`)) : kini]);
  }

  private susunKostum(i: IdKostum | null): void {
    this.cap = '';
    const dipakai = this.dipakai() === i;
    this.kanan.style.setProperty('--rarity', '#6b4a26');
    isiUlang(this.kanan, this.gambar, el('h3', {}, this.nama(i)), el('p', { class: 'silsilah' }, 'Kostum hanya mengubah tampilan, dan terlihat oleh semua teman.'),
      el('div', { class: 'para-cap' }, el('div', { class: 'cap-buku' }, tombol(dipakai ? 'Sedang dipakai' : 'Pakai', () => this.konteks.lakukan({ a: 'kostum', id: i }), { bisa: !dipakai }))));
  }

  /** Upgrade yang berhasil dibubuhi cap di gambarnya. */
  private tekanCap(id: IdPerlengkapan, nilai: string, teks: string): void {
    const baru = `${id}:${nilai}`;
    const naik = this.cap.startsWith(`${id}:`) && this.cap !== baru;
    this.cap = baru;
    if (!naik) return;
    const cap = el('span', { class: 'cap-tinta', role: 'status' }, teks);
    // Di lapisan buku, supaya tidak ikut terhapus saat isi halamannya ditulis ulang.
    this.buku.append(cap);
    void cap.animate([{ opacity: 0, transform: 'rotate(-14deg) scale(2.2)' }, { opacity: 1, transform: 'rotate(-14deg) scale(1)', offset: 0.14 }, { opacity: 1, transform: 'rotate(-14deg) scale(1)', offset: 0.75 }, { opacity: 0, transform: 'rotate(-14deg) scale(1)' }], { duration: 1_800, easing: 'ease-out' }).finished.then(() => cap.remove(), () => {});
  }

  /** Selembar kertas dibalik di atas buku. Isinya sudah berganti di bawahnya. */
  private balik(maju: boolean, ganti: () => void): void {
    this.buku.querySelector('.daun')?.remove();
    if (kurangiGerak()) return ganti();
    const depan = el('div', { class: 'muka' });
    const salin = this.kanan.cloneNode(true) as HTMLElement;
    const [asal, tujuan] = [this.kanan.querySelector('canvas'), salin.querySelector('canvas')];
    if (asal && tujuan) tujuan.getContext('2d')!.drawImage(asal, 0, 0);
    if (maju) depan.append(salin);
    const daun = el('div', { class: 'daun', 'aria-hidden': 'true', inert: true }, depan, el('div', { class: 'muka belakang' }));
    ganti();
    this.buku.append(daun);
    const [dari, ke] = maju ? [0, -180] : [-180, 0];
    void daun.animate([{ transform: `rotateY(${dari}deg)` }, { transform: `rotateY(${ke}deg)` }], { duration: LAMA_BALIK, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished.then(() => daun.remove(), () => {});
  }
}
