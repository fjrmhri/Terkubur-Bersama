/** Efek pada monster. Efek yang sama tidak menumpuk, hanya mengulang durasinya. */
export const EFEK_MONSTER = {
  bakar: { lama: 3, damagePerDetik: 0.15 },
  darah: { lama: 6, damagePerDetik: 0.1 },
  lambatMaks: 0.4,
  beku: { lama: 2 },
  oleng: { lama: 1, /** Kebal sesaat supaya musuh tidak terkunci terus. */ kebal: 2, kebalBesar: 5 },
  pengaliBos: 0.5,
};
