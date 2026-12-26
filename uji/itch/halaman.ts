import '../../src/klien/antarmuka/gaya.css';
import './halaman.css';

type Nilai = { teks: string; lolos?: boolean };

const ambil = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const alamat: string = import.meta.env.VITE_ALAMAT_SERVER ?? '';
const hasil = new Map<string, Nilai>([
  ['Asal halaman', { teks: location.origin }],
  ['Di dalam bingkai', { teks: self === top ? 'tidak' : 'ya' }],
  ['Browser', { teks: navigator.userAgent }],
  ['Mikrofon', { teks: 'belum diuji' }],
  ['Penguncian kursor', { teks: 'belum diuji' }],
]);

function catat(nama: string, nilai: Nilai): void {
  hasil.set(nama, nilai);
  tampilkan();
}

function tampilkan(): void {
  ambil('hasil').replaceChildren(
    ...[...hasil].flatMap(([nama, n]) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = nama;
      dd.textContent = n.teks;
      if (n.lolos !== undefined) dd.className = n.lolos ? 'lolos' : 'gagal';
      return [dt, dd];
    }),
  );
  const baris = [...hasil].map(([nama, n]) => `| ${nama} | ${n.teks.replaceAll('|', '/')} |`);
  ambil<HTMLTextAreaElement>('teks').value = ['| Hal | Hasil |', '| --- | --- |', ...baris].join('\n');
  ambil('cadangan').hidden = ![...hasil.values()].some((n) => n.lolos === false);
}

async function ujiMikrofon(): Promise<void> {
  catat('Mikrofon', { teks: 'menunggu izin' });
  try {
    if (!navigator.mediaDevices) throw new DOMException('mediaDevices tidak tersedia', 'NotSupportedError');
    const aliran = await navigator.mediaDevices.getUserMedia({ audio: true });
    const konteks = new AudioContext();
    const pengukur = konteks.createAnalyser();
    konteks.createMediaStreamSource(aliran).connect(pengukur);
    const data = new Float32Array(pengukur.fftSize);
    let puncak = 0;
    for (let i = 0; i < 40; i++) {
      catat('Mikrofon', { teks: `diizinkan, bicaralah sekarang (puncak ${puncak.toFixed(3)})`, lolos: true });
      await new Promise((r) => setTimeout(r, 75));
      pengukur.getFloatTimeDomainData(data);
      for (const n of data) puncak = Math.max(puncak, Math.abs(n));
    }
    for (const t of aliran.getTracks()) t.stop();
    await konteks.close();
    catat('Mikrofon', { teks: `diizinkan, puncak sinyal ${puncak.toFixed(3)}`, lolos: true });
  } catch (e) {
    catat('Mikrofon', { teks: `ditolak: ${galat(e)}`, lolos: false });
  }
}

async function ujiKursor(): Promise<void> {
  const tombol = ambil('kursor');
  let gerak = 0;
  const hitung = (e: MouseEvent) => (gerak += Math.abs(e.movementX) + Math.abs(e.movementY));
  try {
    const terkunci = new Promise<void>((ya, tidak) => {
      document.addEventListener('pointerlockchange', () => ya(), { once: true });
      document.addEventListener('pointerlockerror', () => tidak(new Error('pointerlockerror')), { once: true });
      setTimeout(() => tidak(new Error('tidak ada jawaban dari browser')), 4_000);
    });
    terkunci.catch(() => {});
    await tombol.requestPointerLock();
    await terkunci;
    document.addEventListener('mousemove', hitung);
    catat('Penguncian kursor', { teks: 'terkunci, gerakkan mouse selama 3 detik', lolos: true });
    await new Promise((r) => setTimeout(r, 3_000));
    catat('Penguncian kursor', { teks: `terkunci, gerak terbaca ${Math.round(gerak)} piksel`, lolos: true });
    document.exitPointerLock();
  } catch (e) {
    catat('Penguncian kursor', { teks: `ditolak: ${galat(e)}`, lolos: false });
  } finally {
    document.removeEventListener('mousemove', hitung);
  }
}

const galat = (e: unknown) => (e instanceof Error ? `${e.name}, ${e.message}` : String(e));

ambil('mikrofon').addEventListener('click', () => void ujiMikrofon());
ambil('kursor').addEventListener('click', () => void ujiKursor());
ambil('salin').addEventListener('click', async () => {
  const teks = ambil<HTMLTextAreaElement>('teks');
  teks.select();
  try {
    await navigator.clipboard.writeText(teks.value);
    ambil('salin').textContent = 'Tersalin';
  } catch {
    // Bingkai bisa menolak papan klip. Teksnya sudah terpilih, tinggal disalin manual.
    ambil('salin').textContent = 'Tekan Ctrl+C untuk menyalin';
  }
});
ambil<HTMLAnchorElement>('tab-baru').href = alamat;
ambil('tab-baru').hidden = !alamat;
ambil('tanpa-alamat').hidden = !!alamat;
tampilkan();
