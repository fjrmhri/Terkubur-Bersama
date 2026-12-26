import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import type { Armor, Bawaan, KeadaanEkspedisi } from '../../bersama/perlengkapan';
import type { Bagian } from '../../bersama/ruangan';
import { batasPandang } from '../../bersama/sifat';
import { ANOMALI, ID_ANOMALI, type IdAnomali } from '../../data/anomali';
import { ID_KARTU, dataKartu, type IdKartu } from '../../data/kartu';
import type { IdMonster } from '../../data/monster';
import type { IdSenjata } from '../../data/senjata';
import type { Tanda } from '../../data/tanda';
import type { NomorWilayah } from '../../data/wilayah';
import { Arena, bawa, senjata } from './arena-uji';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

const kartuTanda = (t: Tanda, banyak: number): IdKartu[] => ID_KARTU.filter((k) => dataKartu(k).tanda === t && !dataKartu(k).tim).slice(0, banyak);
const armor = (id: Armor['id'], sisa: number, tanda: Tanda = 'gema'): Armor => ({ n: 5, id, level: 1, rarity: 0, tanda, sisa });
const jenis = (a: { j: string }[], j: string) => a.filter((k) => k.j === j);

const PERSENJATAAN: Bagian = { jenis: 'persenjataan', nama: 'Ruang Persenjataan', x: 0, z: 30, lebar: 10, dalam: 10, masuk: { x: 0, z: 25 }, jaga: [] } as unknown as Bagian;

/** Arena yang dianggap sebagai sebuah dungeon dengan anomali tertentu. */
function dungeon(anomali: IdAnomali[], bawaan: Partial<Bawaan> = {}, monster: [IdMonster, number, number][] = [], wilayah: NomorWilayah = 5, pakai: IdSenjata = 'janjiAlgojo'): Arena {
  const a = new Arena({ 1: { pakai, bawaan: structuredClone(bawaan) } }, monster, { bagian: [PERSENJATAAN] });
  aturDungeon(a, anomali, wilayah);
  return a;
}

function aturDungeon(a: Arena, anomali: IdAnomali[], wilayah: NomorWilayah = 5): void {
  const e: KeadaanEkspedisi = {
    wilayah, seed: 1, lapis: 1, jalur: [0], hasil: {}, xp: 0, jiwa: 0, anomali, berkatBulan: false, gabungan: [], kartuTim: [], tawaran: {}, pilihan: {}, suara: {}, batas: 0, akhir: null,
  };
  Object.assign(a.sim.tim, { babak: 'dungeon', ekspedisi: e });
  a.sim.hitungSemua();
}

describe('armor saat bertarung', () => {
  it('serangan biasa mengurangi durability 1, serangan berat 3, dan DEF mengurangi damage', () => {
    const a = new Arena({ 1: { bawaan: { armor: armor('zirahTulang', 80) } } }, [['perayapAkar', 0, -3]]);
    const p = a.sim.pemain.get(1)!;
    const m = a.sim.monster.get(1)!;
    a.sim.tempur.lukai(p, m, 20, false, 0, 1);
    expect(a.sim.tim.pemain[1]!.armor!.sisa).toBe(79);
    expect(p.nyawa).toBeCloseTo(100 - 20 * (1 - 34 / 84));
    a.sim.tempur.lukai(p, m, 20, true, 0, 1);
    expect(a.sim.tim.pemain[1]!.armor!.sisa).toBe(76);
  });

  it('armor hancur menghapus DEF, efek kedua, dan tandanya, lalu memberi tahu semua pemain', () => {
    const a = new Arena({ 1: { pakai: 'janjiAlgojo', bawaan: { armor: armor('zirahAlgojo', 2, 'api') } } }, [['perayapAkar', 0, -3]]);
    const p = a.sim.pemain.get(1)!;
    expect(p.sifat.buffTebasan3).toBeCloseTo(0.2);
    expect(p.sifat.tanda?.tanda).toBe('api');
    const versi = a.sim.tim.versi;
    a.sim.tempur.lukai(p, a.sim.monster.get(1)!, 5, true, 0, 1);
    expect(p.sifat).toMatchObject({ buffTebasan3: 0, kurang: 0, def: 0, tanda: null, kecepatan: 1 });
    expect(a.sim.tim.versi).toBe(versi + 1);
    expect(jenis(a.sim.ambilKejadian(), 'armorHancur')).toHaveLength(1);
  });

  it('serangan yang ditahan tidak mengurangi durability', () => {
    const a = new Arena({ 1: { pakai: 'gerbangBesi', bawaan: { armor: armor('zirahBenteng', 80) } } }, [['perayapAkar', 0, -3]]);
    a.jalan(0.2, { 1: { tahan: true } });
    a.sim.tempur.lukai(a.sim.pemain.get(1)!, a.sim.monster.get(1)!, 10, false, 0, 1);
    expect(a.sim.tim.pemain[1]!.armor!.sisa).toBe(80);
  });

  it('host baru melanjutkan sisa durability dan debuff dari potret terakhir', () => {
    const a = new Arena({ 1: { bawaan: { armor: armor('kulitSerigala', 60) } } }, [['perayapAkar', 0, -3]]);
    const tim = structuredClone(a.sim.tim);
    a.sim.tempur.lukai(a.sim.pemain.get(1)!, a.sim.monster.get(1)!, 5, true, 0, 1, 'berdarah');
    const potret = bacaPotret(tulisPotret(a.sim.potret()))!;
    const baru = new Simulasi(a.sim.ruangan, new Fisika(a.sim.ruangan), { potret, tim });
    expect(baru.tim.pemain[1]!.armor!.sisa).toBe(57);
    expect(baru.pemain.get(1)!.debuff.berdarah).toBeGreaterThan(0);
  });
});

describe('efek tanda', () => {
  const pasang = (tanda: Tanda, banyak: number, monster: [IdMonster, number, number][] = [['siTelinga', 0, -2]]) =>
    new Arena({ 1: { bawaan: { senjata: senjata('janjiAlgojo', tanda), kartu: kartuTanda(tanda, banyak - 1) } } }, monster);

  it('Api membakar, dan tiga tanda membuat musuh meledak saat mati', () => {
    const kecil = pasang('api', 2);
    kecil.jalan(0.1, { 1: { serang: true } });
    expect(kecil.sim.monster.get(1)!.bakar.sisa).toBeGreaterThan(2.5);
    const besar = pasang('api', 3, [['perayapAkar', 0, -1.6], ['siTelinga', 0, -4.4]]);
    besar.sim.monster.get(1)!.nyawa = 1;
    besar.jalan(0.1, { 1: { serang: true } });
    expect(besar.sim.monster.has(1)).toBe(false);
    expect(besar.sim.monster.get(2)!.bakar.sisa).toBeGreaterThan(2.5);
  });

  it('Es memperlambat, dan tiga tanda membekukan sekali setiap 10 detik', () => {
    const a = pasang('es', 2);
    const p = a.sim.pemain.get(1)!;
    a.jalan(0.1, { 1: { serang: true } });
    expect(a.sim.monster.get(1)!.lambat).toBeCloseTo(0.1);
    const pukul = () => a.sim.tempur.pukul(p, a.sim.monster.get(1)!, { damage: 5, jenis: 'tebas' });
    pukul();
    expect(a.sim.monster.get(1)!.sisaBeku).toBe(0);
    a.sim.aturBawaan(1, bawa({ senjata: senjata('janjiAlgojo', 'es'), armor: armor('zirahTulang', 80, 'es'), kartu: kartuTanda('es', 1) }));
    expect(p.sifat.tanda).toEqual({ tanda: 'es', besar: true });
    pukul();
    expect(a.sim.monster.get(1)!.sisaBeku).toBe(2);
    a.jalan(2.2);
    pukul();
    pukul();
    expect(a.sim.monster.get(1)!.sisaBeku).toBe(0);
    a.jalan(8);
    p.nyawa = 100;
    pukul();
    pukul();
    expect(a.sim.monster.get(1)!.sisaBeku).toBe(2);
  });

  it('Darah mengembalikan sebagian damage menjadi nyawa', () => {
    const a = pasang('darah', 2);
    a.sim.pemain.get(1)!.nyawa = 40;
    const damage = jenis(a.jalan(0.1, { 1: { serang: true } }), 'kena').reduce((n, k) => n + (k as unknown as { jumlah: number }).jumlah, 0);
    expect(a.sim.pemain.get(1)!.nyawa).toBeCloseTo(40 + damage * 0.05, 0);
  });

  it('Bayangan pasti critical dari belakang ke musuh yang belum sadar', () => {
    const a = pasang('bayangan', 3, [['perayapAkar', 0, -2]]);
    const m = a.sim.monster.get(1)!;
    m.arah = 0;
    const [k] = jenis(a.jalan(0.1, { 1: { serang: true } }), 'kena') as unknown as { keras: boolean }[];
    expect(k!.keras).toBe(true);
  });

  it('Gema memasang suara palsu yang didatangi monster, sekali setiap 30 detik', () => {
    const a = new Arena({ 1: { bawaan: { senjata: senjata('tongkatBara', 'gema'), kartu: kartuTanda('gema', 2) } } }, [['siTelinga', 14, -14]]);
    a.jalan(0.1, { 1: { putar: 0, angguk: -0.12 } });
    a.sim.aksi(1, { a: 'palsu' });
    a.sim.aksi(1, { a: 'palsu' });
    const k = a.jalan(3);
    expect(k.filter((n) => n.j === 'area' && n.jenis === 'umpan')).toHaveLength(1);
    expect(a.sim.pemain.get(1)!.jedaPalsu).toBeGreaterThan(20);
    const m = a.sim.monster.get(1)!;
    expect(Math.hypot(m.x, m.z + 14)).toBeLessThan(8);
  });
});

describe('gabungan tim', () => {
  const duo = (a: Tanda, b: Tanda, monster: [IdMonster, number, number][], senjataSatu: IdSenjata = 'janjiAlgojo') =>
    new Arena({
      1: { bawaan: { senjata: senjata(senjataSatu, a), kartu: kartuTanda(a, 2) } },
      2: { di: [1, 3], bawaan: { senjata: senjata('kitabLilin', b), kartu: kartuTanda(b, 2) } },
    }, monster);

  it('Api dan Darah: musuh yang mati terbakar memulihkan 3 nyawa untuk tim', () => {
    const a = duo('api', 'darah', [['perayapAkar', 0, -1.6]]);
    for (const p of a.sim.pemain.values()) p.nyawa = 50;
    a.sim.monster.get(1)!.nyawa = 1;
    a.jalan(0.1, { 1: { serang: true } });
    expect(a.sim.pemain.get(2)!.nyawa).toBeCloseTo(53, 0);
  });

  it('Api dan Es: musuh beku yang terbakar menyembunyikan tim, dan monster berhenti melihatnya', () => {
    const a = duo('api', 'es', [['perayapAkar', 0, -2], ['rusaTanpaKulit', 0, -7]]);
    a.sim.monster.get(1)!.bekukan();
    a.jalan(0.1, { 1: { serang: true } });
    expect(a.sim.potret().pemain.every((p) => p.sembunyi)).toBe(true);
    const m = a.sim.monster.get(2)!;
    m.arah = Math.PI;
    a.jalan(1.5);
    expect(m.keadaan).not.toBe('mengejar');
  });

  it('Es dan Darah: bola nyawa muncul dari musuh yang mati beku dan diambil pemain yang terluka', () => {
    const a = duo('es', 'darah', [['perayapAkar', 0, -1.8]]);
    const m = a.sim.monster.get(1)!;
    m.bekukan();
    m.nyawa = 1;
    a.sim.pemain.get(1)!.nyawa = 50;
    const k = a.jalan(0.2, { 1: { serang: true } });
    expect(jenis(k, 'bola')).toHaveLength(1);
    const lagi = a.jalan(0.6, { 1: { maju: 1 } });
    expect(jenis(lagi, 'bolaHabis')).toHaveLength(1);
    expect(a.sim.pemain.get(1)!.nyawa).toBeCloseTo(55, 0);
  });

  it('Cahaya dengan Es, Darah, dan Bayangan mengubah penyembuhan', () => {
    const doa = (lain: Tanda) => {
      const a = duo('cahaya', lain, [], 'kitabLilin');
      a.jalan(1.2, { 1: { jurus: true } });
      return a.sim.pemain.get(2)!;
    };
    expect(doa('es').perisai).toBeCloseTo(10, 0);
    expect(doa('darah').perisai).toBeGreaterThan(15);
    expect(doa('bayangan').sisaSembunyi).toBeGreaterThan(0.5);
    expect(doa('cahaya').perisai).toBe(0);
  });

  it('Cahaya dan Gema: penyembuhan menjangkau teman yang jauh dengan setengah kekuatan', () => {
    const a = new Arena({
      1: { bawaan: { senjata: senjata('kitabLilin', 'cahaya'), kartu: kartuTanda('cahaya', 2) } },
      2: { di: [0, 15], bawaan: { senjata: senjata('tongkatBara', 'gema'), kartu: kartuTanda('gema', 2) } },
    });
    a.sim.pemain.get(2)!.nyawa = 10;
    a.jalan(1.2, { 1: { jurus: true } });
    expect(a.sim.pemain.get(2)!.nyawa).toBeGreaterThan(20);
    expect(a.sim.pemain.get(2)!.nyawa).toBeLessThan(45);
  });

  it('Es dan Gema: teriakan memperlambat musuh dalam 5 meter', () => {
    const a = duo('es', 'gema', [['siTelinga', 0, -4], ['siTelinga', 0, -12]]);
    a.jalan(0.1, { 1: { volume: 4 } });
    expect(a.sim.monster.get(1)!.lambat).toBeCloseTo(0.3);
    expect(a.sim.monster.get(2)!.lambat).toBe(0);
  });
});

describe('debuff', () => {
  it('Berdarah dan Racun mengurangi nyawa selama waktunya', () => {
    const a = new Arena({ 1: {} });
    const p = a.sim.pemain.get(1)!;
    a.sim.pengaruh.beriDebuff(p, 'berdarah');
    a.jalan(7);
    expect(p.nyawa).toBeCloseTo(88, 0);
    a.sim.pengaruh.beriDebuff(p, 'racun');
    a.jalan(13);
    expect(p.nyawa).toBeCloseTo(76, 0);
  });

  it('Membeku memperlambat gerak, Terkutuk mengurangi penyembuhan, dan Kitab Ratapan menghapusnya', () => {
    const a = new Arena({ 1: { bawaan: { senjata: senjata('kitabRatapan', 'cahaya') } } });
    const p = a.sim.pemain.get(1)!;
    a.sim.pengaruh.beriDebuff(p, 'membeku');
    expect(a.sim.potret().pemain[0]!.cepat).toBeCloseTo(0.75);
    a.sim.pengaruh.beriDebuff(p, 'terkutuk');
    p.nyawa = 10;
    expect(a.sim.tempur.sembuhkan(p, 20)).toBeCloseTo(15);
    a.jalan(1.2, { 1: { jurus: true } });
    expect(p.debuff.terkutuk).toBeUndefined();
  });

  it('serudukan rusa membuat berdarah, tetapi tidak kalau ditahan', () => {
    const kena = (tahan: boolean) => {
      const a = new Arena({ 1: { pakai: 'gerbangBesi' } }, [['rusaTanpaKulit', 0, -3]]);
      a.jalan(0.2, { 1: { tahan } });
      a.sim.tempur.lukai(a.sim.pemain.get(1)!, a.sim.monster.get(1)!, 5, true, 0, 1, 'berdarah');
      return a.sim.pemain.get(1)!.debuff.berdarah;
    };
    expect(kena(false)).toBeGreaterThan(0);
    expect(kena(true)).toBeUndefined();
  });
});

describe('anomali dan penangkalnya', () => {
  const banding = <T>(anomali: IdAnomali, ukur: (a: Arena) => T, bawaan: Partial<Bawaan> = {}, monster: [IdMonster, number, number][] = [], ) => ({
    biasa: ukur(dungeon([], bawaan, monster)),
    tanpa: ukur(dungeon([anomali], bawaan, monster)),
    dengan: ukur(dungeon([anomali], { ...bawaan, penangkal: ANOMALI[anomali].penangkal ? [ANOMALI[anomali].penangkal] : [] }, monster)),
  });

  it('Gelap Total: 3 meter, atau 10 meter dengan obor', () => {
    expect(banding('gelapTotal', (a) => batasPandang(a.sim.tim, 1))).toEqual({ biasa: null, tanpa: 3, dengan: 10 });
  });

  it('Kabut Racun: 1 nyawa setiap 3 detik di luar Ruang Persenjataan', () => {
    const h = banding('kabutRacun', (a) => { a.jalan(9.2); return Math.round(a.sim.pemain.get(1)!.nyawa); });
    expect(h).toEqual({ biasa: 100, tanpa: 97, dengan: 100 });
    const aman = dungeon(['kabutRacun']);
    Object.assign(aman.sim.pemain.get(1)!.gerak, { x: 0, z: 30 });
    aman.jalan(9.2);
    expect(aman.sim.pemain.get(1)!.nyawa).toBe(100);
  });

  it('Rawa Darah: gerak lebih lambat, dan jejaknya diikuti monster', () => {
    const jauh = banding('rawaDarah', (a) => { a.jalan(2, { 1: { samping: 1 } }); return a.sim.pemain.get(1)!.gerak.x; });
    expect(jauh.tanpa).toBeCloseTo(jauh.biasa * 0.8, 0);
    expect(jauh.dengan).toBeCloseTo(jauh.biasa, 1);
    // Monster buta dan pemain yang jongkok: hanya jejak yang bisa membawanya mendekat.
    const ikut = banding('rawaDarah', (a) => {
      a.jalan(7, { 1: { samping: 1, jongkok: true } });
      return a.sim.monster.get(1)!.x > 3;
    }, {}, [['siTelinga', 0, 3.5]]);
    expect(ikut).toEqual({ biasa: false, tanpa: true, dengan: false });
  });

  it('Dinding Bertelinga: voice terdengar dua kali lebih jauh, langkah tidak berubah', () => {
    const suara = banding('dindingBertelinga', (a) => { a.jalan(0.3, { 1: { volume: 1 } }); return Math.round(a.sim.pemain.get(1)!.jarakSuara); });
    expect(suara).toEqual({ biasa: 10, tanpa: 20, dengan: 10 });
    const langkah = banding('dindingBertelinga', (a) => { a.jalan(0.3, { 1: { maju: 1 } }); return a.sim.pemain.get(1)!.jarakSuara; });
    expect(langkah.tanpa).toBe(langkah.biasa);
  });

  it('Karat: armor aus dua kali lebih cepat', () => {
    const sisa = banding('karat', (a) => {
      a.sim.tempur.lukai(a.sim.pemain.get(1)!, null, 5, true, 0, 1);
      return a.sim.tim.pemain[1]!.armor!.sisa;
    }, { armor: armor('kulitSerigala', 60) });
    expect(sisa).toEqual({ biasa: 57, tanpa: 54, dengan: 57 });
  });

  it('Beku: stamina pulih setengah kecepatan', () => {
    const pulih = banding('beku', (a) => {
      Object.assign(a.sim.pemain.get(1)!.gerak, { stamina: 20, jedaStamina: 0 });
      a.jalan(2);
      return a.sim.pemain.get(1)!.gerak.stamina - 20;
    });
    expect(pulih.tanpa).toBeCloseTo(pulih.biasa / 2, 0);
    expect(pulih.dengan).toBeCloseTo(pulih.biasa, 1);
  });

  it('Bulan Darah: nyawa dan damage monster naik 20%', () => {
    const luka = (anomali: IdAnomali[]) => {
      const a = dungeon(anomali, {}, [['perayapAkar', 0, -1.2]]);
      a.sim.monster.get(1)!.arah = Math.PI;
      a.jalan(1.6);
      return 100 - a.sim.pemain.get(1)!.nyawa;
    };
    expect(luka([])).toBeGreaterThan(0);
    expect(luka(['bulanDarah'])).toBeCloseTo(luka([]) * 1.2);
    expect(dungeon(['bulanDarah']).sim.pengaliNyawa).toBeCloseTo(1.2);
  });

  it('penangkal dipakai dari slot bekal, hanya untuk anomali yang ada', () => {
    const a = dungeon(['kabutRacun'], { bekal: ['obor', 'masker', null, null, null, null] });
    a.sim.aksi(1, { a: 'bekal', slot: 0 });
    a.sim.aksi(1, { a: 'bekal', slot: 1 });
    a.sim.aksi(1, { a: 'bekal', slot: 5 });
    a.sim.aksi(1, { a: 'bekal', slot: -1 });
    expect(a.sim.tim.pemain[1]).toMatchObject({ bekal: ['obor', null, null, null, null, null], penangkal: ['masker'] });
  });

  it('semua anomali kecuali Bulan Darah punya penangkal', () => {
    expect(ID_ANOMALI).toHaveLength(8);
    expect(ID_ANOMALI.filter((a) => !ANOMALI[a].penangkal)).toEqual(['bulanDarah']);
  });
});

describe('ciri Hutan Bangkai', () => {
  it('api pada musuh menjalar ke pemain yang terlalu dekat, hanya di wilayah 1', () => {
    const luka = (wilayah: NomorWilayah) => {
      const a = dungeon([], {}, [['siTelinga', 0, -1.2]], wilayah);
      a.sim.monster.get(1)!.bekukan();
      a.sim.tempur.bakar(a.sim.monster.get(1)!, 10, 1);
      a.jalan(1);
      return 100 - a.sim.pemain.get(1)!.nyawa;
    };
    expect(luka(1)).toBeCloseTo(2, 0);
    expect(luka(5)).toBe(0);
  });
});

describe('pengaruh tanda di senjata', () => {
  const dengan = (id: IdSenjata, tanda: Tanda, monster: [IdMonster, number, number][] = [['siTelinga', 0, -2]], teman = false) =>
    new Arena(teman ? { 1: { bawaan: { senjata: senjata(id, tanda) } }, 2: { di: [1, 3] } } : { 1: { bawaan: { senjata: senjata(id, tanda) } } }, monster);

  it('pedang Api membakar di tebasan ketiga, dan pedang Darah menyedot nyawa', () => {
    const api = dengan('janjiAlgojo', 'api');
    const m = api.sim.monster.get(1)!;
    Object.assign(m, { sisaBeku: 9 });
    api.jalan(0.9, { 1: { serang: true } });
    expect(m.bakar.sisa).toBe(0);
    api.jalan(0.6, { 1: { serang: true } });
    expect(m.bakar.sisa).toBeGreaterThan(0);
    const darah = dengan('janjiAlgojo', 'darah');
    expect(darah.sim.pemain.get(1)!.sifat.isapTebasan).toBeCloseTo(0.02);
  });

  it('balasan pedang Bayangan dihitung dari belakang', () => {
    const luka = (kartu: IdKartu[], tanda: Tanda) => {
      const a = new Arena({ 1: { bawaan: { senjata: senjata('janjiAlgojo', tanda), kartu } } }, [['siTelinga', 0, -2]]);
      a.sim.monster.get(1)!.arah = Math.PI;
      a.jalan(0.05, { 1: { jurus: true } });
      a.sim.tempur.lukai(a.sim.pemain.get(1)!, a.sim.monster.get(1)!, 5, false, 0, 1);
      return 420 - a.nyawa(1);
    };
    expect(luka(kartuTanda('bayangan', 1), 'bayangan')).toBeCloseTo(luka([], 'bayangan') * 1.1);
  });

  it('busur Es memperlambat, dan busur Cahaya menerangi tempat panahnya jatuh', () => {
    const tembak = (tanda: Tanda) => {
      const a = dengan('mataPemburu', tanda, [['siTelinga', 0, -8]]);
      const k = [...a.jalan(1.2, { 1: { serang: true } }), ...a.jalan(0.5)];
      return { k, m: a.sim.monster.get(1)! };
    };
    expect(tembak('es').m.lambat).toBeCloseTo(0.1);
    expect(tembak('cahaya').k.some((n) => n.j === 'area' && n.jenis === 'cahaya' && n.r === 4)).toBe(true);
  });

  it('ledakan mage: Api lebih luas, Es memperlambat, dan Gema merambat ke satu musuh lain', () => {
    const ledak = (tanda: Tanda) => {
      const a = dengan('tongkatBara', tanda, [['siTelinga', 0, -7], ['siTelinga', 7, -7], ['siTelinga', 9, -7]]);
      const k = a.jalan(1.6, { 1: { jurus: true } });
      return { a, r: (k.find((n) => n.j === 'area' && n.jenis === 'ledakan') as unknown as { r: number }).r };
    };
    expect(ledak('api').r).toBeCloseTo(ledak('es').r * 1.2);
    expect(ledak('es').a.sim.monster.get(1)!.lambat).toBeCloseTo(0.2);
    const gema = ledak('gema').a;
    expect(420 - gema.nyawa(2)).toBeCloseTo(75 * 0.4, 0);
    expect(gema.nyawa(3)).toBe(420);
  });

  it('perisai sihir scholar: Cahaya menerangi dan Bayangan meredam suara teman', () => {
    const lindung = (tanda: Tanda) => {
      const a = dengan('tongkatNaskah', tanda, [], true);
      a.jalan(1.2, { 1: { jurus: true } });
      a.jalan(0.3, { 2: { maju: 1 } });
      return a.sim.potret().pemain.find((p) => p.id === 2)!;
    };
    expect(lindung('cahaya').terang).toBe(5);
    expect(lindung('bayangan').jarakSuara).toBeCloseTo(lindung('es').jarakSuara * 0.75);
  });

  it('perisai: Es memperlambat pemukul, Darah mengembalikan 10%, dan Gema memancing lebih jauh', () => {
    const tahan = (tanda: Tanda) => {
      const a = dengan('gerbangBesi', tanda, [['siTelinga', 0, -2], ['siTelinga', 0, 12]]);
      a.jalan(0.2, { 1: { tahan: true } });
      const lama = a.nyawa(1);
      a.sim.tempur.lukai(a.sim.pemain.get(1)!, a.sim.monster.get(1)!, 100, false, 0, 1);
      return { lambat: a.sim.monster.get(1)!.lambat, balik: lama - a.nyawa(1) };
    };
    expect(tahan('es').lambat).toBeCloseTo(0.15);
    expect(tahan('darah').balik).toBeGreaterThan(5);
    expect(tahan('darah').balik).toBeLessThanOrEqual(10);
    expect(tahan('gema').balik).toBe(0);
    const pancing = (tanda: Tanda) => {
      const a = dengan('gerbangBesi', tanda, [['rusaTanpaKulit', 0, 12]]);
      a.sim.monster.get(1)!.arah = Math.PI;
      a.jalan(1, { 1: { jurus: true } });
      return a.sim.monster.get(1)!.keadaan === 'mengejar';
    };
    expect(pancing('es')).toBe(false);
    expect(pancing('gema')).toBe(true);
  });

  it('buku: Darah menyembuhkan lebih banyak dengan bayaran nyawa, Gema lebih jauh tetapi berisik', () => {
    const doa = (tanda: Tanda, z = 6) => {
      const a = new Arena({ 1: { bawaan: { senjata: senjata('kitabRatapan', tanda) } }, 2: { di: [0, z] } });
      a.sim.pemain.get(2)!.nyawa = 10;
      let suara = 0;
      for (let i = 0; i < 24; i++) {
        a.jalan(0.05, { 1: { jurus: true } });
        suara = Math.max(suara, a.sim.pemain.get(1)!.jarakSuara);
      }
      return { teman: a.sim.pemain.get(2)!.nyawa - 10, saya: a.sim.pemain.get(1)!.nyawa, suara };
    };
    const cahaya = doa('cahaya');
    expect(doa('darah').teman).toBeCloseTo(cahaya.teman * 1.2, 0);
    expect(cahaya.suara).toBe(8);
    expect(doa('gema')).toMatchObject({ suara: 15 });
    expect(doa('cahaya', 11).teman).toBe(0);
    expect(doa('gema', 11).teman).toBeGreaterThan(20);
  });

  it('bell tree: Es menahan lebih kuat, Gema lebih jauh, dan Bayangan meredam langkah tim', () => {
    const irama = (tanda: Tanda, pilih: number, z = 4) => {
      const a = new Arena({ 1: { bawaan: { senjata: senjata('pohonBisu', tanda) } }, 2: { di: [0, z] } });
      a.jalan(1.2, { 1: { jurus: true, irama: pilih } });
      a.jalan(0.6, { 2: { maju: 1 } });
      return a.sim.pemain.get(2)!;
    };
    expect(irama('es', 1).irama.bertahan!.kuat).toBeCloseTo(0.2);
    expect(irama('bayangan', 1).irama.bertahan!.kuat).toBeCloseTo(0.15);
    expect(irama('bayangan', 1).jarakSuara).toBeCloseTo(irama('es', 1).jarakSuara * 0.85);
    expect(irama('es', 1, 14).irama.bertahan).toBeUndefined();
    expect(irama('gema', 1, 14).irama.bertahan).toBeDefined();
  });
});

describe('batas buff di simulasi', () => {
  it('susunan terkuat tetap memukul paling banyak 1,5 kali dan menerima paling sedikit 40% damage', () => {
    const semua = ID_KARTU.filter((k) => !dataKartu(k).tim);
    const kuat: Partial<Bawaan> = {
      senjata: { ...senjata('janjiAlgojo', 'bayangan'), stat: [{ jenis: 'damage', nilai: 0.12 }, { jenis: 'elite', nilai: 0.15 }] },
      armor: { ...armor('zirahTulang', 80), level: 10, rarity: 3 }, kartu: semua,
    };
    const damage = (bawaan: Partial<Bawaan>) => {
      const a = new Arena({ 1: { bawaan } }, [['siTelinga', 0, -2]]);
      const p = a.sim.pemain.get(1)!;
      // Musuh sudah sadar, jadi critical pasti dari Bayangan tidak berlaku.
      a.sim.monster.get(1)!.keadaan = 'mengejar';
      p.irama = { serang: { sisa: 9, kuat: 0.2, pulih: 0, langkah: 0, oleh: 1 }, bertahan: { sisa: 9, kuat: 0.2, pulih: 0, langkah: 0, oleh: 1 } };
      const hasil = a.sim.tempur.pukul(p, a.sim.monster.get(1)!, { damage: 10, jenis: 'tebas', tebasan3: true, belakang: true });
      p.nyawa = 80;
      a.sim.tempur.lukai(p, null, 50, false, 0, 1);
      return { hasil, diterima: 80 - p.nyawa };
    };
    const h = damage(kuat);
    expect(h.hasil).toBeCloseTo(15);
    expect(h.diterima).toBeGreaterThanOrEqual(20 - 1e-6);
  });
});
