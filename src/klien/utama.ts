import './antarmuka/gaya.css';
import './antarmuka/benda.css';
import { bacaKode } from '../bersama/kode';
import { Fisika, tinggiMata } from '../bersama/gerak';
import { tolakBekal } from '../bersama/bekal';
import type { Barang } from '../bersama/perlengkapan';
import { letakMeja, type Objek, type Ruangan } from '../bersama/ruangan';
import { sifatPemain } from '../bersama/sifat';
import { jarakDariVolume } from '../bersama/suara';
import { masihBersiap, petaTim, simpulKini } from '../bersama/tempat';
import { ANGKA_BEKAL, RAMUAN } from '../data/bekal';
import { adalahBos, dataBos } from '../data/bos';
import { DEBUFF } from '../data/debuff';
import { TEKS_ISYARAT } from '../data/isyarat';
import { LOKASI } from '../data/lokasi';
import { dataMonster } from '../data/monster';
import { RUANGAN_UJI } from '../data/ruangan-uji';
import { GRAFIK, IRAMA_BINGKAI, KAMERA_LAPAK, MENDEKAT, MUTU, NAMA_MUTU, PERSIAPAN } from '../data/tampilan';
import { dataSenjata } from '../data/senjata';
import { Kendali } from './antarmuka/kendali';
import { LayarAdegan } from './antarmuka/layar-adegan';
import { LayarJudul } from './antarmuka/layar-judul';
import { LayarLobi } from './antarmuka/layar-lobi';
import { LayarEkspedisi } from './antarmuka/layar-ekspedisi';
import { LayarMain, teksStatus, type BosHud } from './antarmuka/layar-main';
import { kurangiGerak } from './antarmuka/halaman';
import { LayarMarkas } from './antarmuka/layar-markas';
import { LayarKredit } from './antarmuka/layar-kredit';
import { LayarPengaturan } from './antarmuka/layar-pengaturan';
import { PanelFps } from './antarmuka/panel-fps';
import { Obrolan } from './antarmuka/obrolan';
import { buatPetunjuk } from './antarmuka/petunjuk';
import { PetunjukBaru } from './antarmuka/petunjuk-baru';
import { teksPermainan } from './antarmuka/petunjuk-markas';
import { el } from './antarmuka/unsur';
import { Adegan } from './dunia/adegan';
import { IramaBingkai } from './irama-bingkai';
import { WARNA_PEMAIN } from './dunia/rupa-pemain';
import { mulaiDetak } from './jaringan/detak';
import { ALAMAT_TAB, buatTim, gantiKode } from './jaringan/sambungan';
import { Sesi } from './jaringan/sesi';
import { EFEK, type Potret } from './jaringan/simulasi';
import { KendaliMarkas } from './kendali-markas';
import { bacaSetelan, simpanSetelan } from './simpanan';
import { tunggu } from './tunggu';
import { catatTim, lupakanTim, ringkasTim } from './tim-tersimpan';
import { konteksAudio, Mikrofon, type ModeBicara } from './suara/mikrofon';
import { TataSuara, type Pendengar } from './suara/tata-suara';
import { Voice } from './suara/voice';

/** Latar judul digambar beberapa kali dulu, supaya shader-nya sudah siap saat diukur. */
const BINGKAI_SEBELUM_UKUR = 20;
/** Layar dianggap berhenti digambar setelah selama ini, dalam milidetik. */
const JEDA_LAYAR = 60;
let layarLalu = 0;
const kanvas = document.querySelector<HTMLCanvasElement>('#kanvas')!;
const lapis = document.querySelector<HTMLElement>('#lapis')!;
const setelan = bacaSetelan();
const adegan = new Adegan(kanvas, RUANGAN_UJI);
const kendali = new Kendali(kanvas);
const voice = new Voice();
const tataSuara = new TataSuara(voice);
const judul = new LayarJudul(setelan.nama, setelan.tim, bacaKode(location.hash.slice(1)) ?? '');
const lobi = new LayarLobi();
const ekspedisi = new LayarEkspedisi();
const layarMarkas = new LayarMarkas();
const markas = new KendaliMarkas(kendali, layarMarkas);
const petunjukBaru = new PetunjukBaru(setelan.petunjuk);
const main = new LayarMain(ekspedisi, layarMarkas.unsur, markas.bangun.unsur, petunjukBaru.unsur);
const layarAdegan = new LayarAdegan();
const pengaturan = new LayarPengaturan(setelan.pengaturan);
const panelFps = new PanelFps();
const kredit = new LayarKredit();
const tirai = el('div', { class: 'tirai', hidden: true }, el('p', {}));
const uji = new URLSearchParams(location.search).get('uji');
const obrolan = new Obrolan();
const pemberitahuan = el('p', { class: 'pemberitahuan', role: 'status' });
const fisikaSiap = Fisika.siapkan();

let sesi: Sesi | null = null;
let mik: Mikrofon | null = null;
let terputus = false;
let anggotaLama = new Map<number, string>();
let posisiLama = { x: 0, z: 0 };
let laju = 0;
/** Monster yang terakhir dipukul pemain ini. */
let terakhirKena = 0;
let tawaran: Barang | null = null;
let dilihat: Objek | null = null;
/** Tempat yang sudah digambar. */
let tempatKini: Ruangan = RUANGAN_UJI;
/** Tempat yang sedang dibangun di balik layar gelap. */
let tempatTujuan: Ruangan | null = null;
/** Ajakan pertama berbeda dari ajakan setelah layar bangunan ditutup. */
let sudahBangun = false;
/** Pengali voice sendiri dari perlengkapan, sama seperti hitungan host. */
let faktorVoice = 1;

/** Browser kadang menolak sekali tepat setelah Esc, jadi tab baru baru ditawarkan setelah beberapa kali. */
const GAGAL_KUNCI_MAKS = 3;
let gagalKunci = 0;

const JARAK_LIHAT = 3;
const SUDUT_LIHAT = 0.32;
const SUDUT_BENDA = 0.75;

function tampilkan(layar: { unsur: HTMLElement; tempatObrolan?: HTMLElement }): void {
  layar.tempatObrolan?.append(obrolan.unsur);
  lapis.replaceChildren(layar.unsur, tirai, layarAdegan.unsur, pengaturan.unsur, kredit.unsur, pemberitahuan, panelFps.unsur);
}

/** Halaman permainan di servernya sendiri, atau null kalau sudah dibuka dari sana. */
const tautanTab = (): string | null => (ALAMAT_TAB ? `${ALAMAT_TAB}#${sesi?.kode ?? ''}` : null);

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

/** Mencatat tim ini di halaman awal, dengan ringkasan markasnya kalau sudah terbuka. */
function ingatTim(s: Sesi): void {
  const m = s.tim?.markas;
  setelan.tim = catatTim(setelan.tim, { kode: s.kode, nama: s.nama, main: Date.now(), ringkas: m ? ringkasTim(m, s.nama) : null });
  judul.aturTim(setelan.tim);
  simpanSetelan(setelan);
}

/** Nomor simpanan terakhir yang sudah terlihat di layar ini. */
let simpananKini = -1;
let simpananKapan: Date | null = null;
function perbaruiSimpanan(s: Sesi): void {
  const { tim } = s;
  if (!tim?.markas) return;
  if (tim.simpanKe !== simpananKini) {
    simpananKapan = simpananKini >= 0 ? new Date() : null;
    simpananKini = tim.simpanKe;
    ingatTim(s);
  }
  main.aturSimpanan(s.kode, simpananKini > 0, simpananKapan, !!tim.markas.lanjutan);
}

async function masuk(nama: string, kode: string | null): Promise<void> {
  konteksAudio();
  await fisikaSiap;
  if (kode === null) {
    const baru = await buatTim();
    setelan.kunci[(kode = baru.kode)] = baru.kunci;
  }
  const s = await Sesi.masuk(kode, nama, RUANGAN_UJI, voice);
  sesi = s;
  s.ruanganUji = uji === '' || uji === 'ruangan';
  terputus = false;
  simpananKini = -1;
  anggotaLama = new Map();
  setelan.nama = nama;
  ingatTim(s);
  obrolan.kosongkan();
  s.onAnggota = perbaruiAnggota;
  s.onChat = (pengirim, teks, dari) => {
    const tempat = s.anggota.find((a) => a.id === dari)?.tempat;
    obrolan.tambah(pengirim, teks, tempat === undefined ? '' : WARNA_PEMAIN[tempat]);
    if (dari !== s.id) adegan.ucapkan(dari, teks);
  };
  s.onKejadian = (k) => {
    tataSuara.terima(k);
    if (k.j === 'kabar') return main.beriKabar(k.teks);
    if (k.j === 'bungkam') return voice.bungkam(k.lama);
    adegan.terima(k, s.id);
    if (k.j === 'padam') main.peringatkan('diam', k.lama && k.ancang + k.lama);
    else if (k.j === 'runtuh') main.peringatkan('runtuh', k.lama);
    else if (k.j === 'salin') {
      if (k.lama && !k.ancang) main.potongPeringatan(k.lama);
      else main.peringatkan(s.anggota.length > 1 ? 'salin' : 'salinSendiri', k.lama && k.ancang + k.lama);
    } else if (k.j === 'kembar') main.tumbangkan(k.m, k.lama);
    if (k.j === 'isyarat' && k.id === s.id) main.beriKabar(`Isyarat: ${TEKS_ISYARAT[k.jenis]}`);
    if (k.j === 'luka' && k.id === s.id && k.hasil === 'kena') {
      adegan.terpukul();
      main.terpukul(k.arah);
    } else if (k.j === 'kena' && k.oleh === s.id) {
      main.mengenai(k.keras);
      terakhirKena = k.m;
    } else if (k.j === 'mati' && k.m === terakhirKena) main.membunuh();
    else if (k.j === 'jatuh' && k.id === s.id) main.gugurkan(k.sebab);
    else if ((k.j === 'jatuh' || k.j === 'bangkit') && k.id !== s.id && s.tim?.ekspedisi) main.beriKabar(`${s.tim.pemain[k.id]?.nama ?? 'Temanmu'} ${k.j === 'jatuh' ? `gugur${k.sebab ? ` ${k.sebab}` : ''}` : 'hidup kembali'}.`);
    else if (k.j === 'armorHancur') main.beriKabar(k.id === s.id ? 'Armormu hancur.' : `Armor ${s.anggota.find((a) => a.id === k.id)?.nama ?? 'temanmu'} hancur.`);
  };
  s.onAksi = (a) => adegan.aksi(a);
  s.onTempat = () => pindahTempat();
  s.onBangunan = (p) => {
    if (tempatKini === s.ruangan) adegan.markas?.atur(p);
  };
  s.onTim = () => {
    if (!s.tim || !s.prediksi) return;
    if (tempatKini === s.ruangan) adegan.aturTim(s.tim, s.id);
    layarAdegan.atur(s.tim, s.id, s.anggota);
    perbaruiSimpanan(s);
    tataSuara.aturTim(s.tim, s.id, s.ruangan);
    main.aturTim(s.tim, s.id, s.tim.ekspedisi && masihBersiap(s.tim, s.ruangan) ? s.tim.ekspedisi.lempar : 0);
    const sifat = sifatPemain(s.tim, s.id);
    faktorVoice = sifat.voice * sifat.suara;
    const memilih = memakaiKursor();
    markas.atur(s.tim);
    layarMarkas.atur(s.tim.markas && { tim: s.tim, markas: s.tim.markas, id: s.id, host: s.sayaHost, anggota: s.anggota, lakukan: (a) => s.lakukan(a) });
    ekspedisi.atur(s.tim, s.id, s.anggota, s.sayaHost, masihBersiap(s.tim, s.ruangan));
    if (memilih !== memakaiKursor()) void aturKursor();
    const milik = s.tim.pemain[s.id]?.senjata;
    kendali.pakaiIrama = !!milik && dataSenjata(milik.id).jenis === 'lonceng';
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
  lobi.siapkan(s.kode, setelan.mode, mik, !!setelan.kalibrasi, !!setelan.kunci[s.kode]);
  perbaruiAnggota();
  tampilkan(lobi);
}

/** Memasuki dunia. Tanpa klik yang baru, kursor tidak bisa dikunci, jadi pemain diajak mengeklik dulu. */
async function turun(): Promise<void> {
  sesi?.turun();
  tampilkan(main);
  pindahTempat();
  sesi?.onTim();
  main.aturTombol(kendali.tombol);
  main.aturMode(setelan.mode);
  main.aturMenu(false);
  await aturKursor();
}

const memakaiKursor = (): boolean => ekspedisi.terbuka || layarMarkas.terbuka;

/** Kursor bebas saat memilih kartu, cabang, atau memakai bangunan, dan terkunci selama bergerak. */
async function aturKursor(): Promise<void> {
  if (memakaiKursor()) document.exitPointerLock();
  else if (!kendali.aktif && !(await kendali.kunci()) && !kendali.aktif) main.ajak(sudahBangun ? 'Klik untuk melanjutkan' : 'Permainan dimulai. Klik untuk bangun.');
  sudahBangun = true;
}

/** Membangun tempat baru di balik layar gelap, lalu membukanya. */
function pindahTempat(): void {
  const s = sesi;
  if (!s?.prediksi) return;
  const menunggu = (s.tim?.tempat.jenis ?? 'uji') === 'uji' && !s.ruanganUji;
  if (!menunggu && (tempatTujuan ?? tempatKini) === s.ruangan) return;
  const simpul = s.tim && simpulKini(s.tim);
  tirai.firstElementChild!.textContent = simpul ? LOKASI[simpul.jenis].nama : s.tim?.tempat.jenis === 'markas' ? 'Markas' : '';
  tirai.hidden = false;
  tirai.classList.remove('terbuka');
  adegan.tutup();
  tempatTujuan = menunggu ? null : s.ruangan;
  if (menunggu) return;
  const tempat = s.ruangan;
  // Satu bingkai dulu supaya layar gelapnya sempat tampil sebelum bangunan dihitung.
  requestAnimationFrame(() => setTimeout(async () => {
    if (sesi !== s || tempatTujuan !== tempat) return;
    ringankan();
    if (!(await adegan.bangun(tempat))) return;
    tempatKini = tempat;
    tempatTujuan = null;
    if (s.bangunan) adegan.markas?.atur({ semua: [...s.bangunan.semua.values()] });
    kendali.putar = s.ruangan.arahMuncul;
    kendali.angguk = 0;
    s.onTim();
    void Promise.all([adegan.siapkan(), tunggu(PERSIAPAN.gelapMin)]).then(() => {
      if (sesi !== s || tempatKini !== tempat || tempatTujuan) return;
      tirai.classList.add('terbuka');
      setTimeout(() => (tirai.hidden = tirai.classList.contains('terbuka')), 900);
    });
  }, 30));
}

function keluar(): void {
  sesi?.keluar();
  sesi = null;
  terputus = false;
  sudahBangun = false;
  markas.atur(null);
  layarAdegan.atur(null, 0, []);
  layarMarkas.tutup(false);
  tirai.hidden = true;
  main.bunyi.kosongkan();
  main.asalLuka.kosongkan();
  tempatTujuan = null;
  if (tempatKini !== RUANGAN_UJI || adegan.tertutup) adegan.pasang((tempatKini = RUANGAN_UJI));
  adegan.aturLilin(1);
  document.exitPointerLock();
  tampilkan(judul);
}

function aturMode(mode: ModeBicara): void {
  setelan.mode = mode;
  simpanSetelan(setelan);
  if (mik) mik.mode = mode;
}

/** Memasang pilihan kenyamanan ke semua bagian yang memakainya. */
function terapkanPengaturan(): void {
  const p = setelan.pengaturan;
  document.documentElement.style.fontSize = `${p.teks * 100}%`;
  adegan.terapkan(p);
  layarAdegan.rinci = p.grafik.efekLayar;
  kendali.tombol = p.tombol;
  voice.kuat = p.voice;
  tataSuara.aturan = p;
  panelFps.tampilkan(p.panelFps);
  main.aturTombol(p.tombol);
}
/** Memilih mutu dari kecepatan kartu grafis menggambar latar judul. */
function pilihMutu(): void {
  const mutu = adegan.tebakMutu(adegan.ukurBeban());
  Object.assign(setelan.pengaturan, { mutu, grafik: { ...GRAFIK[mutu] }, mutuOtomatis: true });
  setelan.grafikDiukur = true;
  terapkanPengaturan();
  simpanSetelan(setelan);
}

/** Mutu pilihan permainan yang ternyata terlalu berat diturunkan di balik layar gelap. */
function ringankan(): void {
  const { pengaturan: p } = setelan;
  const ke = MUTU.findIndex((m) => m === p.mutu);
  if (!p.mutuOtomatis || ke <= 0 || !adegan.ketajaman.kewalahan) return;
  const mutu = MUTU[ke - 1]!;
  Object.assign(p, { mutu, grafik: { ...GRAFIK[mutu] } });
  terapkanPengaturan();
  simpanSetelan(setelan);
  main.beriKabar(`Grafik diturunkan ke ${NAMA_MUTU[mutu]} supaya lancar.`);
}

const irama = new IramaBingkai();
pengaturan.kurangMulus = (k) => irama.kurangMulus(k);
pengaturan.onOtomatis = pilihMutu;
pengaturan.onUbah = () => {
  terapkanPengaturan();
  simpanSetelan(setelan);
};
petunjukBaru.onSelesai = (id) => {
  setelan.petunjuk.push(id);
  simpanSetelan(setelan);
};
judul.onPengaturan = main.onPengaturan = () => pengaturan.buka();
judul.onKredit = () => kredit.buka();
judul.onMasuk = masuk;
judul.onLupakan = (kode) => {
  setelan.tim = lupakanTim(setelan.tim, kode);
  judul.aturTim(setelan.tim);
  simpanSetelan(setelan);
};
lobi.tautanTab = tautanTab;
lobi.tombolBicara = () => kendali.tombol.bicara;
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
lobi.onGanti = async () => {
  const s = sesi;
  const kunci = s && setelan.kunci[s.kode];
  if (!kunci) return;
  const { onBerakhir } = s;
  s.onBerakhir = () => {};
  const baru = await gantiKode({ kode: s.kode, kunci }).catch((e: unknown) => {
    s.onBerakhir = onBerakhir;
    throw e;
  });
  delete setelan.kunci[s.kode];
  setelan.kunci[baru.kode] = baru.kunci;
  setelan.tim = setelan.tim.map((t) => (t.kode === s.kode ? { ...t, kode: baru.kode } : t));
  judul.aturTim(setelan.tim);
  simpanSetelan(setelan);
  s.keluar();
  await masuk(s.nama, baru.kode).catch((e: unknown) => {
    keluar();
    judul.tampilkanSalah(e instanceof Error ? e.message : String(e));
  });
};
lobi.onSiap = (siap) => sesi?.aturSiap(siap);
lobi.onTurun = () => {
  if (sesi?.bermain) void turun();
  else sesi?.mulaiPermainan();
};
main.onMode = aturMode;
main.onKeluar = keluar;
main.onLanjut = async () => {
  const tautan = tautanTab();
  if (tautan && gagalKunci >= GAGAL_KUNCI_MAKS) {
    gagalKunci = 0;
    return void open(tautan, '_blank', 'noopener');
  }
  gagalKunci = (await kendali.kunci()) ? 0 : gagalKunci + 1;
  if (tautan && gagalKunci >= GAGAL_KUNCI_MAKS) main.ajak('Kursor tidak bisa dikunci di sini. Klik untuk membuka permainan di tab baru.');
};
main.onBisukan = (id) => {
  voice.bisukan(id, !voice.apakahBisu(id));
  perbaruiAnggota();
};
obrolan.onKirim = (teks) => sesi?.kirimChat(teks);
obrolan.onSelesai = () => kanvas.focus();
kendali.onChat = () => obrolan.buka();
kendali.onInteraksi = () => {
  if (tawaran) sesi?.lakukan({ a: 'ambil', n: tawaran.n });
  else if (dilihat?.jenis === 'pedagang') {
    const { x, z, putar } = dilihat;
    const di = ([a, y, b]: readonly [number, number, number]) => ({ x: x + a * Math.cos(putar) + b * Math.sin(putar), y, z: z - a * Math.sin(putar) + b * Math.cos(putar) });
    layarMarkas.buka('pedagang', markas.onDekati({ mata: di(KAMERA_LAPAK.mata), lihat: di(KAMERA_LAPAK.lihat), redup: KAMERA_LAPAK.redup }));
  }
  else if (dilihat) sesi?.lakukan({ a: 'pakai', id: dilihat.id });
  else markas.interaksi();
};
kendali.onTim = (ditahan) => ekspedisi.tampilkanPanel(ditahan);
kendali.onPeta = () => ekspedisi.tukarPeta();
kendali.tangkap = (kode) => {
  if (markas.tekan(kode)) return true;
  if (kode !== kendali.tombol.putar) return false;
  if (tawaran && sesi?.tim?.ekspedisi?.lempar) sesi.lakukan({ a: 'lemparUlang' });
  return true;
};
kendali.onGulir = (arah) => markas.bangun.terbuka && markas.bangun.geser(arah);
kendali.onIsyarat = (jenis) => sesi?.lakukan({ a: 'isyarat', jenis });
layarAdegan.onLewati = () => sesi?.lakukan({ a: 'lewati' });
kendali.onPalsu = () => sesi?.lakukan({ a: 'palsu' });
kendali.onAngka = (n) => {
  if (ekspedisi.pilihDiPanel(n)) return;
  const bekal = sesi?.tim?.pemain[sesi.id]?.bekal[n];
  const saya = sesi?.dunia()?.pemain.find((p) => p.id === sesi!.id);
  if (!bekal || !saya) return;
  const alasan = tolakBekal(sesi!.tim!, sesi!.id, bekal, {
    ...saya, stamina: sesi!.prediksi!.kini.stamina, staminaMaks: sesi!.prediksi!.sifat.staminaMaks, debuff: DEBUFF.filter((_, i) => saya.debuff & (1 << i)),
  });
  if (alasan) {
    main.beriKabar(alasan);
    tataSuara.antarmuka('besi');
  }
  else sesi!.lakukan({ a: 'bekal', slot: n });
};
markas.onAksi = layarMarkas.onAksi = (a) => sesi?.lakukan(a);
layarMarkas.onChat = () => obrolan.buka();
layarMarkas.onTukar = () => {
  if (!layarMarkas.terbuka) adegan.dekatiBangunan(null, kurangiGerak());
  void aturKursor();
};
layarMarkas.olah = (k) => adegan.olah(k);
layarMarkas.onLangsung = () => adegan.lompatkanKamera();
layarMarkas.potret = (tujuan, apa, sudut) => adegan.potret(tujuan, apa, sudut);
markas.onDekati = (p) => {
  const seketika = kurangiGerak();
  adegan.dekatiBangunan(p, seketika);
  return seketika ? 0 : MENDEKAT.lama;
};
ekspedisi.onAksi = (a) => sesi?.lakukan(a);
ekspedisi.onLanjutan = (terus) => sesi?.lakukan({ a: 'lanjutan', terus });
ekspedisi.onUlang = () => sesi?.kembaliKeMarkas();
ekspedisi.onKeluar = keluar;
ekspedisi.onChat = () => obrolan.buka();
kendali.onBicara = (ditahan) => {
  if (mik) mik.ditekan = ditahan;
};
kendali.onKunci = (terkunci) => {
  if (!terkunci) obrolan.tutup();
  if (sesi?.prediksi) main.aturMenu(!terkunci && !memakaiKursor());
};
addEventListener('pagehide', () => sesi?.keluar());

mulaiDetak((kini) => {
  // Selama layar digambar, langkahnya mengikuti bingkai layar. Pewaktu ini hanya menggantikannya di tab yang tidak terlihat.
  if (kini - layarLalu > JEDA_LAYAR) sesi?.detak(kini);
  tataSuara.detak();
});

// Browser hanya mengizinkan suara setelah pemain mengeklik atau menekan tombol.
for (const jenis of ['pointerdown', 'keydown'] as const) addEventListener(jenis, () => tataSuara.mulai(), { once: true, capture: true });
lapis.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) tataSuara.antarmuka(b.closest('.bengkel .kartu-resep') ? 'besi' : b.closest('.lempeng') ? 'lilin' : b.matches('.kartu, .cabang, .tab, .wilayah, .entri, .pita') ? 'kertas' : b.id === 'siap' ? 'lilin' : 'kayu');
});
tataSuara.onTerdengar = (t) => main.bunyi.tambah(t, setelan.pengaturan);

/** Barang di meja yang paling dekat dengan titik bidik. */
function cariTawaran(p: { x: number; y: number; z: number }): Barang | null {
  const o = tempatKini.objek.find((b) => b.jenis === 'meja');
  const isi = sesi?.tim?.meja ?? [];
  if (!o || Math.hypot(o.x - p.x, o.z - p.z) > 8) return null;
  let pilih: Barang | null = null;
  let terkecil = SUDUT_LIHAT;
  const mata = p.y + tinggiMata(sesi!.prediksi!.kini.jongkok);
  const c = Math.cos(kendali.angguk);
  isi.forEach((s, i) => {
    const l = letakMeja(o, i, isi.length);
    const [dx, dy, dz] = [l.x - p.x, l.y - mata, l.z - p.z];
    const d = Math.hypot(dx, dy, dz);
    if (d > JARAK_LIHAT) return;
    const sudut = Math.acos(Math.min(1, (dx * -Math.sin(kendali.putar) * c + dy * Math.sin(kendali.angguk) + dz * -Math.cos(kendali.putar) * c) / d));
    if (sudut < terkecil) {
      terkecil = sudut;
      pilih = s;
    }
  });
  return pilih;
}

/** Benda terdekat yang berada di depan pemain. */
function cariBenda(p: { x: number; z: number }): Objek | null {
  let pilih: Objek | null = null;
  let terdekat = JARAK_LIHAT;
  for (const o of tempatKini.objek) {
    const [dx, dz] = [o.x - p.x, o.z - p.z];
    const d = Math.hypot(dx, dz);
    if (o.jenis === 'meja' || d >= terdekat) continue;
    const sudut = Math.acos(Math.min(1, (dx * -Math.sin(kendali.putar) + dz * -Math.cos(kendali.putar)) / Math.max(0.01, d)));
    if (sudut > SUDUT_BENDA && d > 0.8) continue;
    terdekat = d;
    pilih = o;
  }
  return pilih;
}

/** Bos yang sudah bangun, untuk bilah nyawanya. */
function bosAktif(dunia: Potret | null): BosHud | null {
  const semua = dunia?.monster.filter((n) => adalahBos(n.jenis) && !(n.efek & EFEK.tidur)) ?? [];
  const [m] = semua;
  if (!m || !adalahBos(m.jenis)) return null;
  // Bilah kembaran selalu berada di urutan yang sama.
  const nyawa = dataBos(m.jenis).kembar ? [0, 1].map((i) => semua.find((n) => n.id % 2 === i)?.nyawa ?? 0) : [m.nyawa];
  return { jenis: m.jenis, nyawa, nyawaMaks: m.nyawaMaks, lapis: m.lapis };
}

/** Algojo mengunci satu pemain. Yang diburu perlu tahu bahwa ia yang harus menghindar. */
function teksBuruan(dunia: Potret | null, id: number): string {
  const m = dunia?.monster.find((n) => dataMonster(n.jenis).buru && n.terkait === id && !(n.efek & EFEK.tidur));
  return m ? `${dataMonster(m.jenis).nama} memburumu. Menjauhlah darinya.` : '';
}

function bunyikan(dt: number, telinga: Pendengar | null, dunia: Potret | null): void {
  const kini = sesi?.prediksi?.kini;
  tataSuara.gerak({
    dt, telinga, dunia, tim: sesi?.tim ?? null, api: adegan.markas?.letakApi ?? null, idSaya: sesi?.id ?? 0, laju,
    menapak: kini?.menapak ?? false, jongkok: kini?.jongkok ?? false, stamina: kini?.stamina ?? 1, staminaMaks: sesi?.prediksi?.sifat.staminaMaks ?? 1,
    bicara: telinga ? (mik?.volume() ?? 0) : 0,
  });
}

/** Dunia sedang tertutup menu atau hanya menjadi latar. */
const hemat = (): boolean => !sesi?.prediksi || pengaturan.terbuka || memakaiKursor() || (!kendali.aktif && !sesi.tim?.adegan);

let bingkaiLalu = performance.now();
let bingkaiJudul = 0;
function gambar(kini: number): void {
  requestAnimationFrame(gambar);
  layarLalu = performance.now();
  sesi?.detak(kini);
  const kunci = setelan.pengaturan.kunciFps;
  // Kamera yang sedang bergerak ke bangunan tetap digambar secepat biasanya.
  const berhemat = hemat() && !adegan.mendekat;
  if (!irama.boleh(kini, berhemat ? Math.min(kunci || Infinity, IRAMA_BINGKAI.hemat) : kunci)) return;
  if (uji === null && !setelan.grafikDiukur && ++bingkaiJudul === BINGKAI_SEBELUM_UKUR) pilihMutu();
  const dt = Math.min(0.1, Math.max(0, (kini - bingkaiLalu) / 1000));
  const lama = Math.max(0, (kini - bingkaiLalu) / 1000);
  if (uji === null && !berhemat) adegan.catatBingkai(lama);
  panelFps.gerak(lama, () => adegan.keadaanGambar());
  bingkaiLalu = kini;
  const teks = sesi ? teksStatus(terputus, sesi.statusHost()) : '';
  if (pemberitahuan.textContent !== teks) pemberitahuan.textContent = teks;
  pemberitahuan.hidden = !teks;

  if (!sesi?.prediksi) {
    if (sesi) lobi.gerak(dt);
    adegan.gambarLatar(dt, sesi?.anggota ?? [], sesi ? 0 : 0.2);
    bunyikan(dt, null, null);
    return;
  }
  const { prediksi, id } = sesi;
  const p = prediksi.posisi(sesi.alfaLangkah(kini), dt);
  if (dt > 0) laju += (Math.min(8, Math.hypot(p.x - posisiLama.x, p.z - posisiLama.z) / dt) - laju) * Math.min(1, dt * 12);
  posisiLama = p;
  const dunia = sesi.dunia(kini);
  const { jongkok, dikursi, arahX, arahZ, menapak, tarik, menahan, sisaTangkis, sisaAncang, stamina, jedaJurus } = prediksi.kini;
  const busur = prediksi.sifat.jenis === 'busur';
  const membidik = busur && kendali.membidik;
  kendali.kepekaan = setelan.pengaturan.kepekaan * (membidik ? 0.6 : 1);
  const cutscene = sesi.tim?.adegan;
  if (cutscene) layarAdegan.gerak(dunia?.waktu ?? 0);
  if (adegan.tertutup || (cutscene && layarAdegan.menutupi)) {
    // Layar gelap atau cerita di perkamen menutupi dunia, jadi dunia tidak digambar.
  } else if (cutscene && cutscene.jenis !== 'kalah' && tempatKini === sesi.ruangan) adegan.gambarAdegan(dt, cutscene, sesi.tim!, dunia, sesi.anggota);
  else {
    adegan.dilihat = tawaran?.n ?? null;
    layarMarkas.gerak(dt);
    markas.bangun.gerak(layarMarkas.potret);
    adegan.bacaBuku(markas.bangun.terbuka);
    adegan.gambarMain(
      dt,
      { ...p, putar: kendali.putar, angguk: kendali.angguk, jongkok, dikursi, arahX, arahZ, menapak, laju, tarik, menahan, sisaTangkis, sisaAncang, membidik, jatuh: prediksi.jatuh, hantu: prediksi.hantu },
      id, dunia, sesi.anggota,
    );
  }

  const c = Math.cos(kendali.putar);
  const s = Math.sin(kendali.putar);
  for (const t of dunia?.pemain ?? []) {
    const dx = t.x - p.x;
    const dz = t.z - p.z;
    if (t.id === id) continue;
    voice.aturArah(t.id, { x: dx * c - dz * s, y: t.y - p.y, z: dx * s + dz * c });
    voice.aturHantu(t.id, t.hantu);
  }
  const telinga = { x: p.x, y: p.y + tinggiMata(jongkok), z: p.z, putar: kendali.putar };
  bunyikan(dt, telinga, dunia);
  main.bunyi.gerak(dt, telinga);
  const saya = dunia?.pemain.find((t) => t.id === id);
  const tumbang = !!saya && (saya.jatuh || saya.hantu);
  const senyap = saya && saya.ramuan & (1 << RAMUAN.indexOf('potionSenyap')) ? 1 + ANGKA_BEKAL.potionSenyap.suara : 1;
  const jarakVoice = mik?.terbuka && !saya?.hantu ? jarakDariVolume(mik.volumeMentah()) * faktorVoice * senyap : 0;
  // Benda di tempat lama tidak boleh dipakai saat tempat baru sedang dibangun.
  tawaran = tumbang || adegan.tertutup ? null : cariTawaran(p);
  dilihat = tumbang || adegan.tertutup || tawaran || !sesi.tim?.ekspedisi ? null : cariBenda(p);
  const diMarkas = sesi.bangunan && sesi.tim?.tempat.jenis === 'markas' && !tawaran && !tumbang;
  const petunjuk = diMarkas
    ? markas.gerak({ tim: sesi.tim!, id, bangunan: sesi.bangunan!, rupa: adegan.markas, mata: { x: p.x, y: p.y + tinggiMata(jongkok), z: p.z }, kerja: saya?.kerja ?? 0, dikursi })
    : dilihat && buatPetunjuk(dilihat, sesi.tim!, tempatKini, dunia, id, (i) => sesi!.anggota.find((a) => a.id === i)?.nama ?? '');
  ekspedisi.gerak(dunia?.waktu ?? 0);
  petunjukBaru.gerak(dt, sesi.tim!, id, sesi.ruangan, dunia, kendali.tombol, setelan.pengaturan.petunjuk && kendali.aktif && !memakaiKursor());
  const goyang = markas.goyang(dunia?.waktu ?? 0);
  const fokus = innerHeight / 2 / Math.tan((adegan.kamera.fov * Math.PI) / 360);
  main.gerak({
    dt, jarakSuara: Math.max(jarakVoice, saya?.jarakSuara ?? 0), pemain: dunia?.pemain ?? [], saya, stamina, staminaMaks: prediksi.sifat.staminaMaks, jedaJurus, tawaran, petunjuk,
    roda: { terbuka: kendali.memilih, irama: kendali.irama },
    isyarat: { terbuka: kendali.memberiIsyarat, pilih: kendali.isyarat },
    bos: bosAktif(dunia),
    bungkam: voice.terbungkam,
    permainan: diMarkas ? teksPermainan(sesi.tim!, id, dunia?.waktu ?? 0) : tumbang ? '' : teksBuruan(dunia, id),
    bidik: { x: -Math.tan(goyang.x) * fokus, y: -Math.tan(goyang.y) * fokus },
    putar: kendali.putar, denyut: kurangiGerak() ? 0 : setelan.pengaturan.kilatan,
  });
  main.aturMikrofon({ ada: !!mik, terbuka: mik?.terbuka ?? false, mode: setelan.mode });
}

terapkanPengaturan();
adegan.aturLilin(1);
tampilkan(judul);
requestAnimationFrame(gambar);

if (uji !== null) {
  // Pintu untuk uji browser di folder uji/. `?uji` tetap di ruangan uji, `?uji=ekspedisi` bermain seperti biasa.
  Object.assign(window, {
    uji: {
      get sesi() {
        return sesi;
      },
      kendali,
      adegan,
      voice,
      suara: tataSuara,
      panelFps,
      irama,
      pengaturan: setelan.pengaturan,
      terapkan: terapkanPengaturan,
      GRAFIK,
      peta: () => sesi?.tim && petaTim(sesi.tim),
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
