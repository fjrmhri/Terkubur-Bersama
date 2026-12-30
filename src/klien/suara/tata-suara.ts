import { durabilityMaks } from '../../bersama/armor';
import { adalahHantu, type KeadaanTim } from '../../bersama/perlengkapan';
import type { Ruangan } from '../../bersama/ruangan';
import type { Titik3 } from '../../bersama/suara';
import { adalahBos } from '../../data/bos';
import { adalahCerita, narasiAdegan } from '../../data/adegan';
import { ATURAN_BUNYI, BUNYI_MONSTER, dataBunyi, type IdBunyi } from '../../data/bunyi';
import { dataMonster, type IdMonster } from '../../data/monster';
import type { LapisMusik } from '../../data/musik/bentuk';
import type { IdLagu } from '../../data/musik';
import { PENGATURAN_AWAL, type Pengaturan } from '../../data/pengaturan';
import { JEDA_SESEKALI, RUANG_JUDUL, RUANG_MARKAS, RUANG_WILAYAH, type RuangSuara } from '../../data/ruang-suara';
import { dataSenjata } from '../../data/senjata';
import { VOLUME } from '../../data/suara';
import type { Tanda } from '../../data/tanda';
import { RUPA_TEROR } from '../../data/teror';
import type { JenisArea, JenisBahaya, JenisPeluru, Kejadian, TandaBos } from '../jaringan/kejadian';
import { EFEK, type Potret } from '../jaringan/simulasi';
import { Bengkel } from './bengkel';
import { konteksAudio } from './mikrofon';
import { Musik } from './musik';
import type { Voice } from './voice';

/** Letak pendengar di dunia. */
export interface Pendengar extends Titik3 {
  putar: number;
}

export interface Terdengar {
  id: IdBunyi;
  teks: string;
  /** Letak bunyi di dunia, atau null kalau berasal dari pemain sendiri. */
  di: Titik3 | null;
}

export interface KeadaanSuara {
  dt: number;
  tim: KeadaanTim | null;
  /** Letak api unggun markas. */
  api: { x: number; z: number } | null;
  dunia: Potret | null;
  idSaya: number;
  /** Kepala pemain sendiri. Tanpa ini hanya musik judul yang diputar. */
  telinga: Pendengar | null;
  laju: number;
  menapak: boolean;
  jongkok: boolean;
  stamina: number;
  staminaMaks: number;
  /** Volume voice sendiri. */
  bicara: number;
}

interface Opsi {
  di?: Titik3 | null;
  kuat?: number;
  laju?: number;
  tunda?: number;
  /** Tanpa subtitle, misalnya untuk bunyi milik sendiri. */
  senyapTeks?: boolean;
}

interface Aktif {
  di: Titik3 | null;
  arah: PannerNode | null;
  redam: BiquadFilterNode | null;
  penguat: GainNode;
  kuat: number;
  jauh: number;
}

interface JejakMonster {
  jenis: IdMonster;
  x: number;
  z: number;
  tempuh: number;
  khas: number;
  gerakan: number;
  waspada: boolean;
  jedaCuriga: number;
  memburu: boolean;
}

interface JejakPemain {
  x: number;
  z: number;
  tempuh: number;
  /** Sisa waktu sebelum napasnya terdengar lagi. */
  napas: number;
}

const BUNYI_TANDA: Record<Tanda, IdBunyi> = { api: 'tandaApi', es: 'tandaEs', darah: 'tandaDarah', cahaya: 'tandaCahaya', gema: 'tandaGema', bayangan: 'tandaBayangan' };
const BUNYI_AREA: Partial<Record<JenisArea, IdBunyi>> = {
  api: 'api', panah: 'busur', cahaya: 'cahaya', ledakan: 'ledakan', doa: 'sembuh', irama: 'lonceng', pancingan: 'jeritan', perisai: 'tahan', uap: 'uap', jeritan: 'jeritan', umpan: 'umpan', tunjuk: 'lilin', racun: 'ledakBasah', asap: 'asapPindah',
};
/** `tumbuh` mengikuti wilayahnya. */
const BUNYI_BAHAYA: Partial<Record<JenisBahaya, IdBunyi>> = { akar: 'akarNaik', air: 'airNaik', racun: 'perutBergolak', batu: 'lantaiRetak', getar: 'galiBawah', bara: 'baraMendesis' };
/** Bunyi saat bahaya meletus. */
const BUNYI_LETUS: Partial<Record<JenisBahaya, IdBunyi>> = { akar: 'letusTanah', sulur: 'letusTanah', tumbuh: 'letusTanah', air: 'letusAir', batu: 'letusTanah', getar: 'letusTanah', bara: 'letusBara' };
const BUNYI_PECAH: Record<Extract<Kejadian, { j: 'pecah' }>['jenis'], IdBunyi> = { lonceng: 'loncengPecah', es: 'esPecah' };
const BUNYI_TANDA_BOS: Record<TandaBos, IdBunyi> = { padam: 'loncengPadam', fase: 'raungBesar', ikat: 'derit', semburan: 'semburan', panggil: 'panggilan', teriak: 'teriakan', runtuh: 'atapRetak', salin: 'larutAbu' };
const BUNYI_BENDA: Record<string, IdBunyi> = { pintu: 'pintu', peti: 'peti', sumber: 'panen', altar: 'altar' };
/** Jejak langkah yang menyamar disimpan terpisah dari jejak pemain. */
const NOMOR_TIRUAN = 1_000_000;
const LAPIS_DIAM: Record<LapisMusik, number> = { tenang: 1, waspada: 0, bertarung: 0, bos: 0 };

const acak = (min: number, maks: number) => min + Math.random() * (maks - min);
const jarak = (a: Titik3, b: Titik3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Semua bunyi permainan: musik, latar, monster, tubuh sendiri, dan antarmuka. */
export class TataSuara {
  aturan: Pengaturan = PENGATURAN_AWAL;
  /** Bunyi penting, untuk subtitle dan penunjuk arah. */
  onTerdengar: (t: Terdengar) => void = () => {};
  /** Musik berhenti di momen yang harus hening. */
  hening = false;
  private readonly bengkel = new Bengkel();
  private jalur: { efek: GainNode; gema: GainNode; konvolver: ConvolverNode; musik: GainNode; pemusik: Musik } | null = null;
  private readonly aktif = new Set<Aktif>();
  private telinga: Pendengar | null = null;
  private ruang: RuangSuara | null = null;
  private latar: { sumber: AudioBufferSourceNode; penguat: GainNode; jenis: string } | null = null;
  private readonly monster = new Map<number, JejakMonster>();
  private readonly pemain = new Map<number, JejakPemain>();
  private readonly terakhirTeks = new Map<IdBunyi, number>();
  private waktu = 0;
  /** Musik berhenti selama semua lilin padam. */
  private sisaPadam = 0;
  private sesekali = 12;
  private jedaSergap = 0;
  /** Sisa waktu semua bunyi latar dan musik hilang. */
  private sisaSunyi = 0;
  /** Langkah yang mengikuti dari belakang, sampai pemainnya menoleh. */
  private pengikut: { sisa: number; jeda: number; putar: number } | null = null;
  private sisaTarung = 0;
  private sisaWaspada = 0;
  private jedaJantung = 0;
  private adeganLalu = 0;
  private jedaNapas = 0;
  private melayang = false;
  private armorLalu = 1;
  private timLalu: KeadaanTim | null = null;
  private tim: KeadaanTim | null = null;
  private idSaya = 0;
  /** Banyaknya bunyi yang diminta per jenis, untuk uji browser. */
  readonly hitungan: Partial<Record<IdBunyi, number>> = {};

  constructor(private readonly voice: Voice) {}

  /** Browser baru mengizinkan suara setelah klik pertama pemain. */
  mulai(): void {
    if (this.jalur) return;
    const k = konteksAudio();
    // Pembatas menjaga supaya banyak bunyi sekaligus tidak pecah.
    const pembatas = new DynamicsCompressorNode(k, { threshold: -8, knee: 6, ratio: 12, attack: 0.003, release: 0.2 });
    pembatas.connect(k.destination);
    const [efek, gema, musik] = [k.createGain(), k.createGain(), k.createGain()];
    const konvolver = k.createConvolver();
    efek.connect(pembatas);
    gema.connect(konvolver).connect(pembatas);
    musik.connect(pembatas);
    musik.gain.value = 0;
    this.voice.sambungGema(konvolver);
    this.jalur = { efek, gema, konvolver, musik, pemusik: new Musik(k, musik, this.bengkel) };
  }

  get siap(): boolean {
    return !!this.jalur && this.bengkel.sisa === 0;
  }

  get lagu(): IdLagu | null {
    return this.jalur?.pemusik.lagu ?? null;
  }

  /** Dipanggil dari detak, supaya musik tidak putus saat tab tidak terlihat. */
  detak(): void {
    this.jalur?.pemusik.jadwalkan();
  }

  bunyikan(id: IdBunyi, o: Opsi = {}): void {
    const data = dataBunyi(id);
    const di = o.di ?? null;
    const jauh = data.jauh ?? 0;
    if (di && (!this.telinga || (jauh && jarak(di, this.telinga) > jauh))) return;
    this.hitungan[id] = (this.hitungan[id] ?? 0) + 1;
    if (data.teks && !o.senyapTeks && this.waktu - (this.terakhirTeks.get(id) ?? -99) > ATURAN_BUNYI.jedaTeks) {
      this.terakhirTeks.set(id, this.waktu);
      this.onTerdengar({ id, teks: data.teks, di });
    }
    const j = this.jalur;
    if (!j || this.aturan.efek <= 0) return;
    const pesan = { jenis: 'bunyi', id } as const;
    const buffer = this.bengkel.ambil(pesan, (b) => this.putar(b, id, o, di, jauh));
    if (buffer) this.putar(buffer, id, o, di, jauh);
  }

  private putar(buffer: AudioBuffer, id: IdBunyi, o: Opsi, di: Titik3 | null, jauh: number): void {
    const j = this.jalur!;
    if (this.aktif.size >= ATURAN_BUNYI.serentak) return;
    const k = konteksAudio();
    const data = dataBunyi(id);
    const s = k.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = (o.laju ?? 1) * acak(0.94, 1.06);
    const penguat = k.createGain();
    const kuat = data.kuat * (o.kuat ?? 1) * (data.kejut && !this.aturan.kejutan ? ATURAN_BUNYI.kejutLembut : 1);
    const a: Aktif = { di, arah: null, redam: null, penguat, kuat, jauh };
    s.connect(penguat);
    if (di) {
      a.redam = new BiquadFilterNode(k, { type: 'lowpass', frequency: 14_000 });
      a.arah = new PannerNode(k, { panningModel: 'HRTF', rolloffFactor: 0 });
      penguat.connect(a.redam).connect(a.arah).connect(j.efek);
      penguat.connect(j.gema);
    } else {
      penguat.connect(j.efek);
    }
    this.letakkan(a, true);
    this.aktif.add(a);
    s.onended = () => {
      this.aktif.delete(a);
      penguat.disconnect();
      a.redam?.disconnect();
      a.arah?.disconnect();
    };
    s.start(k.currentTime + (o.tunda ?? 0));
  }

  /** Arah, jarak, dan redaman dihitung terhadap kepala pemain, sama seperti voice. */
  private letakkan(a: Aktif, langsung: boolean): void {
    const k = konteksAudio();
    let kuat = a.kuat;
    const t = this.telinga;
    if (a.di && a.arah && t) {
      const [dx, dy, dz] = [a.di.x - t.x, a.di.y - t.y, a.di.z - t.z];
      const [c, s] = [Math.cos(t.putar), Math.sin(t.putar)];
      const d = Math.hypot(dx, dy, dz);
      a.arah.positionX.value = d < 0.2 ? 0 : dx * c - dz * s;
      a.arah.positionY.value = dy;
      a.arah.positionZ.value = d < 0.2 ? -0.5 : dx * s + dz * c;
      const sisa = a.jauh ? Math.max(0, 1 - Math.max(0, d - 1) / a.jauh) : 1;
      kuat *= sisa * sisa;
      a.redam!.frequency.value = 900 + 13_000 * sisa * sisa;
    }
    if (langsung) a.penguat.gain.value = kuat;
    else a.penguat.gain.setTargetAtTime(kuat, k.currentTime, 0.04);
  }

  /** Bunyi antarmuka: kayu untuk tombol, kertas untuk halaman, besi untuk penolakan. */
  antarmuka(id: 'kertas' | 'kayu' | 'lilin' | 'besi'): void {
    this.bunyikan(id);
  }

  terima(k: Kejadian): void {
    const p = 'id' in k ? this.letakPemain(k.id ?? 0) : null;
    const saya = 'id' in k && k.id === this.idSaya;
    switch (k.j) {
      case 'luka': return this.bunyikan(k.hasil === 'kena' ? 'luka' : k.hasil, { di: p, kuat: k.berat ? 1.2 : 1 });
      case 'jatuh': return this.bunyikan('gugur', { di: p, senyapTeks: saya });
      case 'bangkit': return this.bunyikan('bangkit', { di: p });
      case 'sembuh': return this.bunyikan('sembuh', { di: p, kuat: saya ? 1 : 0.6 });
      case 'serang': return this.ayunan(k.id, 1 + k.kombo * 0.05, 1);
      case 'jurus':
        this.bunyikan('jurus', { di: p });
        return this.ayunan(k.id, 0.82, 1.2);
      case 'kena': return this.bunyikan(k.keras ? 'kenaKeras' : 'kena', { di: k, kuat: k.oleh === this.idSaya ? 1 : 0.6 });
      case 'mati': {
        const jenis = this.monster.get(k.m)?.jenis;
        const b = jenis && BUNYI_MONSTER[jenis];
        return this.bunyikan(b?.mati ?? 'matiKecil', { di: { x: k.x, y: 0.6, z: k.z }, laju: b?.laju });
      }
      case 'peluru': return this.lepasan(k.jenis, k);
      case 'habis': return this.bunyikan('benturan', { di: k, kuat: 0.5 });
      case 'area': {
        const id = BUNYI_AREA[k.jenis];
        return id && this.bunyikan(id, { di: { x: k.x, y: k.y + 0.4, z: k.z }, kuat: k.jenis === 'tunjuk' ? 0.6 : 1 });
      }
      case 'bola': return this.bunyikan('bola', { di: { x: k.x, y: 0.8, z: k.z } });
      case 'debuff': return saya ? this.bunyikan('debuff') : undefined;
      case 'armorHancur': return this.bunyikan('armorHancur', { di: p });
      case 'petir': return this.bunyikan('petir', { di: { x: k.ke[0], y: k.ke[1], z: k.ke[2] } });
      case 'bahaya': {
        const id = k.jenis === 'tumbuh' ? this.ruang?.tumbuh : BUNYI_BAHAYA[k.jenis];
        const letus = BUNYI_LETUS[k.jenis];
        const di = { x: k.x, y: 0.2, z: k.z };
        if (id) this.bunyikan(id, { di, laju: Math.min(1.5, 1.25 / Math.max(0.5, k.lama)) });
        if (letus) this.bunyikan(letus, { di, tunda: k.lama, senyapTeks: true });
        return;
      }
      case 'bos': {
        const m = this.monster.get(k.m);
        const milik: Partial<Record<TandaBos, IdBunyi>> | undefined = m && BUNYI_MONSTER[m.jenis]?.tanda;
        return this.bunyikan(milik?.[k.tanda] ?? BUNYI_TANDA_BOS[k.tanda], { di: m && { x: m.x, y: dataMonster(m.jenis).tinggi * 0.7, z: m.z }, laju: m && BUNYI_MONSTER[m.jenis]?.laju });
      }
      case 'anomali': return this.bunyikan('dindingGeser');
      case 'padam':
        this.sisaPadam = k.lama && k.ancang + k.lama;
        return k.lama ? undefined : this.bunyikan('lilin');
      case 'terbongkar': return this.bunyikan('wajahLepas', { di: { x: k.x, y: 1.5, z: k.z } });
      case 'pecah': return this.bunyikan(BUNYI_PECAH[k.jenis], { di: { x: k.x, y: 2, z: k.z } });
      case 'runtuh': return k.lama ? this.bunyikan('atapRuntuh', { tunda: k.lama }) : undefined;
      case 'kembar': return this.bunyikan('peluit', { laju: k.lama ? 0.7 : 1.15 });
      case 'teror': return this.teror(k, saya);
      case 'kabar': return k.bunyi && this.bunyikan(k.bunyi);
      default: return;
    }
  }

  /** Langkah dan bisikan hanya terdengar oleh korbannya, jadi temannya bisa tidak percaya. */
  private teror(k: Extract<Kejadian, { j: 'teror' }>, saya: boolean): void {
    const t = this.telinga;
    if (!t) return;
    const di = { x: k.x, y: 1.4, z: k.z };
    switch (k.jenis) {
      case 'langkah':
        if (saya) this.pengikut = { sisa: RUPA_TEROR.langkah.banyak, jeda: 0, putar: t.putar };
        return;
      case 'bisikan': {
        const sisi = Math.random() < 0.5 ? -0.6 : 0.6;
        return saya ? this.bunyikan('bisikTelinga', { di: { x: t.x + Math.cos(t.putar) * sisi, y: t.y, z: t.z - Math.sin(t.putar) * sisi } }) : undefined;
      }
      case 'sunyi':
        this.sisaSunyi = k.lama;
        this.bunyikan('sunyiMendadak');
        for (const tunda of [2.4, 3.5, 4.6]) this.bunyikan('jantung', { tunda, kuat: 0.55, senyapTeks: true });
        return;
      case 'lentera': return this.bunyikan('apiMeredup');
      case 'ketukan': return this.bunyikan('ketukanJauh', { di });
      case 'sosok': return this.bunyikan('nadaSosok', { di });
    }
  }

  private ikuti(dt: number, t: Pendengar): void {
    const p = this.pengikut;
    if (!p) return;
    const menoleh = Math.abs(Math.atan2(Math.sin(t.putar - p.putar), Math.cos(t.putar - p.putar))) > 1.2;
    if (menoleh || p.sisa <= 0) {
      this.pengikut = null;
      return;
    }
    if ((p.jeda -= dt) > 0) return;
    const { jarak, jeda } = RUPA_TEROR.langkah;
    p.jeda = jeda * acak(0.9, 1.1);
    p.sisa--;
    const d = jarak * (0.55 + 0.12 * p.sisa);
    this.bunyikan('langkahIkut', { di: { x: t.x + Math.sin(t.putar) * d, y: 0.1, z: t.z + Math.cos(t.putar) * d } });
  }

  private letakPemain(id: number): Titik3 | null {
    if (id === this.idSaya) return null;
    const p = this.pemain.get(id);
    return p ? { x: p.x, y: 1.1, z: p.z } : null;
  }

  private ayunan(id: number, laju: number, kuat: number): void {
    const s = this.tim?.pemain[id]?.senjata;
    if (!s) return;
    const di = this.letakPemain(id);
    this.bunyikan(dataSenjata(s.id).jenis, { di, laju, kuat });
    this.bunyikan(BUNYI_TANDA[s.tanda], { di, laju, kuat: kuat * 0.8, tunda: 0.05 });
  }

  private lepasan(jenis: JenisPeluru, k: Extract<Kejadian, { j: 'peluru' }>): void {
    // Panah dan sihir sudah dibunyikan oleh kejadian serang.
    if (jenis === 'kapak') this.bunyikan('kapak', { di: k.oleh === this.idSaya ? null : k });
  }

  /** Perubahan keadaan tim yang terdengar: pintu, peti, bahan, altar, dan kartu. */
  aturTim(tim: KeadaanTim, idSaya: number, ruangan: Ruangan): void {
    const lalu = this.timLalu;
    this.tim = tim;
    this.idSaya = idSaya;
    if (lalu && lalu.tempat.ke === tim.tempat.ke) {
      for (const o of ruangan.objek) {
        const [dulu, kini] = [!!lalu.objek[o.id], !!tim.objek[o.id]];
        const id = BUNYI_BENDA[o.jenis];
        if (id && (kini !== dulu) && (kini || o.jenis === 'pintu')) this.bunyikan(id, { di: { x: o.x, y: 0.8, z: o.z } });
      }
      const [a, b] = [lalu.pemain[idSaya], tim.pemain[idSaya]];
      if (a && b) {
        if (a.senjata?.n !== b.senjata?.n || a.armor?.n !== b.armor?.n) this.bunyikan('besi');
        if (a.kartu.length < b.kartu.length) this.bunyikan('kertas');
      }
      if (lalu.siap.length < tim.siap.length) this.bunyikan('lilin');
    }
    if (tim.tujuan) this.jalur?.pemusik.unduh(`wilayah${tim.tujuan}`);
    // Keadaan tim diganti utuh di klien, tetapi host mengubahnya di tempat. Salinan ini cukup untuk membandingkan.
    this.timLalu = {
      ...tim, tempat: { ...tim.tempat }, objek: { ...tim.objek }, siap: [...tim.siap],
      pemain: Object.fromEntries(Object.entries(tim.pemain).map(([id, p]) => [id, { ...p, kartu: [...p.kartu] }])),
    };
  }

  gerak(k: KeadaanSuara): void {
    this.waktu += k.dt;
    this.sisaPadam = Math.max(0, this.sisaPadam - k.dt);
    this.sisaSunyi = Math.max(0, this.sisaSunyi - k.dt);
    this.jedaSergap -= k.dt;
    this.telinga = k.telinga;
    this.idSaya = k.idSaya;
    this.melayang = adalahHantu(k.tim?.pemain[k.idSaya]);
    const cutscene = k.tim?.adegan;
    if (k.telinga) {
      this.langkahPemain(k);
      this.ikuti(k.dt, k.telinga);
      if (!cutscene) this.gerakMonster(k);
      this.tubuh(k);
    } else {
      this.monster.clear();
      this.pengikut = null;
      this.sisaSunyi = 0;
      this.pemain.clear();
      this.timLalu = this.tim = null;
    }
    for (const a of this.aktif) this.letakkan(a, false);
    this.bunyiAdegan(cutscene, k.dunia?.waktu);
    this.aturRuang(k);
    this.aturMusik(k);
  }

  /** Bunyi yang menempel pada satu baris narasi. */
  private bunyiAdegan(a: KeadaanTim['adegan'] | undefined, waktu = 0): void {
    const t = a ? (waktu - a.mulai) / 1000 : 0;
    if (a) for (const n of narasiAdegan(a.jenis, a.wilayah)) if (n.bunyi && n.di > this.adeganLalu && n.di <= t) this.bunyikan(n.bunyi);
    this.adeganLalu = t;
  }

  private gerakMonster(k: KeadaanSuara): void {
    const t = k.telinga!;
    const semua = k.dunia?.monster ?? [];
    let [tarung, waspada] = [false, false];
    for (const m of semua) {
      if (m.efek & EFEK.menyamar) {
        // Hanya langkahnya yang terdengar, sama seperti langkah teman. Musik juga tidak boleh membocorkannya.
        this.melangkah(m.id + NOMOR_TIRUAN, m.x, m.z, false, false, { x: m.x, y: 0.1, z: m.z });
        continue;
      }
      const b = BUNYI_MONSTER[m.jenis];
      let j = this.monster.get(m.id);
      if (!j) this.monster.set(m.id, (j = { jenis: m.jenis, x: m.x, z: m.z, tempuh: 0, khas: acak(0.3, 2), gerakan: 0, waspada: false, jedaCuriga: 0, memburu: false }));
      const maju = Math.hypot(m.x - j.x, m.z - j.z);
      Object.assign(j, { x: m.x, z: m.z });
      if (!b || m.efek & EFEK.tidur) continue;
      const di = { x: m.x, y: dataMonster(m.jenis).tinggi * 0.5, z: m.z };
      const d = jarak(di, t);
      const siaga = m.keadaan === 'curiga' || m.keadaan === 'mencari' || m.keadaan === 'mengejar';
      j.jedaCuriga -= k.dt;
      const memburu = m.keadaan === 'mengejar';
      if (memburu && !j.memburu && this.jedaSergap <= 0 && !adalahBos(m.jenis) && dataMonster(m.jenis).kecepatanKejar) {
        this.jedaSergap = ATURAN_BUNYI.jedaSergap;
        j.jedaCuriga = 10;
        this.bunyikan('sergap', { di, laju: b.laju });
      }
      j.memburu = memburu;
      if (siaga && !j.waspada && j.jedaCuriga <= 0 && dataMonster(m.jenis).kecepatanKejar) {
        j.jedaCuriga = 10;
        if (!adalahBos(m.jenis)) this.bunyikan('curiga', { di });
      }
      j.waspada = siaga;
      if (maju < 3) j.tempuh += maju;
      if (b.langkah && j.tempuh >= b.langkah.tiap) {
        j.tempuh = 0;
        this.bunyikan(b.langkah.id, { di, kuat: m.keadaan === 'mengejar' ? 1.2 : 0.8, laju: b.laju });
      }
      if (b.khas && (!b.khas.gerak || m.laju > 0.2) && !(b.khas.heningSaatCuriga && siaga)) {
        j.khas -= k.dt * (m.keadaan === 'mengejar' ? 1.6 : 1);
        if (j.khas <= 0) {
          j.khas = acak(...b.khas.jeda);
          this.bunyikan(b.khas.id, { di: { ...di, y: b.khas.tinggi ?? di.y }, laju: b.laju });
        }
      }
      if (m.gerakan !== j.gerakan) {
        j.gerakan = m.gerakan;
        const id = m.gerakan > 0 ? b.serang[m.gerakan - 1] : undefined;
        if (id) this.bunyikan(id, { di, laju: b.laju });
      }
      if (m.keadaan === 'mengejar' && d < ATURAN_BUNYI.jarakTarung) tarung = true;
      if (siaga && d < ATURAN_BUNYI.jarakWaspada) waspada = true;
    }
    for (const id of this.monster.keys()) if (!semua.some((m) => m.id === id)) this.monster.delete(id);
    this.sisaTarung = tarung ? 4 : this.sisaTarung - k.dt;
    this.sisaWaspada = waspada ? 5 : this.sisaWaspada - k.dt;
  }

  private langkahPemain(k: KeadaanSuara): void {
    const t = k.telinga!;
    if (k.menapak && !this.melayang) this.melangkah(k.idSaya, t.x, t.z, k.jongkok, k.laju > 5, null);
    for (const p of k.dunia?.pemain ?? []) {
      if (p.id === k.idSaya || p.hantu || p.jatuh) continue;
      const j = this.melangkah(p.id, p.x, p.z, p.jongkok, p.jarakSuara > 9, { x: p.x, y: p.y + 0.1, z: p.z });
      if ((j.napas -= k.dt) > 0) continue;
      j.napas = acak(...ATURAN_BUNYI.jedaNapasTeman);
      this.bunyikan('napasTeman', { di: { x: p.x, y: p.y + 1.5, z: p.z } });
    }
  }

  private melangkah(id: number, x: number, z: number, jongkok: boolean, lari: boolean, di: Titik3 | null): JejakPemain {
    let j = this.pemain.get(id);
    if (!j) this.pemain.set(id, (j = { x, z, tempuh: 0, napas: acak(1, 4) }));
    const maju = Math.hypot(x - j.x, z - j.z);
    if (maju < 2) j.tempuh += maju;
    Object.assign(j, { x, z });
    if (j.tempuh < ATURAN_BUNYI.langkahPemain * (jongkok ? 0.8 : lari ? 1.25 : 1)) return j;
    j.tempuh = 0;
    this.bunyikan((this.ruang ?? RUANG_MARKAS).langkah, { di, kuat: (jongkok ? 0.3 : lari ? 1.3 : 0.8) * (di ? 1 : 0.7) });
    return j;
  }

  /** Jantung, napas, dan armor sendiri. */
  private tubuh(k: KeadaanSuara): void {
    const saya = k.dunia?.pemain.find((p) => p.id === k.idSaya);
    if (!saya || saya.hantu || saya.jatuh) return;
    const nyawa = saya.nyawa / Math.max(1, saya.nyawaMaks);
    this.jedaJantung -= k.dt;
    if (nyawa < ATURAN_BUNYI.nyawaRendah && this.jedaJantung <= 0) {
      this.jedaJantung = 0.7 + nyawa * 1.6;
      this.bunyikan('jantung');
    }
    this.jedaNapas -= k.dt;
    if (k.stamina < k.staminaMaks * ATURAN_BUNYI.staminaHabis && this.jedaNapas <= 0) {
      this.jedaNapas = 1.7;
      this.bunyikan('napas');
    }
    const armor = this.tim?.pemain[k.idSaya]?.armor;
    const sisa = armor ? saya.armor / Math.max(1, durabilityMaks(armor)) : 1;
    if (sisa > 0 && sisa < ATURAN_BUNYI.armorRendah && this.armorLalu >= ATURAN_BUNYI.armorRendah) this.bunyikan('armorRetak');
    this.armorLalu = sisa;
  }

  private aturRuang(k: KeadaanSuara): void {
    const j = this.jalur;
    if (!j) return;
    const ruang = !k.telinga ? RUANG_JUDUL : k.tim?.tempat.jenis === 'dungeon' ? RUANG_WILAYAH[k.tim.ekspedisi?.wilayah ?? 1] : RUANG_MARKAS;
    const kini = konteksAudio().currentTime;
    if (ruang !== this.ruang) {
      this.ruang = ruang;
      const pesan = { jenis: 'gema', lama: ruang.gema, gelap: ruang.gelap } as const;
      const pasang = (b: AudioBuffer) => {
        if (this.ruang === ruang) j.konvolver.buffer = b;
      };
      const ada = this.bengkel.ambil(pesan, pasang);
      if (ada) pasang(ada);
      j.gema.gain.setTargetAtTime(ruang.basahEfek, kini, 0.3);
      this.voice.aturRuang(ruang);
      this.gantiLatar(ruang.latar);
      this.sesekali = acak(...JEDA_SESEKALI);
    }
    j.efek.gain.setTargetAtTime(this.aturan.efek, kini, 0.1);
    if (this.latar) {
      const dekat = this.latar.jenis !== 'apiUnggun' ? 1 : k.api && k.telinga ? Math.max(0.12, 1 - Math.hypot(k.api.x - k.telinga.x, k.api.z - k.telinga.z) / 18) : 0.12;
      this.latar.penguat.gain.setTargetAtTime(this.sisaSunyi > 0 ? 0 : 0.32 * dekat * dekat, kini, 0.3);
    }
    if (!k.telinga || k.tim?.adegan) return;
    if (this.sisaSunyi <= 0) this.sesekali -= k.dt;
    if (this.sesekali > 0) return;
    this.sesekali = acak(...JEDA_SESEKALI);
    const sudut = Math.random() * Math.PI * 2;
    const r = acak(8, 20);
    if (ruang.sesekali.length) this.bunyikan(ruang.sesekali[Math.floor(Math.random() * ruang.sesekali.length)]!, { di: { x: k.telinga.x + Math.cos(sudut) * r, y: 3, z: k.telinga.z + Math.sin(sudut) * r }, laju: acak(0.8, 1.1) });
  }

  private gantiLatar(jenis: RuangSuara['latar']): void {
    const k = konteksAudio();
    const lama = this.latar;
    this.latar = null;
    if (lama) {
      lama.penguat.gain.setTargetAtTime(0, k.currentTime, 0.4);
      lama.sumber.stop(k.currentTime + 2);
    }
    if (!jenis) return;
    const pasang = (b: AudioBuffer) => {
      if (this.ruang?.latar !== jenis || this.latar) return;
      const sumber = k.createBufferSource();
      sumber.buffer = b;
      sumber.loop = true;
      const penguat = k.createGain();
      penguat.gain.value = 0;
      sumber.connect(penguat).connect(this.jalur!.efek);
      sumber.start();
      this.latar = { sumber, penguat, jenis };
    };
    const ada = this.bengkel.ambil({ jenis: 'latar', id: jenis }, pasang);
    if (ada) pasang(ada);
  }

  private aturMusik(k: KeadaanSuara): void {
    const j = this.jalur;
    if (!j) return;
    const { tim, dunia } = k;
    const cerita = tim?.adegan && adalahCerita(tim.adegan.jenis);
    const dungeon = tim?.tempat.jenis === 'dungeon' && tim.ekspedisi;
    j.pemusik.putar(!k.telinga || cerita ? 'judul' : dungeon ? `wilayah${dungeon.wilayah}` : 'markas');
    const bos = dunia?.monster.some((m) => adalahBos(m.jenis) && !(m.efek & EFEK.tidur)) || tim?.adegan?.jenis === 'bos';
    j.pemusik.atur(!dungeon || cerita ? LAPIS_DIAM : bos
      ? { tenang: 0, waspada: 0, bertarung: 0, bos: 0.7 }
      : { tenang: this.sisaTarung > 0 ? 0.3 : 1, waspada: this.sisaTarung > 0 ? 0 : this.sisaWaspada > 0 ? 0.8 : 0, bertarung: this.sisaTarung > 0 ? 0.6 : 0, bos: 0 });
    // Voice selalu paling utama.
    const hening = this.hening || this.sisaPadam > 0 || this.sisaSunyi > 0;
    const bicara = k.bicara >= VOLUME.ambang || dunia?.pemain.some((p) => p.id !== k.idSaya && p.volume >= VOLUME.ambang);
    j.musik.gain.setTargetAtTime(this.aturan.musik * (hening ? 0 : bicara ? ATURAN_BUNYI.musikSaatBicara : 1), konteksAudio().currentTime, bicara || hening ? 0.12 : 0.9);
  }
}
