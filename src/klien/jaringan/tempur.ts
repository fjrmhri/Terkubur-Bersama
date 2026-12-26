import { batasiCritical, damageAkhir, damageSenjata, gabungKurang } from '../../bersama/damage';
import { dorong, tinggiMata } from '../../bersama/gerak';
import { selisihSudut, type Monster } from '../../bersama/monster';
import type { Senjata } from '../../bersama/perlengkapan';
import type { Titik } from '../../bersama/ruangan';
import type { Titik3 } from '../../bersama/suara';
import { pakaiStamina, type Aksi } from '../../bersama/tubuh';
import { EFEK_MONSTER } from '../../data/efek';
import { JATUH, STAMINA, TAHAN, TITIK_LEMAH } from '../../data/karakter';
import { DATA_JENIS, dataSenjata, EFEK_IRAMA, IRAMA, JURUS, URUTAN } from '../../data/senjata';
import type { JenisArea, JenisPeluru } from './kejadian';
import type { PemainSimulasi, Simulasi } from './simulasi';

const RADIAN = Math.PI / 180;
const LAMA_BUNYI = 0.35;
const RADIUS_API_LANTAI = 1.6;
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
    p.suaraTempur = p.sisaSuaraTempur > 0 ? Math.max(p.suaraTempur, suara) : suara;
    p.sisaSuaraTempur = LAMA_BUNYI;
    if (a.j === 'serang') {
      this.sim.catat({ j: 'serang', id: p.id, kombo: a.kombo });
      this.serang(p, senjata, a.kombo, a.kuat);
    } else {
      this.sim.catat({ j: 'jurus', id: p.id, jenis: p.sifat.jenis });
      this.jurus(p, senjata, a.irama);
    }
  }

  /** Damage dari monster ke pemain, setelah ditangkis, ditahan, dan diserap perisai. */
  lukai(p: PemainSimulasi, dari: Monster | null, damage: number, berat: boolean, arahX: number, arahZ: number): void {
    if (p.sisaJatuh > 0 || p.gerak.sisaHindar > 0) return;
    const { khas } = p.sifat;
    const depan = selisihSudut(Math.atan2(arahX, arahZ), p.terakhir.putar) <= (TAHAN.sudut / 2) * RADIAN;

    if (dari && depan && p.gerak.sisaTangkis > 0) {
      this.tangkis(p, dari);
      return;
    }

    let tahan = 0;
    if (p.gerak.menahan && depan) {
      tahan = p.sifat.jenis === 'perisai' ? TAHAN.perisai : p.sifat.jenis === 'pedang' ? TAHAN.pedang : TAHAN.lain;
      pakaiStamina(p.gerak, STAMINA.tahan * p.sifat.biayaTahan);
      if (dari && p.sifat.lambatTahan && p.sifat.jenis === 'perisai') dari.lambatkan(p.sifat.lambatTahan, LAMA_LAMBAT_TAHAN);
      if (dari && khas.pantulTahan) this.pukul(null, dari, { damage: damage * khas.pantulTahan, jenis: 'pantul' });
    }
    const teman = tahan ? 0 : this.dilindungiTeman(p, arahX, arahZ);
    const irama = p.irama.bertahan?.kuat ?? 0;
    let sisa = damage * (1 - Math.max(tahan, teman)) * (1 - gabungKurang(irama, p.sifat.kurang));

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
    this.sim.catat({ j: 'luka', id: p.id, hasil: tahan ? 'tahan' : 'kena', berat, jumlah: Math.round(sisa) });
    if (p.nyawa <= 0) this.jatuhkan(p);
  }

  pukul(oleh: PemainSimulasi | null, m: Monster, h: Hantaman): number {
    if (!m.hidup) return 0;
    const s = oleh?.sifat;
    let buff = h.buff ?? 0;
    let critical = false;
    if (oleh && s) {
      buff += s.buffDamage + (oleh.irama.serang?.kuat ?? 0) + m.ditandai;
      buff += h.jenis === 'jurus' || h.jenis === 'balasan' ? s.buffJurus : s.buffSerang;
      if (h.titikLemah) buff += s.buffLemah;
      if (s.buffBelakang && dariBelakang(oleh.gerak, m)) buff += s.buffBelakang;
      if (m.besar) buff += s.buffElite;
      if (s.khas.algojo && m.nyawa < m.nyawaMaks * s.khas.algojo.batasNyawa) buff += s.khas.algojo.damage;
      critical = this.sim.acak() < batasiCritical(s.critical);
    }
    const damage = oleh ? damageAkhir({ damage: h.damage, buff, critical, titikLemah: !!h.titikLemah }) : h.damage;
    m.nyawa -= damage;
    const di = h.di ?? { x: m.x, y: m.data.tinggi * 0.6, z: m.z };
    this.sim.catat({ j: 'kena', m: m.id, oleh: oleh?.id ?? 0, jumlah: Math.round(damage), keras: critical || !!h.titikLemah, ...di });
    if (oleh) m.terluka({ id: oleh.id, x: oleh.gerak.x, z: oleh.gerak.z });
    if (m.nyawa <= 0) this.matikan(m, oleh);
    return damage;
  }

  sembuhkan(p: PemainSimulasi, jumlah: number): number {
    if (p.sisaJatuh > 0) return 0;
    const n = Math.max(0, Math.min(jumlah * p.sifat.sembuhTerima, p.sifat.nyawaMaks - p.nyawa));
    p.nyawa += n;
    return n;
  }

  private jatuhkan(p: PemainSimulasi): void {
    p.nyawa = 0;
    p.perisai = 0;
    p.irama = {};
    p.sisaJatuh = JATUH.lama;
    this.sim.catat({ j: 'jatuh', id: p.id });
  }

  private matikan(m: Monster, oleh: PemainSimulasi | null): void {
    this.sim.monster.delete(m.id);
    this.sim.catat({ j: 'mati', m: m.id, x: m.x, z: m.z });
    if (oleh?.sifat.nyawaBunuh) this.sembuhkan(oleh, oleh.sifat.nyawaBunuh);
    for (const t of this.sim.berdiri) if (t.sifat.nyawaMusuhMati) this.sembuhkan(t, t.sifat.nyawaMusuhMati);
  }

  private tangkis(p: PemainSimulasi, dari: Monster): void {
    const sempurna = DATA_JENIS.pedang.jurus.lama - p.gerak.sisaTangkis <= JURUS.balasan.tangkisSempurna;
    p.gerak.sisaTangkis = 0;
    this.sim.catat({ j: 'luka', id: p.id, hasil: 'tangkis', berat: false, jumlah: 0 });
    if (sempurna && p.sifat.khas.tangkisStamina) p.gerak.stamina = Math.min(p.sifat.staminaMaks, p.gerak.stamina + p.sifat.khas.tangkisStamina);
    const s = this.sim.tim.pemain[p.id]?.senjata;
    if (s) this.pukul(p, dari, { damage: damageSenjata(JURUS.balasan.damage, s.level, s.rarity), jenis: 'balasan' });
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
          const hasil = this.pukul(p, m, { damage, jenis: 'tebas', titikLemah: this.bidikKepala(p, m) });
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
    const { khas } = p.sifat;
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
        const r = JURUS.ledakan.radius;
        this.sim.catat({ j: 'area', jenis: 'ledakan', ...t, r, lama: 0.6 });
        for (const m of this.dalamLingkaran(t, r)) this.pukul(p, m, { damage: JURUS.ledakan.damage * kali, jenis: 'jurus' });
        if (khas.apiLantai) this.nyalakanLantai(p, t, r * 0.7, JURUS.ledakan.damage * kali);
        break;
      }
      case 'scholar': {
        const { nyawa, lama, radius } = JURUS.perisaiSihir;
        for (const t of this.temanDalam(p, radius)) {
          t.perisai = Math.max(t.perisai, nyawa * kali);
          t.sisaPerisai = lama;
          t.pantulPerisai = khas.pantulPerisai ?? 0;
          this.sim.catat({ j: 'area', jenis: 'perisai', x: t.gerak.x, y: t.gerak.y, z: t.gerak.z, r: 1, lama });
        }
        break;
      }
      case 'perisai': {
        const { radius, lama } = JURUS.pancingan;
        for (const m of this.dalamLingkaran(p.gerak, radius)) m.pancing(p.id, lama);
        this.sim.catat({ j: 'area', jenis: 'pancingan', x, y, z, r: radius, lama: 0.8 });
        break;
      }
      case 'buku': {
        const { nyawa, radius } = JURUS.doa;
        for (const t of this.temanDalam(p, radius)) {
          let n = nyawa * kali * p.sifat.sembuhBeri;
          if (khas.sembuhKritis && t.nyawa < t.sifat.nyawaMaks * khas.sembuhKritis.batasNyawa) n *= 1 + khas.sembuhKritis.tambahan;
          this.sim.catat({ j: 'sembuh', id: t.id, jumlah: Math.round(this.sembuhkan(t, n)) });
        }
        this.sim.catat({ j: 'area', jenis: 'doa', x, y, z, r: radius, lama: 1 });
        if (khas.cahayaDoa) this.sim.catat({ j: 'area', jenis: 'cahaya', x, y, z, r: khas.cahayaDoa.radius, lama: khas.cahayaDoa.lama });
        break;
      }
      case 'lonceng': {
        const pilih = IRAMA[irama] ?? 'serang';
        const { lama, radius } = JURUS.irama;
        const kuat = pilih === 'serang' && khas.iramaSerang ? khas.iramaSerang : EFEK_IRAMA[pilih];
        for (const t of this.temanDalam(p, radius)) {
          for (const j of IRAMA) if (t.irama[j]?.oleh === p.id) delete t.irama[j];
          const lalu = t.irama[pilih];
          if (lalu && lalu.kuat > kuat) continue;
          t.irama[pilih] = { sisa: lama * p.sifat.durasiIrama, kuat, pulih: pilih === 'bertahan' ? (khas.iramaPulih ?? 0) : 0, oleh: p.id };
        }
        this.sim.catat({ j: 'area', jenis: 'irama', x, y, z, r: radius, lama: 1 });
        break;
      }
    }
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
    const kena = this.monsterDiLintasan(q, q.arah, batas, q.radius).filter((k) => !q.kena.has(k.m.id));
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
    this.pukul(oleh, m, { damage: q.damage, jenis: 'peluru', titikLemah: di.y >= m.data.tinggi * TITIK_LEMAH.tinggi, di });
    if (q.jenis === 'tanda') {
      this.tandai(m, JURUS.tandaScholar.damage, JURUS.tandaScholar.lama);
      if (khas.tandaMenyebar) {
        for (const t of this.terdekat(m, khas.tandaMenyebar.jarak, khas.tandaMenyebar.target)) this.tandai(t, JURUS.tandaScholar.damage, JURUS.tandaScholar.lama);
      }
    } else if (q.jenis === 'panah' && q.penuh && khas.tandaiPenuh) this.tandai(m, khas.tandaiPenuh.damage, khas.tandaiPenuh.lama);
    if (q.jenis === 'bola' && khas.petir) {
      for (const t of this.terdekat(m, khas.petir.jarak, khas.petir.target)) {
        this.sim.catat({ j: 'petir', dari: [di.x, di.y, di.z], ke: [t.x, t.data.tinggi * 0.6, t.z] });
        this.pukul(oleh, t, { damage: q.damage * khas.petir.damage, jenis: 'peluru' });
      }
    }
  }

  private habis(q: Peluru, di: Titik3): void {
    this.peluru.delete(q.n);
    this.sim.catat({ j: 'habis', n: q.n, x: di.x, y: di.y, z: di.z });
    const oleh = this.sim.pemain.get(q.oleh);
    if (oleh && q.jenis === 'bola' && oleh.sifat.khas.apiLantai) this.nyalakanLantai(oleh, di, RADIUS_API_LANTAI, q.damage);
  }

  private nyalakanLantai(p: PemainSimulasi, di: Titik, r: number, damage: number): void {
    const lama = p.sifat.khas.apiLantai!.lama;
    this.area.push({ jenis: 'api', oleh: p.id, x: di.x, z: di.z, r, sisa: lama, jeda: 0.5, sampaiPukul: 0, damage });
    this.sim.catat({ j: 'area', jenis: 'api', x: di.x, y: 0, z: di.z, r, lama });
  }

  /** Mengembalikan false kalau area sudah habis. */
  private berdenyut(a: Area, dt: number): boolean {
    a.sisa -= dt;
    a.sampaiPukul -= dt;
    if (a.sampaiPukul <= 0) {
      a.sampaiPukul += a.jeda;
      const oleh = this.sim.pemain.get(a.oleh) ?? null;
      for (const m of this.dalamLingkaran(a, a.r)) {
        if (a.jenis === 'api') this.bakar(m, a.damage, a.oleh);
        else this.pukul(oleh, m, { damage: a.damage, jenis: 'jurus' });
      }
    }
    return a.sisa > 0;
  }

  private detakEfek(m: Monster, dt: number): void {
    for (const e of [m.bakar, m.darah]) {
      if (e.sisa <= 0) continue;
      e.sisa -= dt;
      m.nyawa -= e.perDetik * dt;
      if (m.nyawa <= 0) {
        this.matikan(m, this.sim.pemain.get(e.oleh) ?? null);
        return;
      }
    }
  }

  private detakPemain(p: PemainSimulasi, dt: number): void {
    if (p.sifat.nyawaPerDetik) this.sembuhkan(p, p.sifat.nyawaPerDetik * dt);
    if (p.sisaPerisai > 0) p.sisaPerisai -= dt;
    else p.perisai = 0;
    for (const j of IRAMA) {
      const i = p.irama[j];
      if (!i) continue;
      i.sisa -= dt;
      if (i.pulih) this.sembuhkan(p, i.pulih * dt);
      if (i.sisa <= 0) delete p.irama[j];
    }
  }

  bakar(m: Monster, damage: number, oleh: number): void {
    Object.assign(m.bakar, { sisa: EFEK_MONSTER.bakar.lama, perDetik: damage * EFEK_MONSTER.bakar.damagePerDetik, oleh });
  }

  lukaiBerdarah(m: Monster, damage: number, oleh: number): void {
    Object.assign(m.darah, { sisa: EFEK_MONSTER.darah.lama, perDetik: damage * EFEK_MONSTER.darah.damagePerDetik, oleh });
  }

  private tandai(m: Monster, damage: number, lama: number): void {
    m.ditandai = Math.max(m.ditandai, damage);
    m.sisaTanda = lama;
  }

  private mata(p: PemainSimulasi): Titik3 {
    return { x: p.gerak.x, y: p.gerak.y + tinggiMata(p.gerak.jongkok), z: p.gerak.z };
  }

  private dalamAyunan(p: PemainSimulasi, jangkauan: number, sudut: number): Monster[] {
    const mata = this.mata(p);
    return this.dalamLingkaran(p.gerak, jangkauan).filter((m) => {
      const dx = m.x - p.gerak.x;
      const dz = m.z - p.gerak.z;
      const dekat = Math.hypot(dx, dz) < m.data.jariJari + 0.4;
      if (!dekat && selisihSudut(Math.atan2(-dx, -dz), p.terakhir.putar) > (sudut / 2) * RADIAN) return false;
      return !this.sim.fisika.terhalang(mata, { x: m.x, y: m.data.tinggi * 0.7, z: m.z });
    });
  }

  /** Monster yang tepinya masuk ke lingkaran, dari yang terdekat. */
  private dalamLingkaran(t: Titik, r: number): Monster[] {
    return [...this.sim.monster.values()]
      .map((m) => ({ m, d: Math.hypot(m.x - t.x, m.z - t.z) - m.data.jariJari }))
      .filter((k) => k.d <= r)
      .sort((a, b) => a.d - b.d)
      .map((k) => k.m);
  }

  private terdekat(m: Monster, jarak: number, banyak: number): Monster[] {
    return this.dalamLingkaran(m, jarak).filter((t) => t !== m).slice(0, banyak);
  }

  private temanDalam(p: PemainSimulasi, r: number): PemainSimulasi[] {
    return this.sim.berdiri.filter((t) => Math.hypot(t.gerak.x - p.gerak.x, t.gerak.z - p.gerak.z) <= r);
  }

  private bidikKepala(p: PemainSimulasi, m: Monster): boolean {
    const d = Math.hypot(m.x - p.gerak.x, m.z - p.gerak.z);
    const y = this.mata(p).y + Math.tan(p.terakhir.angguk) * d;
    return y >= m.data.tinggi * TITIK_LEMAH.tinggi && y <= m.data.tinggi * 1.08;
  }

  /** Titik di lantai yang dibidik. Berhenti di monster atau dinding pertama. */
  private titikBidik(p: PemainSimulasi, jangkauan: number): Titik3 {
    const mata = this.mata(p);
    const arah = arahPandang(p);
    const batas = this.sim.fisika.sinar(mata, arah, jangkauan) ?? jangkauan;
    const kena = this.monsterDiLintasan(mata, arah, batas, 0.4)[0];
    if (kena) return { x: kena.m.x, y: 0.3, z: kena.m.z };
    return { x: mata.x + arah.x * batas, y: Math.max(0.1, mata.y + arah.y * batas), z: mata.z + arah.z * batas };
  }

  private monsterDiLintasan(dari: Titik3, arah: Titik3, jauh: number, radius: number): { m: Monster; t: number; di: Titik3 }[] {
    const datar = arah.x * arah.x + arah.z * arah.z;
    const hasil: { m: Monster; t: number; di: Titik3 }[] = [];
    for (const m of this.sim.monster.values()) {
      const r = m.data.jariJari + radius;
      const t = datar < 1e-6 ? 0 : Math.min(jauh, Math.max(0, ((m.x - dari.x) * arah.x + (m.z - dari.z) * arah.z) / datar));
      const di = { x: dari.x + arah.x * t, y: dari.y + arah.y * t, z: dari.z + arah.z * t };
      if (Math.hypot(m.x - di.x, m.z - di.z) > r || di.y > m.data.tinggi + radius || di.y < -radius) continue;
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
