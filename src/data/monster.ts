export interface DataMonster {
  nama: string;
  kecepatanPatroli: number;
  kecepatanCuriga: number;
  kecepatanKejar: number;
  jarakPandang: number;
  sudutPandang: number;
  pandangJongkok: number;
  tinggiTelinga: number;
  jariJari: number;
  tinggi: number;
  jangkauanPukul: number;
  lamaAncang: number;
  jedaPukul: number;
}

export const SI_TELINGA: DataMonster = {
  nama: 'Si Telinga',
  kecepatanPatroli: 1.4,
  kecepatanCuriga: 2.8,
  kecepatanKejar: 5,
  jarakPandang: 12,
  sudutPandang: 100,
  pandangJongkok: 0.5,
  tinggiTelinga: 2,
  jariJari: 0.5,
  tinggi: 2.4,
  jangkauanPukul: 1.8,
  lamaAncang: 0.45,
  jedaPukul: 1.6,
};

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
