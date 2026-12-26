import './antarmuka/gaya.css';
import { Fisika } from '../bersama/gerak';
import { jarakDariVolume } from '../bersama/suara';
import { RUANGAN_UJI } from '../data/ruangan-uji';
import { Kendali } from './antarmuka/kendali';
import { LayarJudul } from './antarmuka/layar-judul';
import { LayarLobi } from './antarmuka/layar-lobi';
import { LayarMain, teksStatus } from './antarmuka/layar-main';
import { Obrolan } from './antarmuka/obrolan';
import { el } from './antarmuka/unsur';
import { Adegan } from './dunia/adegan';
import { WARNA_PEMAIN } from './dunia/rupa-pemain';
import { mulaiDetak } from './jaringan/detak';
import { buatTim } from './jaringan/sambungan';
import { Sesi } from './jaringan/sesi';
import { bacaSetelan, simpanSetelan } from './simpanan';
import { konteksAudio, Mikrofon, type ModeBicara } from './suara/mikrofon';
import { Voice } from './suara/voice';

const kanvas = document.querySelector<HTMLCanvasElement>('#kanvas')!;
const lapis = document.querySelector<HTMLElement>('#lapis')!;
const setelan = bacaSetelan();
const adegan = new Adegan(kanvas, RUANGAN_UJI);
const kendali = new Kendali(kanvas);
const voice = new Voice();
const judul = new LayarJudul(setelan.nama);
const lobi = new LayarLobi();
const main = new LayarMain();
const obrolan = new Obrolan();
const pemberitahuan = el('p', { class: 'pemberitahuan', role: 'status' });
const fisikaSiap = Fisika.siapkan().then(() => new Fisika(RUANGAN_UJI));

let sesi: Sesi | null = null;
let mik: Mikrofon | null = null;
let terputus = false;
let anggotaLama = new Map<number, string>();
let posisiLama = { x: 0, z: 0 };
let laju = 0;

function tampilkan(layar: { unsur: HTMLElement; tempatObrolan?: HTMLElement }): void {
  layar.tempatObrolan?.append(obrolan.unsur);
  lapis.replaceChildren(layar.unsur, pemberitahuan);
}

function perbaruiAnggota(): void {
  if (!sesi) return;
  const { anggota, id, bermain, bolehMulai } = sesi;
  lobi.perbarui({ anggota, id, bermain, bolehMulai, status: (i) => sesi!.statusTeman(i) });
  main.perbaruiAnggota(anggota, id, (i) => voice.apakahBisu(i));
  adegan.aturLilin(anggota.length);
  const baru = new Map(anggota.map((a) => [a.id, a.nama]));
  if (!terputus && anggotaLama.size) {
    for (const [i, nama] of baru) if (!anggotaLama.has(i)) obrolan.tambah(null, `${nama} bergabung.`);
    for (const [i, nama] of anggotaLama) if (!baru.has(i)) obrolan.tambah(null, `${nama} pergi.`);
  }
  if (anggota.length) anggotaLama = baru;
}

async function masuk(nama: string, kode: string | null): Promise<void> {
  konteksAudio();
  const fisika = await fisikaSiap;
  const s = await Sesi.masuk(kode ?? (await buatTim()), nama, RUANGAN_UJI, fisika, voice);
  sesi = s;
  terputus = false;
  anggotaLama = new Map();
  setelan.nama = nama;
  simpanSetelan(setelan);
  obrolan.kosongkan();
  s.onAnggota = perbaruiAnggota;
  s.onChat = (pengirim, teks, dari) => {
    const tempat = s.anggota.find((a) => a.id === dari)?.tempat;
    obrolan.tambah(pengirim, teks, tempat === undefined ? '' : WARNA_PEMAIN[tempat]);
  };
  s.onPukul = (id) => {
    if (id !== s.id) return;
    adegan.terpukul();
    main.terpukul();
  };
  s.onTerputus = (putus) => {
    terputus = putus;
    perbaruiAnggota();
  };
  s.onBerakhir = (alasan) => {
    keluar();
    judul.tampilkanSalah(alasan);
  };
  s.onMulai = () => void turun();
  s.ambilMasukan = () => kendali.ambil();
  s.ambilVolume = () => mik?.volume() ?? 0;
  if (mik) s.pasangMikrofon(mik.trek);
  lobi.siapkan(s.kode, setelan.mode, mik, !!setelan.kalibrasi);
  perbaruiAnggota();
  tampilkan(lobi);
}

/** Memasuki dunia. Tanpa klik yang baru, kursor tidak bisa dikunci, jadi pemain diajak mengeklik dulu. */
async function turun(): Promise<void> {
  sesi?.turun();
  main.aturMode(setelan.mode);
  main.aturMenu(false);
  tampilkan(main);
  if (!(await kendali.kunci()) && !kendali.aktif) main.ajak();
}

function keluar(): void {
  sesi?.keluar();
  sesi = null;
  terputus = false;
  adegan.aturLilin(1);
  document.exitPointerLock();
  tampilkan(judul);
}

function aturMode(mode: ModeBicara): void {
  setelan.mode = mode;
  simpanSetelan(setelan);
  if (mik) mik.mode = mode;
}

judul.onMasuk = masuk;
lobi.onNyalakan = async () => {
  mik = await Mikrofon.minta();
  mik.mode = setelan.mode;
  if (setelan.kalibrasi) mik.pakai(setelan.kalibrasi);
  sesi?.pasangMikrofon(mik.trek);
  return mik;
};
lobi.onKalibrasi = (hasil) => {
  mik?.pakai(hasil);
  setelan.kalibrasi = hasil;
  simpanSetelan(setelan);
};
lobi.onMode = aturMode;
lobi.onKeluar = keluar;
lobi.onSiap = (siap) => sesi?.aturSiap(siap);
lobi.onTurun = () => {
  if (sesi?.bermain) void turun();
  else sesi?.mulaiPermainan();
};
main.onMode = aturMode;
main.onKeluar = keluar;
main.onLanjut = () => void kendali.kunci();
main.onBisukan = (id) => {
  voice.bisukan(id, !voice.apakahBisu(id));
  perbaruiAnggota();
};
obrolan.onKirim = (teks) => sesi?.kirimChat(teks);
obrolan.onSelesai = () => kanvas.focus();
kendali.onChat = () => obrolan.buka();
kendali.onBicara = (ditahan) => {
  if (mik) mik.ditekan = ditahan;
};
kendali.onKunci = (terkunci) => {
  if (!terkunci) obrolan.tutup();
  if (sesi?.prediksi) main.aturMenu(!terkunci);
};
addEventListener('pagehide', () => sesi?.keluar());

mulaiDetak((kini) => sesi?.detak(kini));

let bingkaiLalu = performance.now();
function gambar(kini: number): void {
  requestAnimationFrame(gambar);
  const dt = Math.min(0.1, Math.max(0, (kini - bingkaiLalu) / 1000));
  bingkaiLalu = kini;
  const teks = sesi ? teksStatus(terputus, sesi.statusHost()) : '';
  if (pemberitahuan.textContent !== teks) pemberitahuan.textContent = teks;
  pemberitahuan.hidden = !teks;

  if (!sesi?.prediksi) {
    if (sesi) lobi.gerak(dt);
    adegan.gambarLatar(dt, sesi?.anggota ?? [], sesi ? 0 : 0.2);
    return;
  }
  const { prediksi, id } = sesi;
  const p = prediksi.posisi(sesi.alfaLangkah, dt);
  if (dt > 0) laju += (Math.min(8, Math.hypot(p.x - posisiLama.x, p.z - posisiLama.z) / dt) - laju) * Math.min(1, dt * 12);
  posisiLama = p;
  const dunia = sesi.dunia();
  const { jongkok, menapak } = prediksi.kini;
  adegan.gambarMain(dt, { ...p, putar: kendali.putar, angguk: kendali.angguk, jongkok, menapak, laju }, id, dunia, sesi.anggota);

  const c = Math.cos(kendali.putar);
  const s = Math.sin(kendali.putar);
  for (const t of dunia?.pemain ?? []) {
    const dx = t.x - p.x;
    const dz = t.z - p.z;
    if (t.id !== id) voice.aturArah(t.id, { x: dx * c - dz * s, y: t.y - p.y, z: dx * s + dz * c });
  }
  const saya = dunia?.pemain.find((t) => t.id === id);
  const jarakVoice = mik?.terbuka ? jarakDariVolume(mik.volumeMentah()) : 0;
  main.gerak(dt, Math.max(jarakVoice, saya?.jarakSuara ?? 0), dunia?.pemain ?? []);
  main.aturMikrofon({ ada: !!mik, terbuka: mik?.terbuka ?? false, mode: setelan.mode });
}

adegan.aturLilin(1);
tampilkan(judul);
requestAnimationFrame(gambar);

if (new URLSearchParams(location.search).has('uji')) {
  // Pintu untuk uji browser di folder uji/. Hanya terbuka lewat alamat ?uji.
  Object.assign(window, {
    uji: {
      get sesi() {
        return sesi;
      },
      kendali,
      voice,
      keadaan: () => ({
        id: sesi?.id,
        host: sesi?.host,
        anggota: sesi?.anggota.map((a) => a.id) ?? [],
        saya: sesi?.prediksi && { ...sesi.prediksi.kini },
        dunia: sesi?.dunia() ?? null,
        statusHost: sesi?.statusHost(),
        penguat: voice.daftarPenguat(),
        volume: mik?.volume() ?? 0,
      }),
    },
  });
}
