import { adalahHantu, type KeadaanTim } from '../../bersama/perlengkapan';
import { masihBersiap } from '../../bersama/tempat';
import type { Ruangan } from '../../bersama/ruangan';
import { adalahBos } from '../../data/bos';
import { namaKode, type NamaTombol } from '../../data/kontrol';
import { ID_PETUNJUK, JEDA_PETUNJUK, LAMA_PETUNJUK, TEKS_PETUNJUK, tombolDiTeks, type IdPetunjuk } from '../../data/petunjuk-baru';
import type { Potret } from '../jaringan/simulasi';
import { el } from './unsur';

const DEKAT_MONSTER = 20;
const DEKAT_TELINGA = 26;

/** Petunjuk singkat untuk pemain baru. Setiap petunjuk muncul sekali di browser ini. */
export class PetunjukBaru {
  readonly unsur = el('aside', { class: 'petunjuk-baru', role: 'status', hidden: true });
  onSelesai: (id: IdPetunjuk) => void = () => {};
  private kini: IdPetunjuk | null = null;
  private sisa = JEDA_PETUNJUK;

  constructor(private readonly sudah: readonly string[]) {}

  gerak(dt: number, tim: KeadaanTim, id: number, ruangan: Ruangan, dunia: Potret | null, tombol: Record<NamaTombol, string>, aktif: boolean): void {
    this.sisa -= dt;
    if (this.kini && (this.sisa <= 0 || !aktif || tim.adegan)) this.tutup(aktif && !tim.adegan);
    if (this.kini || !aktif || this.sisa > 0 || tim.adegan) return;
    const berikut = ID_PETUNJUK.find((p) => !this.sudah.includes(p) && this.cocok(p, tim, id, ruangan, dunia));
    if (!berikut) return;
    this.kini = berikut;
    this.sisa = LAMA_PETUNJUK;
    this.unsur.hidden = false;
    this.unsur.replaceChildren(...tombolDiTeks(TEKS_PETUNJUK[berikut]).map((b) => (typeof b === 'string' ? b : el('kbd', {}, namaKode(tombol[b.tombol])))));
  }

  tutup(selesai: boolean): void {
    if (this.kini && selesai) this.onSelesai(this.kini);
    this.kini = null;
    this.sisa = JEDA_PETUNJUK;
    this.unsur.hidden = true;
  }

  private cocok(p: IdPetunjuk, tim: KeadaanTim, id: number, ruangan: Ruangan, dunia: Potret | null): boolean {
    const saya = tim.pemain[id];
    const badan = dunia?.pemain.find((q) => q.id === id);
    if (!saya || !badan || adalahHantu(saya) || badan.jatuh || tim.babak !== 'dungeon') return false;
    const dungeon = tim.tempat.jenis === 'dungeon';
    const bersiap = masihBersiap(tim, ruangan);
    const bangun = dungeon && !bersiap;
    const monsterDekat = (jarak: number, jenis?: string) => dunia!.monster.some((m) => (!jenis || m.jenis === jenis) && Math.hypot(m.x - badan.x, m.z - badan.z) < jarak);
    switch (p) {
      case 'gerak': return true;
      case 'telinga': return true;
      case 'berangkat': return tim.tempat.jenis === 'markas';
      case 'meja': return dungeon && bersiap && !saya.senjata;
      case 'serang': return dungeon && !!saya.senjata;
      case 'monster': return bangun && monsterDekat(DEKAT_MONSTER);
      case 'tanda': return dungeon && bersiap && saya.kartu.length > 0;
      case 'armor': return dungeon && !!saya.armor;
      case 'bekal': return bangun && saya.bekal.some((b) => b) && badan.nyawa < badan.nyawaMaks * 0.7;
      case 'anomali': return dungeon && !!tim.ekspedisi?.anomali.length;
      case 'isyarat': return bangun && Object.keys(tim.pemain).length > 1 && monsterDekat(DEKAT_TELINGA, 'siTelinga');
      case 'bos': return bangun && dunia!.monster.some((m) => adalahBos(m.jenis));
    }
  }
}
