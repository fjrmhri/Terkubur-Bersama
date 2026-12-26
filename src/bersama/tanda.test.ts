import { describe, expect, it } from 'vitest';
import { ARMOR, dataArmor, ID_ARMOR, KELAS_ARMOR } from '../data/armor';
import { GABUNGAN, ID_GABUNGAN, type IdGabungan } from '../data/gabungan';
import { dataKartu, ID_KARTU, type IdKartu } from '../data/kartu';
import { BATAS_BUFF, CRITICAL, TITIK_LEMAH } from '../data/karakter';
import { dataSenjata, EFEK_IRAMA, ID_SENJATA, JENIS_SENJATA, JURUS, type JenisSenjata, type Rarity } from '../data/senjata';
import { PENGARUH_TANDA, TANDA, TANDA_JENIS, type Tanda } from '../data/tanda';
import { WILAYAH, type NomorWilayah } from '../data/wilayah';
import { buatAcak } from './acak';
import { defArmor, durabilityMaks, kurangDariDef } from './armor';
import { batasiCritical, damageAkhir, gabungKurang } from './damage';
import { bawaanKosong, timKosong, type Armor, type Bawaan, type KeadaanTim, type Senjata } from './perlengkapan';
import { buatPeta } from './peta';
import { hitungSifat } from './sifat';
import { gabunganAktif, hitungTanda, tandaAktif } from './tanda';
import { buatArmor, buatSenjata, isiArmor } from './tawaran';

const senjata = (jenis: JenisSenjata, tanda: Tanda): Senjata => ({ n: 1, id: ID_SENJATA.find((id) => dataSenjata(id).jenis === jenis)!, level: 1, rarity: 0, stat: [], tanda });
const armor = (id: Armor['id'], tanda: Tanda, sisa = 40, rarity: Rarity = 0, level = 1): Armor => ({ n: 2, id, level, rarity, tanda, sisa });
const bawa = (isi: Partial<Bawaan>): Bawaan => ({ ...bawaanKosong(), ...isi });
const kartuTanda = (t: Tanda) => ID_KARTU.filter((k) => dataKartu(k).tanda === t);
const tim = (...pemain: Bawaan[]): KeadaanTim => ({ ...timKosong(), pemain: Object.fromEntries(pemain.map((b, i) => [i + 1, b])) });

describe('armor', () => {
  it('ada sepuluh, dan pengurangan damage sesuai kelasnya', () => {
    expect(ID_ARMOR).toHaveLength(10);
    expect(kurangDariDef(KELAS_ARMOR.ringan.def)).toBeCloseTo(0.17, 2);
    expect(kurangDariDef(KELAS_ARMOR.sedang.def)).toBeCloseTo(0.26, 2);
    expect(kurangDariDef(KELAS_ARMOR.berat.def)).toBeCloseTo(0.36, 2);
  });

  it.each(ID_ARMOR)('efek %s hanya hidup dengan senjata yang cocok dan mati saat hancur', (id) => {
    const data = dataArmor(id);
    const [kunci, nilai] = Object.entries(data.ubah)[0] ?? [];
    for (const jenis of JENIS_SENJATA) {
      const tanpa = hitungSifat(bawa({ senjata: senjata(jenis, 'api') }));
      const pakai = hitungSifat(bawa({ senjata: senjata(jenis, 'api'), armor: armor(id, 'darah') }));
      const hancur = hitungSifat(bawa({ senjata: senjata(jenis, 'api'), armor: armor(id, 'darah', 0) }));
      expect(hancur).toEqual(tanpa);
      expect(pakai.kurang).toBeCloseTo(kurangDariDef(defArmor(armor(id, 'darah'))));
      const nama = { tebasan3: 'buffTebasan3', titikLemah: 'buffLemah', cooldown: 'cooldown', tebalPerisai: 'tebalPerisai', biayaTahan: 'biayaTahan', sembuhBeri: 'sembuhBeri', durasiIrama: 'durasiIrama', pulihStamina: 'pulihStamina', langkah: 'langkah' }[kunci ?? ''];
      if (!nama) continue;
      const beda = (pakai[nama as 'cooldown'] as number) - (tanpa[nama as 'cooldown'] as number);
      expect(beda).toBeCloseTo(!data.untuk || data.untuk === jenis ? nilai! : 0);
    }
  });

  it('level menaikkan DEF dan durability 5%, rarity menaikkan efek kedua', () => {
    const dasar = armor('zirahBenteng', 'es');
    expect(defArmor({ ...dasar, level: 3 })).toBeCloseTo(28 * 1.1);
    expect(durabilityMaks({ ...dasar, level: 3 })).toBe(88);
    const biaya = (rarity: Rarity) => 1 - hitungSifat(bawa({ senjata: senjata('perisai', 'es'), armor: armor('zirahBenteng', 'cahaya', 40, rarity) })).biayaTahan;
    expect(biaya(0)).toBeCloseTo(0.2);
    expect(biaya(3)).toBeCloseTo(0.25);
    const sembuh = (rarity: Rarity) => hitungSifat(bawa({ armor: armor('zirahTulang', 'cahaya', 40, rarity) })).sembuhTerima;
    expect(sembuh(3)).toBeCloseTo(0.85);
  });
});

describe('tanda menurut peran', () => {
  it('ada 21 pengaruh, tiga untuk setiap jenis senjata dan sama dengan daftar yang boleh muncul', () => {
    for (const j of JENIS_SENJATA) expect(Object.keys(PENGARUH_TANDA[j]).sort()).toEqual([...TANDA_JENIS[j]].sort());
    expect(JENIS_SENJATA.flatMap((j) => Object.keys(PENGARUH_TANDA[j]))).toHaveLength(21);
  });

  it('senjata dan armor yang muncul tidak pernah bertanda di luar daftarnya', () => {
    const acak = buatAcak(5);
    for (const id of ID_SENJATA) for (let i = 0; i < 60; i++) expect(TANDA_JENIS[dataSenjata(id).jenis]).toContain(buatSenjata(acak, 1, id, 1, 0).tanda);
    for (const id of ID_ARMOR) for (let i = 0; i < 60; i++) {
      const { untuk } = dataArmor(id);
      const { tanda } = buatArmor(acak, 1, id, 1, 0);
      if (untuk) expect(TANDA_JENIS[untuk]).toContain(tanda);
      if (id === 'jubahAbu') expect(tanda).toBe('api');
    }
  });

  it('armor yang cocok dengan senjata di meja lebih sering muncul', () => {
    let cocok = 0;
    let lain = 0;
    for (let i = 0; i < 400; i++) for (const a of isiArmor(buatAcak(i), { senjata: ['pedang', 'buku'] }, 1, 2, 1)) {
      const { untuk } = dataArmor(a.id);
      if (untuk === 'pedang' || untuk === 'buku') cocok++;
      else if (untuk) lain++;
    }
    expect(cocok / 2).toBeGreaterThan((lain / 5) * 2);
  });
});

describe('tanda aktif', () => {
  it('Tongkat Bara, Jubah Abu, dan satu kartu Api menghidupkan efek besar Api', () => {
    const b = bawa({ senjata: { ...senjata('mage', 'api'), id: 'tongkatBara' }, armor: armor('jubahAbu', 'api') });
    expect(tandaAktif(b)).toEqual({ tanda: 'api', besar: false });
    expect(tandaAktif({ ...b, kartu: ['lidahBara'] })).toEqual({ tanda: 'api', besar: true });
    expect(tandaAktif({ ...b, armor: { ...b.armor!, sisa: 0 } })).toBeNull();
  });

  it('hanya satu tanda yang aktif, dan pemain memilih kalau seri', () => {
    const b = bawa({ senjata: senjata('pedang', 'darah'), armor: armor('kulitSerigala', 'es'), kartu: ['tanganAlgojo', 'kulitSalju'] });
    expect(tandaAktif(b)?.tanda).toBe('darah');
    expect(tandaAktif({ ...b, pilihTanda: 'es' })?.tanda).toBe('es');
    expect(tandaAktif({ ...b, pilihTanda: 'gema' })?.tanda).toBe('darah');
    expect(tandaAktif({ ...b, pilihTanda: 'es', kartu: [...b.kartu, 'janjiDarah'] })).toEqual({ tanda: 'darah', besar: true });
  });

  it('kartu tim hanya dihitung untuk pemain yang memilihnya', () => {
    expect(hitungTanda(bawa({}), ['napasBeku']).es).toBe(1);
    expect(hitungTanda(bawa({})).es).toBe(0);
  });
});

describe('gabungan tim', () => {
  const berdua = (a: Tanda, b: Tanda) => tim(bawa({ kartu: kartuTanda(a).slice(0, 2) }), bawa({ kartu: kartuTanda(b).slice(0, 2) }));

  it('ada lima belas, satu untuk setiap pasangan tanda', () => {
    const pasangan = TANDA.flatMap((a, i) => TANDA.slice(i + 1).map((b) => [a, b] as const));
    expect(ID_GABUNGAN).toHaveLength(15);
    for (const [a, b] of pasangan) {
      const id = ID_GABUNGAN.filter((g) => GABUNGAN[g].tanda.every((t) => t === a || t === b));
      expect(id).toHaveLength(1);
      expect(gabunganAktif(berdua(a, b))).toEqual(id);
    }
    expect(gabunganAktif(berdua('api', 'api'))).toEqual([]);
  });

  it('paling banyak dua yang hidup, dan pilihan tim didahulukan', () => {
    const t = tim(...(['api', 'es', 'darah', 'gema'] as const).map((n) => bawa({ kartu: kartuTanda(n).slice(0, 2) })));
    expect(gabunganAktif(t)).toHaveLength(2);
    const pilih: IdGabungan[] = ['jeritanBeku', 'denyutNadi'];
    t.ekspedisi = { wilayah: 1, seed: 1, lapis: 1, jalur: [0], hasil: {}, xp: 0, jiwa: 0, anomali: [], berkatBulan: false, gabungan: pilih, kartuTim: [], tawaran: {}, pilihan: {}, suara: {}, batas: 0, akhir: null };
    expect(gabunganAktif(t)).toEqual(pilih);
  });

  it('pemain solo mendapat satu gabungan dari dua tandanya sendiri', () => {
    const b = bawa({ kartu: [...kartuTanda('api').slice(0, 2), ...kartuTanda('es').slice(0, 2), ...kartuTanda('gema').slice(0, 2)] });
    expect(gabunganAktif(tim(b))).toHaveLength(1);
    expect(gabunganAktif(tim(b, bawa({})))).toEqual([]);
  });
});

describe('batas buff', () => {
  /** Semua keadaan yang menguntungkan sekaligus: dari belakang, titik lemah, elite, tebasan ketiga, ditandai, dan irama terkuat. */
  function periksa(b: Bawaan, kartuTim: readonly IdKartu[], wilayah: NomorWilayah): void {
    const s = hitungSifat(b, { kartuTim, kartuMilik: kartuTim, wilayah });
    const buff = s.buffDamage + s.buffJurus + s.buffSerang + s.buffLemah + s.buffBelakang + s.buffElite + s.buffTebasan3
      + (s.khas.algojo?.damage ?? 0) + (s.daya.panahPertama ?? 0) + 0.25 + 0.1 + JURUS.tandaScholar.damage + (s.khas.iramaSerang ?? EFEK_IRAMA.serang);
    const damage = damageAkhir({ damage: 100, buff, critical: false, titikLemah: false });
    if (damage > 100 * (1 + BATAS_BUFF.damage) + 1e-9) throw new Error(`damage ${damage} dari ${JSON.stringify(b)}`);
    if (batasiCritical(s.critical) > 0.5) throw new Error('critical');
    const kurang = gabungKurang(s.kurang, s.daya.iramaBertahan ?? EFEK_IRAMA.bertahan);
    if (kurang > 0.6 || kurang < 0) throw new Error(`kurang ${kurang} dari ${JSON.stringify(b)}`);
    terkuat.buff = Math.max(terkuat.buff, buff);
    terkuat.critical = Math.max(terkuat.critical, s.critical);
    terkuat.kurang = Math.max(terkuat.kurang, kurang);
  }
  const terkuat = { buff: 0, critical: 0, kurang: 0 };

  it('tidak ada susunan senjata, armor, dan kartu yang melewati ketiga batas', () => {
    const pribadi = ID_KARTU.filter((k) => !dataKartu(k).tim);
    const kartuTim = ID_KARTU.filter((k) => dataKartu(k).tim);
    const susunanKartu: IdKartu[][] = [[], pribadi, ...pribadi.flatMap((a, i) => [[a], ...pribadi.slice(i + 1).map((b) => [a, b])])];
    let banyak = 0;
    for (const id of ID_SENJATA) for (const tanda of TANDA_JENIS[dataSenjata(id).jenis]) {
      const s: Senjata = { n: 1, id, level: 10, rarity: 3, tanda, stat: [{ jenis: 'damage', nilai: 0.12 }, { jenis: 'critical', nilai: 0.1 }, { jenis: 'elite', nilai: 0.15 }] };
      for (const a of ID_ARMOR) for (const tandaArmor of ARMOR[a].kelas === 'berat' || dataArmor(a).untuk === null ? TANDA : [tanda]) {
        for (const kartu of susunanKartu) {
          periksa(bawa({ senjata: s, armor: armor(a, tandaArmor, 40, 3, 10), kartu }), kartuTim, (banyak++ % 5 + 1) as NomorWilayah);
        }
      }
    }
    expect(banyak).toBeGreaterThan(100_000);
    // Batasnya memang tersentuh, jadi yang diuji bukan susunan yang lemah.
    expect(terkuat.buff).toBeGreaterThan(BATAS_BUFF.damage);
    expect(terkuat.critical).toBeGreaterThan(CRITICAL.peluang * 5);
    expect(terkuat.kurang).toBeGreaterThan(0.55);
    expect(TITIK_LEMAH.pengali).toBe(1.5);
  }, 60_000);
});

describe('ciri tetap wilayah', () => {
  it('menguatkan tanda yang disebut dan memberi kerugian ke semua pemain', () => {
    const es = bawa({ kartu: kartuTanda('es').slice(0, 2) });
    expect(hitungSifat(es, { wilayah: 3 }).kaliLambat).toBeCloseTo(1.1);
    expect(hitungSifat(es, { wilayah: 2 }).kaliLambat).toBe(1);
    expect(hitungSifat(bawa({}), { wilayah: 3 }).kaliLambat).toBe(1);
    expect(hitungSifat(bawa({}), { wilayah: 3 }).biayaGerak).toBeCloseTo(1.1);
    expect(hitungSifat(bawa({}), { wilayah: 2 }).suara).toBeCloseTo(1.2);
    expect(hitungSifat(bawa({}), { wilayah: 4 }).sembuhTerima).toBeCloseTo(0.9);
    expect(hitungSifat(bawa({ kartu: kartuTanda('api').slice(0, 2) }), { wilayah: 1 }).kaliBakar).toBeCloseTo(1.1);
    expect(WILAYAH[5].ciri).toBeNull();
  });
});

describe('anomali di peta', () => {
  it('sama untuk seed yang sama, tidak melewati batas wilayah, dan imbalannya sudah dihitung', () => {
    const lihat = new Set<string>();
    for (const w of [1, 2, 3, 4] as const) for (let seed = 1; seed < 120; seed++) {
      const peta = buatPeta(w, seed);
      expect(buatPeta(w, seed)).toEqual(peta);
      for (const s of peta.lapis.flat()) {
        expect(s.anomali.length).toBeLessThanOrEqual(w <= 2 ? 1 : 2);
        if (s.lapis === 1 || ['altar', 'pedagang', 'bos'].includes(s.jenis)) expect(s.anomali).toEqual([]);
        for (const a of s.anomali) lihat.add(`${w}:${a}`);
        if (s.anomali.length) expect(s.hasil.kristal).toBeGreaterThanOrEqual(s.anomali.length);
        expect(s.armor).toBe(s.lapis === 1 || s.jenis === 'zirah' || s.jenis === 'elite');
      }
    }
    const di = (w: number) => [...lihat].filter((k) => k.startsWith(`${w}:`)).length;
    expect([di(1), di(2), di(3), di(4)]).toEqual([2, 4, 6, 8]);
  });
});
