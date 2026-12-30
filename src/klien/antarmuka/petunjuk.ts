import { adalahHantu, type KeadaanTim } from '../../bersama/perlengkapan';
import type { Objek, Ruangan } from '../../bersama/ruangan';
import { NAMA_BAHAN } from '../../data/bahan';
import type { Potret } from '../jaringan/simulasi';

export interface Petunjuk {
  /** Tombol interaksi hanya ditampilkan kalau memang bisa dipakai sekarang. */
  bisa: boolean;
  teks: string;
  tahan?: boolean;
  /** Kemajuan pekerjaan yang ditahan, 0 sampai 1. */
  kerja?: number;
}

const JARAK_KUMPUL = { gerbang: 8, pintu: 6 };

/** Menjelaskan benda yang sedang dilihat, termasuk alasan kenapa belum bisa dipakai. */
export function buatPetunjuk(o: Objek, tim: KeadaanTim, ruangan: Ruangan, dunia: Potret | null, idSaya: number, nama: (id: number) => string): Petunjuk | null {
  const sudah = !!tim.objek[o.id];
  const penjaga = dunia?.monster.filter((m) => m.bagian === o.bagian).length ?? 0;
  const jauh = (jarak: number) => dunia?.pemain.filter((p) => !p.jatuh && !p.hantu && Math.hypot(p.x - o.x, p.z - o.z) > jarak).map((p) => nama(p.id)) ?? [];
  const tunggu = (siapa: string[]) => ({ bisa: false, teks: `Menunggu ${siapa.join(', ')} mendekat` });

  switch (o.jenis) {
    case 'pintu': {
      if (!sudah) return null;
      if (o.kunci === 'bersih') return { bisa: false, teks: `Terkunci sampai ruangan bersih. Monster tersisa ${penjaga}` };
      if (o.kunci === 'penjaga') {
        const sisa = dunia?.monster.filter((m) => m.bagian === o.bagian - 1).length ?? 0;
        if (sisa) return { bisa: false, teks: `Bersihkan ruangan ini dulu. Monster tersisa ${sisa}` };
        const siapa = jauh(JARAK_KUMPUL.pintu);
        return siapa.length ? tunggu(siapa) : { bisa: true, teks: 'Buka pintu. Pintu menutup lagi setelah semua masuk' };
      }
      if (!tim.pemain[idSaya]?.senjata) return { bisa: false, teks: 'Pilih senjata di meja dulu' };
      if (!tim.siap.includes(idSaya)) return { bisa: true, teks: 'Siap membuka pintu' };
      const belum = Object.keys(tim.pemain).map(Number).filter((id) => !tim.siap.includes(id) && !adalahHantu(tim.pemain[id])).map(nama);
      return { bisa: true, teks: `Batal siap. Menunggu ${belum.join(', ')}` };
    }
    case 'peti':
      if (sudah) return null;
      return penjaga ? { bisa: false, teks: `Peti terkunci. Penjaga tersisa ${penjaga}` } : { bisa: true, teks: 'Buka peti' };
    case 'sumber': {
      if (sudah) return null;
      const kerja = dunia?.pemain.find((p) => p.id === idSaya)?.kerja ?? 0;
      return { bisa: true, tahan: true, teks: `Ambil ${NAMA_BAHAN[o.bahan!]}`, kerja };
    }
    case 'altar': {
      const gugur = Object.values(tim.pemain).filter((b) => b.hantu).map((b) => b.nama);
      return sudah ? null : { bisa: true, teks: gugur.length ? `Berdoa. Nyawa tim pulih, dan ${gugur.join(', ')} hidup kembali` : 'Berdoa. Nyawa seluruh tim pulih' };
    }
    case 'gerbang': {
      if (sudah) return { bisa: false, teks: `Gerbang terkunci. Monster tersisa ${penjaga}` };
      const siapa = jauh(JARAK_KUMPUL.gerbang);
      if (siapa.length) return tunggu(siapa);
      const sisa = ruangan.objek.filter((b) => (b.jenis === 'peti' || b.jenis === 'sumber') && !tim.objek[b.id]).length;
      return { bisa: true, teks: sisa ? `Pergi. Masih ada ${sisa} yang belum diambil` : 'Pergi dari sini' };
    }
    case 'pedagang':
      return { bisa: true, teks: 'Lihat dagangan' };
    default:
      return null;
  }
}
