import type { JenisSenjata } from './senjata';
import type { Ubahan } from './ubahan';

export const TANDA = ['api', 'es', 'darah', 'cahaya', 'gema', 'bayangan'] as const;
export type Tanda = (typeof TANDA)[number];

/** Tanda yang boleh dimiliki setiap jenis senjata, sesuai perannya. */
export const TANDA_JENIS: Record<JenisSenjata, readonly Tanda[]> = {
  pedang: ['api', 'darah', 'bayangan'],
  busur: ['es', 'cahaya', 'bayangan'],
  mage: ['api', 'es', 'gema'],
  scholar: ['cahaya', 'es', 'bayangan'],
  perisai: ['es', 'darah', 'gema'],
  buku: ['cahaya', 'darah', 'gema'],
  lonceng: ['es', 'gema', 'bayangan'],
};

export const NAMA_TANDA: Record<Tanda, string> = {
  api: 'Api',
  es: 'Es',
  darah: 'Darah',
  cahaya: 'Cahaya',
  gema: 'Gema',
  bayangan: 'Bayangan',
};

export const WARNA_TANDA: Record<Tanda, string> = {
  api: '#E8803A',
  es: '#7CC4E8',
  darah: '#D2473A',
  cahaya: '#F0CE6A',
  gema: '#B08AE0',
  bayangan: '#A9A69E',
};

/** Efek tanda yang bukan sekadar menambah angka. */
export interface DayaTanda {
  /** Setiap serangan membakar musuh. */
  bakar?: boolean;
  /** Musuh yang terbakar meledak saat mati. */
  ledakMati?: { radius: number };
  lambat?: { kuat: number; lama: number };
  /** Musuh yang sedang melambat membeku, sekali setiap `jeda` detik. */
  beku?: { jeda: number };
  /** Radius cahaya di sekitar pemain. */
  terang?: number;
  suaraPalsu?: { jarak: number; jeda: number; lama: number; jangkauan: number };
  /** Serangan dari belakang ke musuh yang belum sadar pasti critical. */
  pastiCritical?: boolean;

  bakarTebasan3?: boolean;
  balasanBelakang?: boolean;
  lambatPanah?: { kuat: number; lama: number };
  cahayaPanah?: { radius: number; lama: number };
  panahPertama?: number;
  radiusLedakan?: number;
  lambatLedakan?: { kuat: number; lama: number };
  rambatLedakan?: { damage: number; jarak: number };
  terangPerisai?: number;
  lambatTanda?: number;
  senyapPerisai?: number;
  radiusPancingan?: number;
  cahayaDoa?: { radius: number; lama: number };
  radiusDoa?: number;
  suaraDoa?: number;
  iramaBertahan?: number;
  radiusIrama?: number;
  langkahIrama?: number;
}

export interface EfekTanda {
  efek: string;
  ubah?: Ubahan;
  daya?: DayaTanda;
}

/** Banyak barang bertanda sama untuk efek kecil dan efek besar. */
export const AMBANG_TANDA = { kecil: 2, besar: 3 };

const LAMBAT_ES = { kuat: 0.1, lama: 2 };

export const EFEK_TANDA: Record<Tanda, { kecil: EfekTanda; besar: EfekTanda }> = {
  api: {
    kecil: { efek: 'Serangan membakar musuh selama 3 detik', daya: { bakar: true } },
    besar: { efek: 'Serangan membakar musuh. Musuh yang terbakar meledak saat mati dan membakar sekitarnya', daya: { bakar: true, ledakMati: { radius: 3.5 } } },
  },
  es: {
    kecil: { efek: 'Serangan memperlambat musuh 10%', daya: { lambat: LAMBAT_ES } },
    besar: { efek: 'Serangan memperlambat musuh 10%. Musuh yang melambat membeku 2 detik, sekali setiap 10 detik', daya: { lambat: LAMBAT_ES, beku: { jeda: 10 } } },
  },
  darah: {
    kecil: { efek: '3% damage kembali menjadi nyawa', ubah: { isap: 0.03 } },
    besar: { efek: '8% damage kembali menjadi nyawa, tetapi nyawa maksimal −10%', ubah: { isap: 0.08, nyawaMaks: -0.1 } },
  },
  cahaya: {
    kecil: { efek: 'Penyembuhan yang diberikan +10%', ubah: { sembuhBeri: 0.1 } },
    besar: { efek: 'Penyembuhan yang diberikan +20%, dan 8 meter di sekitarmu terang', ubah: { sembuhBeri: 0.2 }, daya: { terang: 8 } },
  },
  gema: {
    kecil: { efek: 'Suara langkah −25%', ubah: { langkah: -0.25 } },
    besar: { efek: 'Suara langkah −25%, dan kamu bisa memasang suara palsu sejauh 20 meter setiap 30 detik', ubah: { langkah: -0.25 }, daya: { suaraPalsu: { jarak: 20, jeda: 30, lama: 6, jangkauan: 22 } } },
  },
  bayangan: {
    kecil: { efek: 'Damage dari belakang +10%', ubah: { belakang: 0.1 } },
    besar: { efek: 'Damage dari belakang +20%, dan pasti critical kalau kamu belum terlihat', ubah: { belakang: 0.2 }, daya: { pastiCritical: true } },
  },
};

/** Pengaruh tanda yang menempel di senjata, menurut perannya. Selalu aktif selama senjatanya dipegang. */
export const PENGARUH_TANDA: Record<JenisSenjata, Partial<Record<Tanda, EfekTanda>>> = {
  pedang: {
    api: { efek: 'Tebasan ketiga membakar musuh', daya: { bakarTebasan3: true } },
    darah: { efek: '2% damage tebasan kembali menjadi nyawa', ubah: { isapTebasan: 0.02 } },
    bayangan: { efek: 'Balasan setelah menangkis dihitung sebagai serangan dari belakang', daya: { balasanBelakang: true } },
  },
  busur: {
    es: { efek: 'Panah memperlambat musuh 10% selama 2 detik', daya: { lambatPanah: { kuat: 0.1, lama: 2 } } },
    cahaya: { efek: 'Panah menerangi radius 4 meter selama 10 detik', daya: { cahayaPanah: { radius: 4, lama: 10 } } },
    bayangan: { efek: 'Panah pertama ke musuh yang belum sadar +20% damage', daya: { panahPertama: 0.2 } },
  },
  mage: {
    api: { efek: 'Radius ledakan +20%', daya: { radiusLedakan: 0.2 } },
    es: { efek: 'Ledakan memperlambat musuh 20% selama 3 detik', daya: { lambatLedakan: { kuat: 0.2, lama: 3 } } },
    gema: { efek: 'Ledakan merambat ke satu musuh lain dengan 40% damage', daya: { rambatLedakan: { damage: 0.4, jarak: 10 } } },
  },
  scholar: {
    cahaya: { efek: 'Perisai Sihir menerangi radius 5 meter', daya: { terangPerisai: 5 } },
    es: { efek: 'Musuh yang ditandai bergerak 15% lebih lambat', daya: { lambatTanda: 0.15 } },
    bayangan: { efek: 'Suara teman yang dilindungi perisai −25%', daya: { senyapPerisai: 0.25 } },
  },
  perisai: {
    es: { efek: 'Musuh yang memukul perisai melambat 15% selama 2 detik', ubah: { lambatTahan: 0.15 } },
    darah: { efek: '10% damage yang ditahan kembali ke musuh', ubah: { pantulTahan: 0.1 } },
    gema: { efek: 'Jarak pancingan +25%', daya: { radiusPancingan: 0.25 } },
  },
  buku: {
    cahaya: { efek: 'Penyembuhan menerangi radius 8 meter selama 5 detik', daya: { cahayaDoa: { radius: 8, lama: 5 } } },
    darah: { efek: 'Penyembuhan +20%, tetapi setiap jurus mengurangi 5 nyawamu', ubah: { sembuhBeri: 0.2, bayarJurus: 5 } },
    gema: { efek: 'Jarak penyembuhan +50%, tetapi bunyinya terdengar monster sampai 15 meter', daya: { radiusDoa: 0.5, suaraDoa: 15 } },
  },
  lonceng: {
    es: { efek: 'Irama bertahan mengurangi 20% damage, bukan 15%', daya: { iramaBertahan: 0.2 } },
    gema: { efek: 'Jarak irama +25%', daya: { radiusIrama: 0.25 } },
    bayangan: { efek: 'Suara langkah tim −15% selama irama aktif', daya: { langkahIrama: 0.15 } },
  },
};
