import { bacaKode } from '../../bersama/kode';
import { bersihkanNama } from '../../bersama/teks';
import { BATAS_TEKS } from '../../data/jaringan';
import { el } from './unsur';

/** Halaman awal: pernyataan usia, nama, buat tim, atau masuk dengan kode. */
export class LayarJudul {
  readonly unsur: HTMLElement;
  onPengaturan: () => void = () => {};
  onKredit: () => void = () => {};
  /** `kode` bernilai null untuk membuat tim baru. */
  onMasuk: (nama: string, kode: string | null) => Promise<void> = async () => {};
  private readonly usia = el('input', { type: 'checkbox', id: 'usia' });
  private readonly nama = el('input', { type: 'text', id: 'nama', maxlength: String(BATAS_TEKS.nama), autocomplete: 'off', placeholder: 'Nama yang dilihat teman' });
  private readonly kode = el('input', { type: 'text', id: 'kode', class: 'kode', maxlength: '11', autocomplete: 'off', spellcheck: 'false', placeholder: 'Kode 8 karakter' });
  private readonly salah = el('p', { class: 'salah', role: 'alert' });
  private readonly tombol: HTMLButtonElement[];

  constructor(namaAwal: string, kodeAwal: string) {
    this.nama.value = namaAwal;
    this.kode.value = kodeAwal;
    const buat = el('button', { type: 'button', class: 'tombol utama', id: 'buat', click: () => void this.kirim(null) }, 'Buat tim baru');
    const gabung = el('button', { type: 'submit', class: 'tombol', id: 'gabung' }, 'Masuk');
    this.tombol = [buat, gabung];
    this.unsur = el('main', { class: 'layar judul' },
      el('div', { class: 'buka' },
        el('h1', {}, 'Terkubur Bersama'),
        el('div', { class: 'lembar' },
          el('p', { class: 'batas-usia' }, 'Berisi kekerasan, darah, kematian, dan suara mengejutkan. Khusus usia 21 tahun ke atas.'),
          el('label', { class: 'pilihan' }, this.usia, 'Saya berusia 21 tahun ke atas dan siap melihat isi seperti itu.'),
          el('label', { class: 'bidang' }, el('span', {}, 'Nama'), this.nama),
          buat,
          el('div', { class: 'pemisah' }),
          el('form', {
            class: 'bidang',
            submit: (e: Event) => {
              e.preventDefault();
              void this.kirim(this.kode.value);
            },
          }, el('label', { for: 'kode', class: 'redup' }, kodeAwal ? 'Masuk ke tim yang sudah ada' : 'Sudah punya kode dari teman?'), el('div', { class: 'sebaris' }, this.kode, gabung)),
          this.salah,
          el('div', { class: 'sebaris' },
            el('button', { type: 'button', class: 'tombol kecil', id: 'pengaturan-judul', click: () => this.onPengaturan() }, 'Pengaturan'),
            el('button', { type: 'button', class: 'tombol kecil', id: 'kredit', click: () => this.onKredit() }, 'Kredit'),
          ),
        ),
      ),
    );
  }

  aturKode(kode: string): void {
    this.kode.value = kode;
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
    for (const t of this.tombol) t.disabled = true;
    try {
      await this.onMasuk(nama, kode);
    } catch (e) {
      this.tampilkanSalah(e instanceof Error ? e.message : String(e));
    } finally {
      for (const t of this.tombol) t.disabled = false;
    }
  }

  private tolak(teks: string, bidang: HTMLElement): void {
    this.tampilkanSalah(teks);
    bidang.focus();
  }
}
