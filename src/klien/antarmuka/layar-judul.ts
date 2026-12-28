import { bacaKode } from '../../bersama/kode';
import { bersihkanNama } from '../../bersama/teks';
import { BATAS_TEKS } from '../../data/jaringan';
import { WILAYAH } from '../../data/wilayah';
import { kapanMain, type TimTersimpan } from '../tim-tersimpan';
import { el } from './unsur';

/** Halaman awal: pernyataan usia, nama, lalu melanjutkan tim, membuat tim, atau masuk dengan kode. */
export class LayarJudul {
  readonly unsur: HTMLElement;
  onPengaturan: () => void = () => {};
  onKredit: () => void = () => {};
  /** `kode` bernilai null untuk membuat tim baru. */
  onMasuk: (nama: string, kode: string | null) => Promise<void> = async () => {};
  private readonly usia = el('input', { type: 'checkbox', id: 'usia' });
  private readonly nama = el('input', { type: 'text', id: 'nama', maxlength: String(BATAS_TEKS.nama), autocomplete: 'off', placeholder: 'Nama yang dilihat teman' });
  private readonly kode = el('input', { type: 'text', id: 'kode', class: 'kode', maxlength: '11', autocomplete: 'off', spellcheck: 'false', placeholder: 'Kode 8 karakter' });
  onLupakan: (kode: string) => void = () => {};
  private readonly daftarTim = el('ul', { class: 'para-tim' });
  private readonly bagianTim = el('section', { class: 'bidang', hidden: true }, el('span', {}, 'Tim tersimpan'), this.daftarTim);
  private readonly baru = el('div', { class: 'baru' });
  private readonly lain = el('div', { class: 'sama' });
  private readonly buat = el('button', { type: 'button', class: 'tombol utama', id: 'buat', click: () => void this.kirim(null) }, 'Buat tim baru');
  private readonly gabung = el('button', { type: 'submit', class: 'tombol', id: 'gabung' }, 'Masuk');
  /** Kode yang tombol lupakannya sudah ditekan sekali. */
  private yakin = '';
  private tim: readonly TimTersimpan[] = [];
  private readonly salah = el('p', { class: 'salah', role: 'alert' });

  constructor(namaAwal: string, tim: readonly TimTersimpan[], kodeAwal: string) {
    this.nama.value = namaAwal;
    this.kode.value = kodeAwal;
    this.unsur = el('main', { class: 'layar judul' },
      el('div', { class: 'buka' },
        el('h1', {}, 'Terkubur Bersama'),
        el('div', { class: 'lembar' },
          el('p', { class: 'batas-usia' }, 'Berisi kekerasan, darah, kematian, dan suara mengejutkan. Khusus usia 21 tahun ke atas.'),
          el('label', { class: 'pilihan' }, this.usia, 'Saya berusia 21 tahun ke atas dan siap melihat isi seperti itu.'),
          el('label', { class: 'bidang' }, el('span', {}, 'Nama'), this.nama),
          this.bagianTim,
          this.baru,
          el('div', { class: 'pemisah' }),
          el('form', {
            class: 'bidang',
            submit: (e: Event) => {
              e.preventDefault();
              void this.kirim(this.kode.value);
            },
          }, el('label', { for: 'kode', class: 'redup' }, 'Sudah punya kode dari teman?'), el('div', { class: 'sebaris' }, this.kode, this.gabung)),
          this.salah,
          this.lain,
        ),
      ),
    );
    this.lain.append(
      el('button', { type: 'button', class: 'tombol kecil', id: 'pengaturan-judul', click: () => this.onPengaturan() }, 'Pengaturan'),
      el('button', { type: 'button', class: 'tombol kecil', id: 'kredit', click: () => this.onKredit() }, 'Kredit'),
    );
    this.aturTim(tim);
  }

  /** Tim terakhir menjadi tombol utama, supaya kemajuannya tidak tertukar dengan tim baru yang kosong. */
  aturTim(tim: readonly TimTersimpan[]): void {
    this.tim = tim;
    this.bagianTim.hidden = !tim.length;
    this.buat.className = tim.length ? 'tombol kecil' : 'tombol utama';
    this.baru.hidden = !!tim.length;
    if (tim.length) this.lain.prepend(this.buat);
    else this.baru.append(this.buat);
    this.daftarTim.replaceChildren(...tim.map((t, i) => el('li', {},
      el('button', { type: 'button', class: `tombol tim-tersimpan ${i ? '' : 'utama'}`, 'data-tim': t.kode, click: () => void this.kirim(t.kode) },
        el('strong', {}, i ? t.kode : `Lanjutkan ${t.kode}`), ...this.keterangan(t).map((k) => el('small', {}, k))),
      el('button', { type: 'button', class: 'tombol kecil', 'data-lupakan': t.kode, click: () => this.lupakan(t.kode) }, this.yakin === t.kode ? 'Yakin?' : 'Lupakan'),
    )));
  }

  private keterangan({ nama, main, ringkas: r }: TimTersimpan): string[] {
    const kapan = main ? `Dimainkan ${kapanMain(main, Date.now())}` : '';
    if (!r) return [kapan || 'Pernah dimainkan di browser ini'];
    return [
      `${WILAYAH[r.wilayah].nama}, ${nama} level ${r.level}${r.teman.length ? ` bersama ${r.teman.join(', ')}` : ''}`,
      r.lanjut ? `Ekspedisi belum selesai di dungeon ${r.lanjut}` : `${r.ekspedisi} ekspedisi. ${kapan}`,
    ];
  }

  private lupakan(kode: string): void {
    if (this.yakin === kode) {
      this.yakin = '';
      this.tampilkanSalah('');
      return this.onLupakan(kode);
    }
    this.yakin = kode;
    this.tampilkanSalah(`Tim ${kode} hanya bisa dibuka lagi dengan kodenya. Catat dulu kalau masih dibutuhkan.`);
    this.aturTim(this.tim);
    this.daftarTim.querySelector<HTMLElement>(`[data-lupakan="${kode}"]`)?.focus();
  }

  tampilkanSalah(teks: string): void {
    this.salah.textContent = teks;
  }

  private async kirim(kodeMentah: string | null): Promise<void> {
    this.tampilkanSalah('');
    const nama = bersihkanNama(this.nama.value);
    if (!this.usia.checked) return this.tolak('Centang pernyataan usia dulu.', this.usia);
    if (!nama) return this.tolak('Isi namamu dulu.', this.nama);
    const kode = kodeMentah === null ? null : bacaKode(kodeMentah);
    if (kodeMentah !== null && !kode) return this.tolak('Kode tim terdiri dari 8 huruf dan angka, tanpa 0, 1, I, dan O.', this.kode);
    this.bekukan(true);
    try {
      await this.onMasuk(nama, kode);
    } catch (e) {
      this.tampilkanSalah(e instanceof Error ? e.message : String(e));
    } finally {
      this.bekukan(false);
    }
  }

  private bekukan(beku: boolean): void {
    for (const t of [this.buat, this.gabung, ...this.daftarTim.querySelectorAll('button')]) t.disabled = beku;
  }

  private tolak(teks: string, bidang: HTMLElement): void {
    this.tampilkanSalah(teks);
    bidang.focus();
  }
}
