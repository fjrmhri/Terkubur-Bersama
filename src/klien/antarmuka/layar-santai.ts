import { DADU, jenisRemi, JENIS_KARTU_REMI, kartuBoleh, NILAI_KARTU_REMI, nilaiRemi, type MejaCangkul, type MejaDadu, type Regu } from '../../bersama/santai';
import { adalahIdArmor, ID_PERLENGKAPAN } from '../../bersama/simpanan';
import type { IdArmor } from '../../data/armor';
import type { IdSenjata } from '../../data/senjata';
import { RARITY } from '../../data/senjata';
import { NAMA_TANDA, TANDA } from '../../data/tanda';
import { namaPerlengkapan } from '../jaringan/markas';
import { ikonTanda } from './ikon';
import type { Konteks } from './layar-markas';
import { el, tombol } from './unsur';

const NAMA_REGU = ['Regu merah', 'Regu biru'] as const;

/** Menyusun duel: regu, senjata, armor, dan tanda dari arsip. */
export function layarArena({ tim, markas: m, id, lakukan }: Konteks): HTMLElement[] {
  const { peserta } = tim.santai.duel;
  const saya = peserta[id];
  const nama = (i: number) => tim.pemain[i]?.nama ?? '';
  const regu = (r: Regu) => {
    const isi = Object.keys(peserta).map(Number).filter((i) => peserta[i]!.regu === r);
    return el('section', { class: `regu regu-${r}` }, el('h3', {}, NAMA_REGU[r]),
      el('ul', { class: 'anggota' }, ...isi.map((i) => el('li', {}, el('span', { class: 'nama' }, nama(i)), el('span', { class: peserta[i]!.siap ? 'tanda-siap' : 'redup' }, peserta[i]!.siap ? 'siap' : 'menyusun'))), !isi.length && el('li', { class: 'redup' }, 'Kosong')),
      tombol('Masuk regu ini', () => lakukan({ a: 'duel', lakukan: 'ikut', regu: r }), { kecil: true, bisa: saya?.regu !== r && isi.length < 2 }));
  };
  const tercatat = ID_PERLENGKAPAN.filter((i) => m.arsip[i]);
  const senjata = tercatat.filter((i) => !adalahIdArmor(i)) as IdSenjata[];
  const armor = tercatat.filter(adalahIdArmor) as IdArmor[];
  const pilih = (i: IdSenjata | IdArmor, dipilih: boolean, klik: () => void) => {
    const c = m.arsip[i]!;
    const b = tombol(`${namaPerlengkapan(i)} ${c.level}`, klik, { kecil: true, dipilih });
    b.style.color = RARITY[c.rarity].warna;
    return b;
  };
  const adaLawan = new Set(Object.values(peserta).map((p) => p.regu)).size > 1;
  return [
    el('p', { class: 'redup' }, 'Duel satu lawan satu atau dua lawan dua. Tidak ada yang hilang saat kalah, dan nyawa pulih setelahnya. Sendirian, kamu bisa berlatih melawan boneka.'),
    el('div', { class: 'dua-kolom' }, regu(0), regu(1)),
    ...(saya ? [
      el('section', {}, el('h3', {}, 'Senjata'), senjata.length ? el('div', { class: 'sebaris bungkus' }, ...senjata.map((i) => pilih(i, saya.senjata === i, () => lakukan({ a: 'duel', lakukan: 'pilih', senjata: i })))) : el('p', { class: 'redup' }, 'Arsip masih kosong. Senjata yang pernah dibawa masuk dungeon bisa dipakai di sini.')),
      el('section', {}, el('h3', {}, 'Armor'), el('div', { class: 'sebaris bungkus' }, tombol('Tanpa armor', () => lakukan({ a: 'duel', lakukan: 'pilih', armor: null }), { kecil: true, dipilih: saya.armor === null }), ...armor.map((i) => pilih(i, saya.armor === i, () => lakukan({ a: 'duel', lakukan: 'pilih', armor: i }))))),
      el('section', {}, el('h3', {}, 'Tanda'), el('div', { class: 'sebaris bungkus' }, ...TANDA.map((t) => tombol(el('span', { class: 'baris-tanda' }, ikonTanda(t), NAMA_TANDA[t]), () => lakukan({ a: 'duel', lakukan: 'pilih', tanda: t }), { kecil: true, dipilih: (saya.tanda ?? TANDA[0]) === t })))),
      el('div', { class: 'sebaris' },
        adaLawan ? tombol(saya.siap ? 'Batal siap' : 'Siap', () => lakukan({ a: 'duel', lakukan: 'siap' }), { utama: !saya.siap, bisa: !!saya.senjata, id: 'siap-duel' }) : tombol('Mulai latihan', () => lakukan({ a: 'duel', lakukan: 'latihan' }), { utama: true, bisa: !!saya.senjata, id: 'mulai-latihan' }),
        el('p', { class: 'redup' }, !saya.senjata ? 'Pilih senjata dulu.' : adaLawan ? 'Duel dimulai setelah semua peserta siap.' : ''),
      ),
    ] : [el('p', {}, 'Masuk salah satu regu untuk memilih perlengkapan.')]),
  ];
}

const MATA_DADU: Record<number, readonly (readonly [number, number])[]> = {
  1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [1, 3], [3, 1], [3, 3]], 5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]], 6: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]],
};
const gambarDadu = (n: number) => el('span', { class: 'dadu', role: 'img', 'aria-label': `Dadu ${n}` }, ...MATA_DADU[n]!.map(([b, k]) => el('i', { style: `grid-area:${b}/${k}` })));

const namaKartu = (k: number) => `${NILAI_KARTU_REMI[nilaiRemi(k)]}${JENIS_KARTU_REMI[jenisRemi(k)]}`;
const kartuRemi = (k: number, klik?: () => void, bisa = true): HTMLElement => {
  const isi = [el('b', {}, NILAI_KARTU_REMI[nilaiRemi(k)]!), JENIS_KARTU_REMI[jenisRemi(k)]!];
  const kelas = `remi ${jenisRemi(k) % 2 ? 'merah' : ''}`;
  return klik ? el('button', { type: 'button', class: kelas, disabled: !bisa, 'aria-label': namaKartu(k), click: klik }, ...isi) : el('span', { class: kelas }, ...isi);
};

/** Meja kedai: memilih permainan, lalu memainkannya. */
export function layarKedai({ tim, id, lakukan }: Konteks): HTMLElement[] {
  const { kursi, main } = tim.santai.kedai;
  if (!kursi.some((k) => k.id === id)) return [el('p', {}, 'Semua kursi terisi. Tunggu sampai ada yang berdiri.')];
  const duduk = el('p', { class: 'redup' }, `Di meja: ${kursi.map((k) => k.nama).join(', ')}.${kursi.length < 2 ? ' Tanpa teman, lawanmu penjaga kedai.' : ''}`);
  const mulai = (utama: boolean) => el('div', { class: 'dua-kolom' },
    el('section', {}, el('h3', {}, 'Dadu'), el('p', {}, `Gulung sesukamu, lalu simpan angkanya. Kalau keluar 1, angka giliran ini hangus. Yang pertama mencapai ${DADU.target} menang.`), tombol('Main dadu', () => lakukan({ a: 'kedai', lakukan: 'dadu' }), { utama, id: 'main-dadu' })),
    el('section', {}, el('h3', {}, 'Cangkulan'), el('p', {}, 'Ikuti jenis kartu pertama. Kalau tidak punya, cangkul dari tumpukan sampai dapat. Yang kartunya habis lebih dulu menang.'), tombol('Main cangkulan', () => lakukan({ a: 'kedai', lakukan: 'cangkulan' }), { utama, id: 'main-cangkulan' })),
  );
  if (!main) return [duduk, mulai(true), el('p', { class: 'redup kecil' }, 'Tidak ada taruhan. Pemenang bisa mendapat hiasan markas.')];
  const giliran = main.pemain[main.giliran]!;
  const saya = giliran.id === id;
  const menang = main.menang === null ? null : main.pemain.find((p) => p.id === main.menang)!;
  const status = el('p', { class: 'status-kedai', role: 'status' }, menang ? `${menang.id === id ? 'Kamu' : menang.nama} menang.` : saya ? 'Giliranmu.' : `Giliran ${giliran.nama}.`);
  return [duduk, status, ...(main.jenis === 'dadu' ? dadu(main, saya, lakukan) : cangkulan(main, id, saya, lakukan)), ...(menang ? [mulai(false)] : [])];
}

function dadu(m: MejaDadu, saya: boolean, lakukan: Konteks['lakukan']): HTMLElement[] {
  const bisa = saya && m.menang === null;
  return [
    el('ul', { class: 'papan-skor' }, ...m.pemain.map((p, i) => el('li', { class: i === m.giliran && m.menang === null ? 'dipilih' : '' }, el('span', {}, p.nama), el('b', {}, String(m.skor[i])), i === m.giliran && m.tumpuk > 0 && el('small', {}, `+${m.tumpuk}`)))),
    el('div', { class: 'arena-dadu' }, m.mata ? gambarDadu(m.mata) : el('span', { class: 'redup' }, 'Dadu belum digulung'), m.mata === DADU.hangus && el('p', {}, 'Angka 1. Tumpukannya hangus.')),
    el('div', { class: 'sebaris' }, tombol('Gulung', () => lakukan({ a: 'kedai', lakukan: 'gulung' }), { utama: true, bisa, id: 'gulung' }), tombol(m.tumpuk ? `Simpan ${m.tumpuk}` : 'Simpan', () => lakukan({ a: 'kedai', lakukan: 'simpan' }), { bisa: bisa && m.tumpuk > 0, id: 'simpan-dadu' })),
  ];
}

function cangkulan(m: MejaCangkul, id: number, saya: boolean, lakukan: Konteks['lakukan']): HTMLElement[] {
  const kursi = m.pemain.findIndex((p) => p.id === id);
  const tangan = kursi < 0 ? [] : [...m.tangan[kursi]!].sort((a, b) => a - b);
  const bisa = saya && m.menang === null;
  const boleh = bisa ? kartuBoleh(m, kursi) : [];
  return [
    el('ul', { class: 'papan-skor' }, ...m.pemain.map((p, i) => el('li', { class: i === m.giliran && m.menang === null ? 'dipilih' : '' }, el('span', {}, p.nama), el('b', {}, `${m.tangan[i]!.length} kartu`)))),
    el('div', { class: 'meja-remi' }, el('span', { class: 'remi tertutup', 'aria-label': `Tumpukan, sisa ${m.tumpukan.length}` }, String(m.tumpukan.length)), ...m.meja.map((k) => kartuRemi(k.kartu)), !m.meja.length && el('span', { class: 'redup' }, 'Meja kosong. Kartu apa pun boleh dimainkan.')),
    el('div', { class: 'tangan-remi' }, ...tangan.map((k) => kartuRemi(k, () => lakukan({ a: 'remi', kartu: k }), boleh.includes(k)))),
    el('div', { class: 'sebaris' }, tombol(m.tumpukan.length ? 'Cangkul satu kartu' : 'Ambil kartu di meja', () => lakukan({ a: 'kedai', lakukan: 'cangkul' }), { bisa: bisa && !boleh.length, id: 'cangkul' }), bisa && !boleh.length && el('span', { class: 'redup' }, 'Kamu tidak punya jenis kartu yang sama.')),
  ];
}
