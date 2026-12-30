import { batasiCritical, damageAkhir, damageSenjata, gabungKurang } from '../../bersama/damage';
import { dorong, tinggiMata } from '../../bersama/gerak';
import { selisihSudut, type Monster } from '../../bersama/monster';
import type { Senjata } from '../../bersama/perlengkapan';
import { anomaliTerasa } from '../../bersama/sifat';
import type { Titik } from '../../bersama/ruangan';
import type { Titik3 } from '../../bersama/suara';
import { pakaiStamina, type Aksi } from '../../bersama/tubuh';
import { ANGKA_ANOMALI } from '../../data/anomali';
import { AUS_ARMOR } from '../../data/armor';
import { ANGKA_BEKAL, RAMUAN } from '../../data/bekal';
import { IKATAN } from '../../data/bos';
import type { Debuff } from '../../data/debuff';
import { EFEK_MONSTER } from '../../data/efek';
import { ANGKA_GABUNGAN } from '../../data/gabungan';
import { DUEL } from '../../data/hadiah';
import { JATUH, STAMINA, TAHAN, TITIK_LEMAH } from '../../data/karakter';
import { BANTUAN_SOLO, DATA_JENIS, dataSenjata, EFEK_IRAMA, IRAMA, JURUS, URUTAN } from '../../data/senjata';
import type { JenisArea, JenisPeluru } from './kejadian';
import type { PemainSimulasi, Simulasi } from './simulasi';

const RADIAN = Math.PI / 180;
const LAMA_BUNYI = 0.35;
/** Arah dikirim ke semua klien, jadi dua angka di belakang koma cukup. */
const bulat = (n: number): number => Math.round(n * 100) / 100;
const LAMA_LAMBAT_TAHAN = 2;
/** Setengah sudut di belakang monster yang dihitung sebagai serangan dari belakang. */
const SUDUT_BELAKANG = 60 * RADIAN;

export function dariBelakang(dari: Titik, m: Monster): boolean {
  return selisihSudut(Math.atan2(m.x - dari.x, m.z - dari.z), m.arah + Math.PI) <= SUDUT_BELAKANG;
}

type JenisHantaman = 'tebas' | 'palu' | 'lonceng' | 'peluru' | 'jurus' | 'balasan' | 'pantul';

interface Hantaman {
  damage: number;
  jenis: JenisHantaman;
  titikLemah?: boolean;
  buff?: number;
  panah?: boolean;
  tebasan3?: boolean;
  /** Dianggap dari belakang walau penyerangnya di depan. */
  belakang?: boolean;
  /** Titik kena untuk percikan. */
  di?: Titik3;
}

interface Peluru {
  n: number;
  jenis: JenisPeluru;
  oleh: number;
  x: number;
  y: number;
  z: number;
  arah: Titik3;
  laju: number;
  sisa: number;
  damage: number;
  penuh: boolean;
  tembus: number;
  radius: number;
  kena: Set<number>;
}

interface Area {
  jenis: JenisArea;
  oleh: number;
  x: number;
  z: number;
  r: number;
  sisa: number;
  jeda: number;
  sampaiPukul: number;
  damage: number;
}

/** Semua hasil serangan pemain dan monster. Hanya berjalan di host. */
export class Tempur {
  private readonly peluru = new Map<number, Peluru>();
  private area: Area[] = [];
  private nomorPeluru = 0;

  constructor(private readonly sim: Simulasi) {}

  langkah(dt: number): void {
    for (const p of [...this.peluru.values()]) this.terbang(p, dt);
    this.area = this.area.filter((a) => this.berdenyut(a, dt));
    for (const m of [...this.sim.monster.values()]) this.detakEfek(m, dt);
    for (const p of this.sim.pemain.values()) this.detakPemain(p, dt);
  }

  kosongkan(): void {
    this.peluru.clear();
    this.area = [];
  }

  laksanakan(p: PemainSimulasi, a: Aksi): void {
    const senjata = this.sim.tim.pemain[p.id]?.senjata;
    if (!senjata || !p.sifat.jenis) return;
    const data = DATA_JENIS[p.sifat.jenis];
    let suara = data.suara;
    if (p.sifat.khas.senyap && a.j === 'serang') suara = 0;
    if (p.sifat.khas.suaraLonceng) suara *= p.sifat.khas.suaraLonceng;
    if (a.j === 'jurus' && p.sifat.jenis === 'buku') suara = p.sifat.daya.suaraDoa ?? JURUS.doa.suara;
    p.suaraTempur = p.sisaSuaraTempur > 0 ? Math.max(p.suaraTempur, suara) : suara;
    p.sisaSuaraTempur = LAMA_BUNYI;
    if (a.j === 'serang') {
      this.sim.bos.salahPukul(p, data.jangkauan, data.sudut ?? 0);
      this.sim.catat({ j: 'serang', id: p.id, kombo: a.kombo });
      this.serang(p, senjata, a.kombo, a.kuat);
    } else {
      this.sim.catat({ j: 'jurus', id: p.id, jenis: p.sifat.jenis });
      this.jurus(p, senjata, a.irama);
    }
  }

  /** Damage dari monster ke pemain, setelah ditangkis, ditahan, dan diserap perisai. Mengembalikan true kalau mengenai badannya. */
  lukai(p: PemainSimulasi, dari: Monster | null, damage: number, berat: boolean, arahX: number, arahZ: number, debuff?: Debuff, sebab?: string): boolean {
    if (this.sim.tumbang(p) || p.gerak.sisaHindar > 0) return false;
    const { khas } = p.sifat;
    const depan = selisihSudut(Math.atan2(arahX, arahZ), p.terakhir.putar) <= (TAHAN.sudut / 2) * RADIAN;

    if (dari && depan && p.gerak.sisaTangkis > 0) {
      this.tangkis(p, dari);
      return false;
    }

    let tahan = 0;
    if (p.gerak.menahan && depan) {
      tahan = p.sifat.jenis === 'perisai' ? TAHAN.perisai : p.sifat.jenis === 'pedang' ? TAHAN.pedang : TAHAN.lain;
      pakaiStamina(p.gerak, STAMINA.tahan * p.sifat.biayaTahan);
      if (dari && p.sifat.lambatTahan && p.sifat.jenis === 'perisai') dari.lambatkan(p.sifat.lambatTahan, LAMA_LAMBAT_TAHAN);
      const pantul = (khas.pantulTahan ?? 0) + p.sifat.pantulTahan * tahan;
      if (dari && pantul) this.pukul(null, dari, { damage: damage * pantul, jenis: 'pantul' });
    }
    const teman = tahan ? 0 : this.dilindungiTeman(p, arahX, arahZ);
    // Serangan yang ditahan tidak mengenai armor.
    if (!tahan && !teman) {
      this.ausArmor(p, berat);
      if (debuff) this.sim.pengaruh.beriDebuff(p, debuff);
    }
    const irama = p.irama.bertahan?.kuat ?? 0;
    let sisa = damage * (this.bantuan(p)?.terima ?? 1) * (1 - Math.max(tahan, teman)) * (1 - gabungKurang(irama, p.sifat.kurang));

    if (p.perisai > 0) {
      const serap = Math.min(p.perisai, sisa);
      p.perisai -= serap;
      sisa -= serap;
      if (dari && p.pantulPerisai) this.pukul(null, dari, { damage: damage * p.pantulPerisai, jenis: 'pantul' });
    }
    p.nyawa -= sisa;
    if (sisa > 0 && p.gerak.sisaAncang > 0 && p.sifat.jenis === 'mage') {
      p.gerak.sisaAncang = 0;
      p.gerak.jedaJurus = JURUS.ledakan.jedaBatal;
    }
    if (berat && tahan < TAHAN.perisai) dorong(p.gerak, arahX, arahZ);
    this.sim.catat({ j: 'luka', id: p.id, hasil: tahan ? 'tahan' : 'kena', berat, jumlah: Math.round(sisa), ...(dari && { arah: [bulat(arahX), bulat(arahZ)] as const }) });
    if (p.nyawa <= 0) this.jatuhkan(p, sebab ?? (dari ? `oleh ${this.namaPenyerang(dari)}` : undefined));
    return !tahan && !teman;
  }

  pukul(oleh: PemainSimulasi | null, m: Monster, h: Hantaman): number {
    if (!m.hidup || !this.sim.monster.has(m.id) || m.tidur || m.terkubur || (oleh && !this.lawan(oleh.id, m))) return 0;
    const s = oleh?.sifat;
    let buff = h.buff ?? 0;
    let critical = false;
    const belakang = !!oleh && (!!h.belakang || dariBelakang(oleh.gerak, m));
    if (oleh && s) {
      buff += s.buffDamage + Math.max(oleh.irama.serang?.kuat ?? 0, oleh.ramuan.potionAmarah ? ANGKA_BEKAL.potionAmarah.damage : 0) + m.ditandai;
      buff += h.jenis === 'jurus' || h.jenis === 'balasan' ? s.buffJurus : s.buffSerang;
      if (h.titikLemah) buff += s.buffLemah;
      if (belakang) {
        buff += s.buffBelakang;
        if (m.sisaBeku > 0 && this.sim.pengaruh.punya('belatiEs')) buff += ANGKA_GABUNGAN.belatiEs.damage;
      }
      if (h.tebasan3) buff += s.buffTebasan3;
      if (h.panah && !m.sadar) buff += s.daya.panahPertama ?? 0;
      if (m.bakar.sisa > 0 && this.sim.pengaruh.punya('obor')) buff += ANGKA_GABUNGAN.obor.damage;
      if (m.besar) buff += s.buffElite;
      if (s.khas.algojo && m.nyawa < m.nyawaMaks * s.khas.algojo.batasNyawa) buff += s.khas.algojo.damage;
      critical = this.sim.acak() < batasiCritical(s.critical) || (belakang && !m.sadar && !!s.daya.pastiCritical);
    }
    let damage = oleh ? damageAkhir({ damage: h.damage, buff, critical, titikLemah: !!h.titikLemah }) : h.damage;
    if (oleh) damage *= this.bantuan(oleh)?.damage ?? 1;
    if (oleh && m.mengikat === oleh.id && this.sim.berdiri.some((t) => t !== oleh && !t.debuff.terikat)) damage *= IKATAN.potongSendiri;
    damage *= 1 - (m.penguat?.tahan ?? 0);
    damage = this.sim.watak.lewatiLapis(m, h.titikLemah ? 'lemah' : h.jenis === 'jurus' || h.jenis === 'palu' || h.jenis === 'lonceng' ? h.jenis : 'lain', damage);
    if (m.pemilik) this.pukulPemain(oleh, m, damage * DUEL.damage);
    else m.nyawa -= damage;
    const di = h.di ?? { x: m.x, y: m.dasar + m.data.tinggi * 0.6, z: m.z };
    this.sim.catat({ j: 'kena', m: m.id, oleh: oleh?.id ?? 0, jumlah: Math.round(damage), keras: critical || !!h.titikLemah, ...di });
    if (oleh) {
      this.tempelkan(oleh, m, h, damage, belakang);
      m.terluka({ id: oleh.id, x: oleh.gerak.x, z: oleh.gerak.z });
      this.sim.watak.terpukul(m, oleh.id);
    }
    if (m.nyawa <= 0) this.matikan(m, oleh);
    return damage;
  }

  private bantuan(p: PemainSimulasi) {
    return this.sim.sendirian && p.sifat.jenis ? BANTUAN_SOLO[p.sifat.jenis] : undefined;
  }

  /** Serangan antar pemain di Arena Latihan. */
  private pukulPemain(oleh: PemainSimulasi | null, m: Monster, damage: number): void {
    const korban = this.sim.pemain.get(m.pemilik);
    if (!korban) return;
    const [dx, dz] = oleh ? [korban.gerak.x - oleh.gerak.x, korban.gerak.z - oleh.gerak.z] : [0, 1];
    const d = Math.hypot(dx, dz) || 1;
    this.lukai(korban, oleh && this.sim.markas.santai.duel.wakilDari(oleh.id), damage, false, dx / d, dz / d);
  }

  /** Monster selalu lawan. Wakil pemain hanya lawan bagi regu lain. */
  private lawan(oleh: number, m: Monster): boolean {
    if (m.terkubur) return false;
    return !m.pemilik || (this.sim.markas.santai.duel.d.babak === 'tanding' && !this.sim.markas.santai.duel.seregu(oleh, m.pemilik));
  }

  /** Efek tanda, senjata, dan gabungan yang menempel bersama satu hantaman. */
  private tempelkan(p: PemainSimulasi, m: Monster, h: Hantaman, damage: number, belakang: boolean): void {
    const { daya, tanda } = p.sifat;
    const { pengaruh } = this.sim;
    const melambat = m.sisaLambat > 0;
    if (daya.bakar || (daya.bakarTebasan3 && h.tebasan3) || (tanda?.tanda === 'gema' && pengaruh.punya('dentangBara'))) this.bakar(m, damage, p.id);
    if (daya.lambat) this.lambatkan(p, m, daya.lambat);
    if (daya.lambatPanah && h.panah) this.lambatkan(p, m, daya.lambatPanah);
    if (daya.beku && melambat && p.jedaBeku <= 0) {
      p.jedaBeku = daya.beku.jeda;
      m.bekukan();
      if (m.bakar.sisa > 0) pengaruh.uap(m);
    }
    if (belakang && pengaruh.punya('tikaman')) this.lukaiBerdarah(m, damage, p.id);
    const isap = p.sifat.isap + (h.jenis === 'tebas' ? p.sifat.isapTebasan : 0);
    if (isap) this.sembuhkan(p, damage * isap);
  }

  private lambatkan(p: PemainSimulasi, m: Monster, { kuat, lama }: { kuat: number; lama: number }): void {
    m.lambatkan(kuat * p.sifat.kaliLambat, lama);
  }

  sembuhkan(p: PemainSimulasi, jumlah: number): number {
    if (this.sim.tumbang(p)) return 0;
    const penuh = this.sembuhPenuh(p, jumlah);
    const n = Math.max(0, Math.min(penuh, p.sifat.nyawaMaks - p.nyawa));
    p.nyawa += n;
    return n;
  }

  private sembuhPenuh(p: PemainSimulasi, jumlah: number): number {
    return jumlah * Math.max(0, p.sifat.sembuhTerima + this.sim.pengaruh.jumlahDebuff(p, 'sembuhTerima'));
  }

  /** Nyawa yang hilang bukan karena serangan, jadi tidak dikurangi armor. */
  sakiti(p: PemainSimulasi, jumlah: number, sebab?: string): void {
    if (this.sim.tumbang(p)) return;
    p.nyawa -= jumlah;
    if (p.nyawa <= 0) this.jatuhkan(p, sebab);
  }

  private ausArmor(p: PemainSimulasi, berat: boolean): void {
    this.kikisArmor(p, berat ? AUS_ARMOR.berat : AUS_ARMOR.biasa);
  }

  kikisArmor(p: PemainSimulasi, banyak: number): void {
    const a = this.sim.tim.pemain[p.id]?.armor;
    if (!a || a.sisa <= 0) return;
    const karat = anomaliTerasa(this.sim.tim, p.id).includes('karat') ? ANGKA_ANOMALI.karat.pengali : 1;
    a.sisa = Math.max(0, a.sisa - banyak * karat);
    if (a.sisa > 0) return;
    this.sim.catat({ j: 'armorHancur', id: p.id });
    this.sim.tim.versi++;
    this.sim.hitungSemua();
  }

  /** Perisai sementara dari penyembuhan. Yang paling tebal yang berlaku. */
  private lindungi(p: PemainSimulasi, tebal: number, lama: number): void {
    if (tebal <= p.perisai) return;
    Object.assign(p, { perisai: tebal, sisaPerisai: Math.max(p.sisaPerisai, lama), pantulPerisai: 0, perisaiTerang: 0, perisaiSenyap: 0 });
  }

  private namaPenyerang(m: Monster): string {
    return (m.pemilik && this.sim.tim.pemain[m.pemilik]?.nama) || m.data.nama;
  }

  private jatuhkan(p: PemainSimulasi, sebab?: string): void {
    Object.assign(p, { nyawa: 0, perisai: 0, irama: {}, debuff: {}, ramuan: {}, sisaSembunyi: 0, sisaSuaraTempur: 0, kerja: null });
    this.sim.catat({ j: 'jatuh', id: p.id, ...(sebab && { sebab }) });
    if (!this.sim.ekspedisi.jadiHantu(p)) p.sisaJatuh = this.sim.markas.santai.duel.lamaJatuh ?? JATUH.lama;
  }

  /** Menghilangkan monster tanpa dihitung sebagai bunuhan. */
  hancurkan(m: Monster): void {
    if (this.sim.monster.delete(m.id)) this.sim.catat({ j: 'mati', m: m.id, x: m.x, z: m.z });
  }

  private matikan(m: Monster, oleh: PemainSimulasi | null): void {
    this.hancurkan(m);
    this.sim.watak.mati(m);
    this.sim.bos.mati(m);
    const { pengaruh } = this.sim;
    if (m.bakar.sisa > 0) {
      const daya = this.sim.pemain.get(m.bakar.oleh)?.sifat.daya;
      if (daya?.ledakMati) {
        this.sim.catat({ j: 'area', jenis: 'ledakan', x: m.x, y: 0.4, z: m.z, r: daya.ledakMati.radius, lama: 0.6 });
        for (const t of this.dalamLingkaran(m, daya.ledakMati.radius)) this.nyalakan(t, m.bakar.perDetik, m.bakar.oleh);
      }
      if (pengaruh.punya('abuHangat')) for (const t of this.sim.berdiri) this.sembuhkan(t, ANGKA_GABUNGAN.abuHangat.nyawa);
    }
    if (m.sisaBeku > 0 && pengaruh.punya('jantungBeku')) pengaruh.jatuhkanBola(m);
    if (oleh?.sifat.nyawaBunuh) this.sembuhkan(oleh, oleh.sifat.nyawaBunuh);
    for (const t of this.sim.berdiri) if (t.sifat.nyawaMusuhMati) this.sembuhkan(t, t.sifat.nyawaMusuhMati);
  }

  private tangkis(p: PemainSimulasi, dari: Monster): void {
    const sempurna = DATA_JENIS.pedang.jurus.lama - p.gerak.sisaTangkis <= JURUS.balasan.tangkisSempurna;
    p.gerak.sisaTangkis = 0;
    this.sim.catat({ j: 'luka', id: p.id, hasil: 'tangkis', berat: false, jumlah: 0 });
    if (sempurna && p.sifat.khas.tangkisStamina) p.gerak.stamina = Math.min(p.sifat.staminaMaks, p.gerak.stamina + p.sifat.khas.tangkisStamina);
    const s = this.sim.tim.pemain[p.id]?.senjata;
    if (s) this.pukul(p, dari, { damage: damageSenjata(JURUS.balasan.damage, s.level, s.rarity), jenis: 'balasan', belakang: p.sifat.daya.balasanBelakang });
    dari.olengkan();
  }

  private dilindungiTeman(p: PemainSimulasi, arahX: number, arahZ: number): number {
    for (const t of this.sim.berdiri) {
      const lindung = t.sifat.khas.tahanTeman;
      if (t === p || !lindung || !t.gerak.menahan) continue;
      const dx = p.gerak.x - t.gerak.x;
      const dz = p.gerak.z - t.gerak.z;
      const belakang = dx * arahX + dz * arahZ;
      if (belakang <= 0 || Math.hypot(dx, dz) > lindung.jarak || Math.abs(dx * arahZ - dz * arahX) > 1.2) continue;
      pakaiStamina(t.gerak, STAMINA.tahan * t.sifat.biayaTahan);
      return TAHAN.perisai;
    }
    return 0;
  }

  private serang(p: PemainSimulasi, s: Senjata, kombo: number, kuat: number): void {
    const jenis = dataSenjata(s.id).jenis;
    const data = DATA_JENIS[jenis];
    const damage = damageSenjata(data.damage, s.level, s.rarity) * kuat;
    const { khas } = p.sifat;
    switch (jenis) {
      case 'pedang':
        for (const m of this.dalamAyunan(p, data.jangkauan, data.sudut!)) {
          const hasil = this.pukul(p, m, { damage, jenis: 'tebas', titikLemah: this.bidikKepala(p, m), tebasan3: kombo === URUTAN.banyak });
          if (khas.darahTebasan3 && kombo === URUTAN.banyak) this.lukaiBerdarah(m, hasil, p.id);
        }
        break;
      case 'perisai':
        for (const m of this.dalamAyunan(p, data.jangkauan, data.sudut!)) {
          this.pukul(p, m, { damage, jenis: 'palu', titikLemah: this.bidikKepala(p, m) });
          m.olengkan(!!khas.robohkanBesar && kombo === URUTAN.banyak);
        }
        break;
      case 'lonceng':
        for (const m of this.dalamAyunan(p, data.jangkauan, data.sudut!)) this.pukul(p, m, { damage, jenis: 'lonceng' });
        break;
      case 'busur':
        this.tembak(p, 'panah', damage, kuat >= 1, 0.12, khas.tembus ?? 0);
        break;
      case 'mage':
        this.tembak(p, 'bola', damage, true, 0.3, 0);
        break;
      case 'scholar':
        this.tembak(p, 'tanda', damage, true, 0.25, 0);
        break;
      case 'buku':
        this.tembak(p, 'cahaya', damage, true, 0.25, 0);
        break;
    }
  }

  private jurus(p: PemainSimulasi, s: Senjata, irama: number): void {
    const jenis = dataSenjata(s.id).jenis;
    const kali = damageSenjata(1, s.level, s.rarity);
    const { khas, daya } = p.sifat;
    // Jurus tidak pernah membunuh pemakainya sendiri.
    if (p.sifat.bayarJurus) p.nyawa = Math.max(1, p.nyawa - p.sifat.bayarJurus);
    const { x, y, z } = p.gerak;
    switch (jenis) {
      case 'pedang':
        break;
      case 'busur': {
        const t = this.titikBidik(p, JURUS.hujanPanah.jangkauan);
        const { radius: r, lama, pukulan, damage } = JURUS.hujanPanah;
        this.area.push({ jenis: 'panah', oleh: p.id, x: t.x, z: t.z, r, sisa: lama, jeda: lama / pukulan, sampaiPukul: 0.25, damage: (damage / pukulan) * kali });
        this.sim.catat({ j: 'area', jenis: 'panah', x: t.x, y: 0, z: t.z, r, lama });
        break;
      }
      case 'mage': {
        const t = this.titikBidik(p, JURUS.ledakan.jangkauan);
        const r = JURUS.ledakan.radius * (1 + (daya.radiusLedakan ?? 0));
        this.sim.catat({ j: 'area', jenis: 'ledakan', ...t, r, lama: 0.6 });
        const kena = this.dalamLingkaran(t, r, p.id);
        for (const m of kena) {
          this.pukul(p, m, { damage: JURUS.ledakan.damage * kali, jenis: 'jurus' });
          if (daya.lambatLedakan) this.lambatkan(p, m, daya.lambatLedakan);
        }
        const lain = kena.length && daya.rambatLedakan ? this.dalamLingkaran(t, daya.rambatLedakan.jarak, p.id).find((m) => !kena.includes(m)) : undefined;
        if (lain) {
          this.sim.catat({ j: 'petir', dari: [t.x, t.y, t.z], ke: [lain.x, lain.data.tinggi * 0.6, lain.z] });
          this.pukul(p, lain, { damage: JURUS.ledakan.damage * kali * daya.rambatLedakan!.damage, jenis: 'jurus' });
        }
        if (khas.apiLantai) this.nyalakanLantai(p, t, r * 0.7, JURUS.ledakan.damage * kali);
        break;
      }
      case 'scholar': {
        const { nyawa, lama, radius } = JURUS.perisaiSihir;
        for (const t of this.temanDalam(p, radius)) {
          t.perisai = Math.max(t.perisai, nyawa * kali * p.sifat.tebalPerisai);
          t.perisaiTerang = daya.terangPerisai ?? 0;
          t.perisaiSenyap = daya.senyapPerisai ?? 0;
          t.sisaPerisai = lama;
          t.pantulPerisai = khas.pantulPerisai ?? 0;
          this.sim.catat({ j: 'area', jenis: 'perisai', x: t.gerak.x, y: t.gerak.y, z: t.gerak.z, r: 1, lama });
        }
        break;
      }
      case 'perisai': {
        const { lama } = JURUS.pancingan;
        const radius = JURUS.pancingan.radius * (1 + (daya.radiusPancingan ?? 0));
        for (const m of this.dalamLingkaran(p.gerak, radius, p.id)) m.pancing(p.id, lama);
        this.sim.catat({ j: 'area', jenis: 'pancingan', x, y, z, r: radius, lama: 0.8 });
        break;
      }
      case 'buku': {
        const radius = JURUS.doa.radius * (1 + (daya.radiusDoa ?? 0));
        const jauh = this.sim.pengaruh.punya('doaMerambat') ? ANGKA_GABUNGAN.doaMerambat.jarak : 0;
        const dekat = this.temanDalam(p, radius);
        for (const t of this.temanDalam(p, Math.max(radius, jauh))) {
          let n = JURUS.doa.nyawa * kali * p.sifat.sembuhBeri * (dekat.includes(t) ? 1 : ANGKA_GABUNGAN.doaMerambat.bagian);
          if (khas.sembuhKritis && t.nyawa < t.sifat.nyawaMaks * khas.sembuhKritis.batasNyawa) n *= 1 + khas.sembuhKritis.tambahan;
          this.sim.catat({ j: 'sembuh', id: t.id, jumlah: Math.round(this.doakan(t, n)) });
          if (khas.hapusDebuff) this.sim.pengaruh.hapusDebuff(t);
        }
        this.sim.catat({ j: 'area', jenis: 'doa', x, y, z, r: radius, lama: 1 });
        if (daya.cahayaDoa) this.sim.catat({ j: 'area', jenis: 'cahaya', x, y, z, r: daya.cahayaDoa.radius, lama: daya.cahayaDoa.lama });
        else if (khas.cahayaDoa) this.sim.catat({ j: 'area', jenis: 'cahaya', x, y, z, r: khas.cahayaDoa.radius, lama: khas.cahayaDoa.lama });
        break;
      }
      case 'lonceng': {
        const pilih = IRAMA[irama] ?? 'serang';
        const { lama } = JURUS.irama;
        const radius = JURUS.irama.radius * (1 + (daya.radiusIrama ?? 0));
        const kuat = (pilih === 'serang' && khas.iramaSerang) || (pilih === 'bertahan' && daya.iramaBertahan) || EFEK_IRAMA[pilih];
        for (const t of this.temanDalam(p, radius)) {
          for (const j of IRAMA) if (t.irama[j]?.oleh === p.id) delete t.irama[j];
          const lalu = t.irama[pilih];
          if (lalu && lalu.kuat > kuat) continue;
          t.irama[pilih] = { sisa: lama * p.sifat.durasiIrama, kuat, pulih: pilih === 'bertahan' ? (khas.iramaPulih ?? 0) : 0, langkah: daya.langkahIrama ?? 0, oleh: p.id };
          this.sim.pengaruh.batasiSementara(t);
        }
        this.sim.catat({ j: 'area', jenis: 'irama', x, y, z, r: radius, lama: 1 });
        break;
      }
    }
  }

  /** Penyembuhan dari jurus, beserta gabungan tim yang mengikutinya. */
  private doakan(t: PemainSimulasi, jumlah: number): number {
    const { pengaruh } = this.sim;
    const lebih = this.sembuhPenuh(t, jumlah) - (t.sifat.nyawaMaks - t.nyawa);
    const n = this.sembuhkan(t, jumlah);
    const { perisaiEs, berkatMeluap, kerudung } = ANGKA_GABUNGAN;
    if (pengaruh.punya('perisaiEs')) this.lindungi(t, t.sifat.nyawaMaks * perisaiEs.bagian, perisaiEs.lama);
    if (lebih > 0 && pengaruh.punya('berkatMeluap')) this.lindungi(t, Math.min(lebih * berkatMeluap.bagian, t.sifat.nyawaMaks * berkatMeluap.maks), berkatMeluap.lama);
    if (pengaruh.punya('kerudung')) pengaruh.sembunyikan(t, kerudung.lama);
    return n;
  }

  private tembak(p: PemainSimulasi, jenis: JenisPeluru, damage: number, penuh: boolean, radius: number, tembus: number): void {
    const data = DATA_JENIS[p.sifat.jenis!];
    const arah = arahPandang(p);
    const mata = this.mata(p);
    const q: Peluru = {
      n: ++this.nomorPeluru, jenis, oleh: p.id, ...mata, arah, laju: data.lajuPeluru!, sisa: data.jangkauan, damage, penuh, tembus, radius, kena: new Set(),
    };
    this.peluru.set(q.n, q);
    this.sim.catat({ j: 'peluru', n: q.n, jenis, oleh: p.id, ...mata, dx: arah.x, dy: arah.y, dz: arah.z, laju: q.laju });
  }

  private terbang(q: Peluru, dt: number): void {
    const jauh = Math.min(q.sisa, q.laju * dt);
    const dinding = this.sim.fisika.sinar(q, q.arah, jauh);
    const batas = dinding ?? jauh;
    const kena = this.monsterDiLintasan(q, q.arah, batas, q.radius, q.oleh).filter((k) => !q.kena.has(k.m.id));
    for (const k of kena) {
      q.kena.add(k.m.id);
      this.peluruKena(q, k.m, k.di);
      if (q.tembus-- <= 0) return this.habis(q, k.di);
    }
    q.x += q.arah.x * batas;
    q.y += q.arah.y * batas;
    q.z += q.arah.z * batas;
    q.sisa -= batas;
    if (dinding !== null || q.sisa <= 0.01) this.habis(q, q);
  }

  private peluruKena(q: Peluru, m: Monster, di: Titik3): void {
    const oleh = this.sim.pemain.get(q.oleh) ?? null;
    const khas = oleh?.sifat.khas ?? {};
    this.pukul(oleh, m, { damage: q.damage, jenis: 'peluru', panah: q.jenis === 'panah', titikLemah: di.y >= m.dasar + m.data.tinggi * TITIK_LEMAH.tinggi, di });
    const lambatTanda = oleh?.sifat.daya.lambatTanda;
    if (q.jenis === 'tanda' && oleh && lambatTanda) this.lambatkan(oleh, m, { kuat: lambatTanda, lama: JURUS.tandaScholar.lama });
    if (q.jenis === 'tanda') {
      this.tandai(m, JURUS.tandaScholar.damage, JURUS.tandaScholar.lama);
      if (khas.tandaMenyebar) {
        for (const t of this.terdekat(m, khas.tandaMenyebar.jarak, khas.tandaMenyebar.target, q.oleh)) this.tandai(t, JURUS.tandaScholar.damage, JURUS.tandaScholar.lama);
      }
    } else if (q.jenis === 'panah' && q.penuh && khas.tandaiPenuh) this.tandai(m, khas.tandaiPenuh.damage, khas.tandaiPenuh.lama);
    if (q.jenis === 'bola' && khas.petir) {
      for (const t of this.terdekat(m, khas.petir.jarak, khas.petir.target, q.oleh)) {
        this.sim.catat({ j: 'petir', dari: [di.x, di.y, di.z], ke: [t.x, t.data.tinggi * 0.6, t.z] });
        this.pukul(oleh, t, { damage: q.damage * khas.petir.damage, jenis: 'peluru' });
      }
    }
  }

  private habis(q: Peluru, di: Titik3): void {
    this.peluru.delete(q.n);
    this.sim.catat({ j: 'habis', n: q.n, x: di.x, y: di.y, z: di.z });
    const oleh = this.sim.pemain.get(q.oleh);
    const cahaya = q.jenis === 'panah' && oleh?.sifat.daya.cahayaPanah;
    if (cahaya) this.sim.catat({ j: 'area', jenis: 'cahaya', x: di.x, y: Math.max(0, di.y - 0.5), z: di.z, r: cahaya.radius, lama: cahaya.lama });
    if (oleh && q.jenis === 'bola' && oleh.sifat.khas.apiLantai) this.nyalakanLantai(oleh, di, oleh.sifat.khas.apiLantai.radius, q.damage);
  }

  private nyalakanLantai(p: PemainSimulasi, di: Titik, r: number, damage: number): void {
    const { lama, damage: bagian } = p.sifat.khas.apiLantai!;
    this.area.push({ jenis: 'api', oleh: p.id, x: di.x, z: di.z, r, sisa: lama, jeda: 0.5, sampaiPukul: 0, damage: damage * bagian });
    this.sim.catat({ j: 'area', jenis: 'api', x: di.x, y: 0, z: di.z, r, lama });
  }

  /** Mengembalikan false kalau area sudah habis. */
  private berdenyut(a: Area, dt: number): boolean {
    a.sisa -= dt;
    a.sampaiPukul -= dt;
    if (a.sampaiPukul <= 0) {
      a.sampaiPukul += a.jeda;
      const oleh = this.sim.pemain.get(a.oleh) ?? null;
      for (const m of this.dalamLingkaran(a, a.r, a.oleh)) {
        if (a.jenis === 'api') this.bakar(m, a.damage, a.oleh);
        else this.pukul(oleh, m, { damage: a.damage, jenis: 'jurus' });
      }
    }
    return a.sisa > 0;
  }

  private detakEfek(m: Monster, dt: number): void {
    // Panggilan bos ikut hancur begitu bosnya mati terbakar di putaran yang sama.
    if (!this.sim.monster.has(m.id)) return;
    for (const e of [m.bakar, m.darah]) {
      if (e.sisa <= 0) continue;
      m.nyawa -= e.perDetik * dt;
      if (m.nyawa <= 0) {
        this.matikan(m, this.sim.pemain.get(e.oleh) ?? null);
        return;
      }
      e.sisa -= dt;
    }
  }

  private detakPemain(p: PemainSimulasi, dt: number): void {
    if (p.sifat.nyawaPerDetik) this.sembuhkan(p, p.sifat.nyawaPerDetik * dt);
    for (const k of ['sisaSembunyi', 'jedaBeku', 'jedaPalsu'] as const) p[k] = Math.max(0, p[k] - dt);
    if (p.sisaPerisai > 0) p.sisaPerisai -= dt;
    else p.perisai = 0;
    for (const j of IRAMA) {
      const i = p.irama[j];
      if (!i) continue;
      i.sisa -= dt;
      if (i.pulih) this.sembuhkan(p, i.pulih * dt);
      if (i.sisa <= 0) delete p.irama[j];
    }
    for (const r of RAMUAN) {
      const sisa = (p.ramuan[r] ?? 0) - dt;
      if (sisa > 0) p.ramuan[r] = sisa;
      else delete p.ramuan[r];
    }
  }

  bakar(m: Monster, damage: number, oleh: number): void {
    this.nyalakan(m, damage * EFEK_MONSTER.bakar.damagePerDetik * (this.sim.pemain.get(oleh)?.sifat.kaliBakar ?? 1), oleh);
  }

  private nyalakan(m: Monster, perDetik: number, oleh: number): void {
    const baru = m.bakar.sisa <= 0;
    Object.assign(m.bakar, { sisa: EFEK_MONSTER.bakar.lama, perDetik: baru ? perDetik : Math.max(perDetik, m.bakar.perDetik), oleh });
    if (!baru) return;
    const { pengaruh } = this.sim;
    if (m.sisaBeku > 0) pengaruh.uap(m);
    if (pengaruh.punya('asap')) for (const p of this.sim.berdiri) if (p.sifat.tanda?.tanda === 'bayangan') m.lupakan(p.id, ANGKA_GABUNGAN.asap.lama);
  }

  lukaiBerdarah(m: Monster, damage: number, oleh: number): void {
    Object.assign(m.darah, { sisa: EFEK_MONSTER.darah.lama, perDetik: damage * EFEK_MONSTER.darah.damagePerDetik, oleh });
  }

  private tandai(m: Monster, damage: number, lama: number): void {
    m.ditandai = Math.max(m.ditandai, damage);
    m.sisaTanda = lama;
  }

  mata(p: PemainSimulasi): Titik3 {
    return { x: p.gerak.x, y: p.gerak.y + tinggiMata(p.gerak.jongkok), z: p.gerak.z };
  }

  private dalamAyunan(p: PemainSimulasi, jangkauan: number, sudut: number): Monster[] {
    const mata = this.mata(p);
    return this.dalamLingkaran(p.gerak, jangkauan, p.id).filter((m) => {
      const dx = m.x - p.gerak.x;
      const dz = m.z - p.gerak.z;
      const dekat = Math.hypot(dx, dz) < m.data.jariJari + 0.4;
      if (!dekat && selisihSudut(Math.atan2(-dx, -dz), p.terakhir.putar) > (sudut / 2) * RADIAN) return false;
      return !this.sim.fisika.terhalang(mata, { x: m.x, y: m.dasar + m.data.tinggi * 0.7, z: m.z });
    });
  }

  /** Monster yang tepinya masuk ke lingkaran, dari yang terdekat. */
  private dalamLingkaran(t: Titik, r: number, oleh = 0): Monster[] {
    return [...this.sim.monster.values()]
      .filter((m) => this.lawan(oleh, m))
      .map((m) => ({ m, d: Math.hypot(m.x - t.x, m.z - t.z) - m.data.jariJari }))
      .filter((k) => k.d <= r)
      .sort((a, b) => a.d - b.d)
      .map((k) => k.m);
  }

  private terdekat(m: Monster, jarak: number, banyak: number, oleh: number): Monster[] {
    return this.dalamLingkaran(m, jarak, oleh).filter((t) => t !== m).slice(0, banyak);
  }

  private temanDalam(p: PemainSimulasi, r: number): PemainSimulasi[] {
    return this.sim.berdiri.filter((t) => Math.hypot(t.gerak.x - p.gerak.x, t.gerak.z - p.gerak.z) <= r && this.sim.markas.santai.duel.seregu(p.id, t.id));
  }

  private bidikKepala(p: PemainSimulasi, m: Monster): boolean {
    const d = Math.hypot(m.x - p.gerak.x, m.z - p.gerak.z);
    const y = this.mata(p).y + Math.tan(p.terakhir.angguk) * d;
    return y >= m.dasar + m.data.tinggi * TITIK_LEMAH.tinggi && y <= m.dasar + m.data.tinggi * 1.08;
  }

  /** Titik di lantai yang dibidik. Berhenti di monster atau dinding pertama. */
  titikBidik(p: PemainSimulasi, jangkauan: number): Titik3 {
    const mata = this.mata(p);
    const arah = arahPandang(p);
    const batas = this.sim.fisika.sinar(mata, arah, jangkauan) ?? jangkauan;
    const kena = this.monsterDiLintasan(mata, arah, batas, 0.4, p.id)[0];
    if (kena) return { x: kena.m.x, y: 0.3, z: kena.m.z };
    return { x: mata.x + arah.x * batas, y: Math.max(0.1, mata.y + arah.y * batas), z: mata.z + arah.z * batas };
  }

  private monsterDiLintasan(dari: Titik3, arah: Titik3, jauh: number, radius: number, oleh: number): { m: Monster; t: number; di: Titik3 }[] {
    const datar = arah.x * arah.x + arah.z * arah.z;
    const hasil: { m: Monster; t: number; di: Titik3 }[] = [];
    for (const m of this.sim.monster.values()) {
      // Lintah di punggung sendiri tidak menghalangi bidikan.
      if (!this.lawan(oleh, m) || (m.menempel && m.mengikat === oleh)) continue;
      const r = m.data.jariJari + radius;
      const t = datar < 1e-6 ? 0 : Math.min(jauh, Math.max(0, ((m.x - dari.x) * arah.x + (m.z - dari.z) * arah.z) / datar));
      const di = { x: dari.x + arah.x * t, y: dari.y + arah.y * t, z: dari.z + arah.z * t };
      if (Math.hypot(m.x - di.x, m.z - di.z) > r || di.y > m.dasar + m.data.tinggi + radius || di.y < m.dasar - radius) continue;
      hasil.push({ m, t, di });
    }
    return hasil.sort((a, b) => a.t - b.t);
  }
}

export function arahPandang(p: { terakhir: { putar: number; angguk: number } }): Titik3 {
  const { putar, angguk } = p.terakhir;
  const c = Math.cos(angguk);
  return { x: -Math.sin(putar) * c, y: Math.sin(angguk), z: -Math.cos(putar) * c };
}
