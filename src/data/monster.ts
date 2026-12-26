import type { Debuff } from './debuff';
import { DUEL } from './hadiah';

export interface GerakanMonster {
  /** `pukul` mengenai satu sasaran di depan, `seruduk` menerjang lurus. */
  jenis: 'pukul' | 'seruduk';
  damage: number;
  /** Serangan berat mengurangi durability armor lebih banyak dan mendorong pemain. */
  berat: boolean;
  dari: number;
  sampai: number;
  ancang: number;
  /** Lama terjangan. Nol untuk pukulan. */
  lama: number;
  laju: number;
  pulih: number;
  jeda: number;
  /** Debuff untuk pemain yang kena dan tidak menahannya. */
  debuff?: Debuff;
}

export interface DataMonster {
  nama: string;
  wilayah: number;
  kelas: 'kecil' | 'sedang' | 'elite' | 'bos';
  /** Poin dari jatah monster di satu ruangan. */
  poin: number;
  nyawa: number;
  kecepatanPatroli: number;
  kecepatanCuriga: number;
  kecepatanKejar: number;
  buta: boolean;
  jarakPandang: number;
  sudutPandang: number;
  pandangJongkok: number;
  tinggiTelinga: number;
  jariJari: number;
  tinggi: number;
  gerakan: GerakanMonster[];
}

const INDRA = { buta: false, jarakPandang: 12, sudutPandang: 100, pandangJongkok: 0.5 };

export const MONSTER = {
  perayapAkar: {
    nama: 'Perayap Akar', wilayah: 1, kelas: 'kecil', poin: 1, nyawa: 40, ...INDRA,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 3.5,
    tinggiTelinga: 0.4, jariJari: 0.35, tinggi: 0.7,
    gerakan: [{ jenis: 'pukul', damage: 6, berat: false, dari: 0, sampai: 1.5, ancang: 0.4, lama: 0, laju: 0, pulih: 0.35, jeda: 1.3 }],
  },
  rusaTanpaKulit: {
    nama: 'Rusa Tanpa Kulit', wilayah: 1, kelas: 'sedang', poin: 2, nyawa: 130, ...INDRA,
    kecepatanPatroli: 1.3, kecepatanCuriga: 2.4, kecepatanKejar: 3,
    tinggiTelinga: 1.7, jariJari: 0.55, tinggi: 2,
    gerakan: [
      { jenis: 'seruduk', damage: 22, berat: true, dari: 3.5, sampai: 11, ancang: 0.9, lama: 1.5, laju: 8, pulih: 1.3, jeda: 4, debuff: 'berdarah' },
      { jenis: 'pukul', damage: 14, berat: false, dari: 0, sampai: 1.9, ancang: 0.55, lama: 0, laju: 0, pulih: 0.5, jeda: 1.8 },
    ],
  },
  siTelinga: {
    nama: 'Si Telinga', wilayah: 1, kelas: 'elite', poin: 6, nyawa: 420, ...INDRA, buta: true,
    kecepatanPatroli: 1.4, kecepatanCuriga: 2.8, kecepatanKejar: 5,
    tinggiTelinga: 2, jariJari: 0.5, tinggi: 2.4,
    gerakan: [{ jenis: 'pukul', damage: 28, berat: true, dari: 0, sampai: 1.8, ancang: 0.55, lama: 0, laju: 0, pulih: 0.6, jeda: 1.8, debuff: 'tuli' }],
  },
  /** Sasaran latihan di Arena Latihan. */
  boneka: {
    nama: 'Boneka jerami', wilayah: 0, kelas: 'sedang', poin: 0, nyawa: DUEL.nyawaBoneka, ...INDRA,
    kecepatanPatroli: 0, kecepatanCuriga: 0, kecepatanKejar: 0,
    tinggiTelinga: 1.6, jariJari: 0.35, tinggi: 1.9, gerakan: [],
  },
  /** Wakil pemain lawan selama duel. Tidak pernah digambar. */
  lawan: {
    nama: 'Lawan', wilayah: 0, kelas: 'sedang', poin: 0, nyawa: 1, ...INDRA,
    kecepatanPatroli: 0, kecepatanCuriga: 0, kecepatanKejar: 0,
    tinggiTelinga: 1.6, jariJari: 0.3, tinggi: 1.8, gerakan: [],
  },
} as const satisfies Record<string, DataMonster>;

export type IdMonster = keyof typeof MONSTER;
export const ID_MONSTER = Object.keys(MONSTER) as IdMonster[];
export const dataMonster = (id: IdMonster): DataMonster => MONSTER[id];

export const PENGALI_NYAWA_PEMAIN = [1, 1.6, 2.2, 2.8] as const;

/** Lama setiap keadaan dalam detik, berlaku untuk semua monster. */
export const PERILAKU = {
  lamaCuriga: 6,
  lamaHilang: 3,
  lamaMencari: 8,
  jedaDengar: 1,
  lamaSekilas: 0.4,
  jedaPatroli: 1.5,
  jedaPeriksa: 2,
  radiusPeriksa: 3.5,
};
