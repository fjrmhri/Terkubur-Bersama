import type { JenisAdegan } from '../../data/adegan';
import type { NomorWilayah } from '../../data/wilayah';
import { NADA, type Nada, type Panggung, PanggungCerita } from './panggung-cerita';
import { air, akar, antara, biara, di, gua, jantung, jepit, kobaran, kristal, latar, LEBAR, lemparan, type JenisBingkai, lilin, napas, nisan, orang, pohon, raja, ratu, rumah, segel, TANAH, tanah, tanganBawah, TINGGI, tutupTanah, type Kuas } from './siluet';

/** Satu babak cerita. `t` dihitung dari awal babak. */
interface Babak {
  sampai: number;
  gambar: (p: Panggung, t: number, warna: readonly string[]) => void;
}

const PUDAR = 1.15;
/** Suasana satu babak: warna, bingkai depan, letak cahaya, dan kamera yang mendekat dari pembesaran `dari` ke `ke`. */
function suasana(p: Panggung, nada: Nada, bingkai: JenisBingkai, cahaya: [number, number, number], [maju, dari, ke, x = 0, y = 0]: readonly [maju: number, dari: number, ke: number, x?: number, y?: number]): void {
  Object.assign(p, { nada, bingkai, cahaya, kamera: [x * maju, y * maju, dari + (ke - dari) * maju] });
}
/** Mencampur dua suasana warna. */
const campur = (a: Nada, b: Nada, n: number): Nada => {
  const satu = (k: 'gelap' | 'terang' | 'inti') => a[k].map((v, i) => v + (b[k][i]! - v) * n) as [number, number, number];
  return { gelap: satu('gelap'), terang: satu('terang'), inti: satu('inti'), butir: n > 0.5 ? b.butir : a.butir };
};
/** Guncangan singkat di detik `di`. */
const guncang = (t: number, di: number, kuat: number): number => (t > di ? Math.exp(-(t - di) * 3.2) * kuat * Math.sin((t - di) * 47) : 0);

/** Warna selempang para penggali, selalu ada minimal dua orang. */
const penggali = (warna: readonly string[]) => (warna.length > 1 ? warna : [warna[0] ?? null, null]);

const PEMBUKAAN: Babak[] = [
  {
    // Raja yang menolak mati mengikat napasnya pada tanah.
    sampai: 14,
    gambar: (p, t) => {
        const { b, c } = p;
      latar(p, antara(t, 0, 1.6));
      suasana(p, campur(NADA.liang, NADA.kota, antara(t, 6, 12) * 0.85), 'dahan', [LEBAR / 2, 420, 1 + 0.25 * antara(t, 6, 12)], [antara(t, 0, 14), 1.03, 1.24, guncang(t, 6.4, 10), 46]);
      const layu = antara(t, 7, 13);
      for (const [i, x] of [150, 330, 1240, 1430].entries()) pohon(b, x, TANAH + 8, 330 - (i % 2) * 60, 31 + i, 1, 1.6 * (1 - layu));
      tanah(c, TANAH, 3);
      raja(c, LEBAR / 2, TANAH + 4, 330, antara(t, 5.5, 8) * 0.55, true);
      for (let i = 0; i < 9; i++) akar(c, LEBAR / 2 + (i - 4) * 34, TANAH - 6, i < 4.5 ? Math.PI : 0, 640 - Math.abs(i - 4) * 40, 200 + i, antara(t, 6.4, 13.5), 11, '#2b170b');
    },
  },
  {
    // Para penggali menguburnya hidup-hidup.
    sampai: 29,
    gambar: (p, t, warna) => {
      const { c } = p;
      latar(p);
      suasana(p, NADA.hutan, 'dahan', [1090, 190, 1.05], [antara(t, 0, 15), 1.05, 1.17, -30, -56]);
      const isi = antara(t, 3, 13.5) * 0.98;
      const x = LEBAR / 2;
      const kubur = { x, lebar: 330, dalam: 250, isi };
      raja(c, x, TANAH + 244, 250, 0.75 + 0.25 * Math.sin(t * 3.4));
      tanah(c, TANAH, 9, kubur);
      penggali(warna).forEach((w, i) => {
        const kiri = i % 2 === 0;
        const letak = kiri ? x - 250 - Math.floor(i / 2) * 150 : x + 250 + Math.floor(i / 2) * 150;
        const fase = (t * 0.62 + i * 0.37) % 1;
        orang(c, letak, TANAH + 4, 250, 'menggali', w, fase < 0.6 ? fase / 0.6 : 0, !kiri);
        lemparan(c, [letak + (kiri ? 120 : -120), TANAH - 120], [x + (kiri ? -40 : 40), TANAH + 200 * (1 - isi)], (fase - 0.3) / 0.55, i * 7 + Math.floor(t * 0.62 + i * 0.37));
      });
    },
  },
  {
    // Lima wilayah dan empat segel di atas raja, lalu kutukan yang ikut naik.
    sampai: 36,
    gambar: (p, t, warna) => {
      const { c } = p;
      latar(p);
      suasana(p, NADA.liang, 'akar', [LEBAR / 2, 838, 1 + 0.25 * Math.sin(t * 2.2)], [antara(t, 0, 7), 1.04, 1.1, 0, -42]);
      tanah(c, 250, 12);
      penggali(warna).forEach((w, i, semua) => orang(c, LEBAR / 2 + (i - (semua.length - 1) / 2) * 190, 254 + antara(t, 4.6, 7) * 190, 170, 'berdiri', w));
      c.fillStyle = 'rgba(190,124,58,0.16)';
      for (let i = 0; i < 4; i++) c.fillRect(0, 352 + i * 118, LEBAR, 6);
      for (let i = 0; i < 4; i++) segel(c, LEBAR / 2, 355 + i * 118, 44, t, 0, 0.35 + 0.25 * Math.sin(t * 2.2 - i));
      c.fillStyle = '#b0752f';
      di(c, LEBAR / 2, 880, 74, () => {
        c.fillStyle = '#c08a45';
        c.beginPath();
        c.moveTo(-0.5, 0);
        [[-0.6, -0.9], [-0.28, -0.42], [0, -1.05], [0.28, -0.42], [0.6, -0.9], [0.5, 0]].forEach(([a, b]) => c.lineTo(a!, b!));
        c.fill();
      });
      for (let i = 0; i < 8; i++) akar(c, LEBAR / 2 + (i - 3.5) * 22, 850, -Math.PI / 2 + (i - 3.5) * 0.13, 640, 300 + i, antara(t, 0.6, 6), 9, '#a5662a');
    },
  },
  {
    // Terbangun di liang yang sama. Cahaya lentera membuka jalan ke markas.
    sampai: 45,
    gambar: (p, t, warna) => {
      const { c } = p;
      const terang = antara(t, 0.6, 5);
      latar(p, 0.12 + 0.88 * terang);
      suasana(p, NADA.liang, 'akar', [LEBAR / 2, 520, 0.35 + 0.85 * terang], [antara(t, 0, 9), 1.18, 1.04, 0, 0]);
      tanah(c, TANAH + 20, 21);
      const semua = warna.length ? warna : [null];
      semua.forEach((w, i) => {
        const x = LEBAR / 2 + (i - (semua.length - 1) / 2) * 230;
        const bangun = antara(t, 1.6 + i * 0.5, 4.6 + i * 0.5);
        orang(c, x, TANAH + 24 + (1 - bangun) * 210, 270, bangun > 0.85 ? 'berdiri' : 'mengangkat', w, Math.sin(t * 5 + i));
        if (bangun <= 0.85) return;
        const g = c.createRadialGradient(x - 74, TANAH - 100, 2, x - 74, TANAH - 100, 74);
        g.addColorStop(0, `rgba(255,220,140,${0.95 * antara(t, 4.6 + i * 0.5, 5.6 + i * 0.5)})`);
        g.addColorStop(0.18, `rgba(255,190,96,${0.4 * antara(t, 4.6 + i * 0.5, 5.6 + i * 0.5)})`);
        g.addColorStop(1, 'rgba(255,170,70,0)');
        c.fillStyle = g;
        c.fillRect(x - 150, TANAH - 176, 152, 152);
        lentera(c, x - 74, TANAH - 84);
      });
      tanah(c, TANAH + 20, 21);
    },
  },
];

const segelTerbuka = (sampai: number, nada: Nada, bingkai: JenisBingkai): Babak => ({
  sampai,
  gambar: (p, t) => {
    const { c } = p;
    latar(p, 0.35 + 0.65 * antara(t, 0.8, 2.6));
    suasana(p, nada, bingkai, [LEBAR / 2, TINGGI / 2 - 20, 0.3 + 1.1 * antara(t, 1.2, 3)], [1, 1.04 + 0.12 * antara(t, 0, 4), 1.04 + 0.12 * antara(t, 0, 4), guncang(t, 1.25, 14), guncang(t, 1.3, 9)]);
    segel(c, LEBAR / 2, TINGGI / 2 - 20, 210, t, antara(t, 1.2, 3.4), antara(t, 0.6, 2.4));
  },
});

const SEGEL: Partial<Record<NomorWilayah, Babak[]>> = {
  1: [
    segelTerbuka(4, NADA.hutan, 'dahan'),
    {
      // Raja menanam pohon untuk setiap anak yang lahir.
      sampai: 11,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p);
        suasana(p, NADA.pagi, 'dahan', [1120, 430, 0.95], [antara(t, 0, 7), 1.04, 1.13, 40, 20]);
        for (const [i, x] of [250, 470, 1130, 1350].entries()) {
          pohon(b, x, TANAH + 6, 360, 60 + i, antara(t, 0.4 + i * 0.7, 3 + i * 0.8), 2);
          orang(c, x + 90, TANAH + 6, 110, 'mengangkat', null, Math.sin(t * 4 + i));
        }
        tanah(c, TANAH, 14);
        raja(c, LEBAR / 2 - 40, TANAH + 6, 300);
        pohon(b, LEBAR / 2 + 110, TANAH + 6, 150, 71, antara(t, 2.5, 6), 1.6);
      },
    },
    {
      // Anaknya sendiri mati.
      sampai: 16,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.75);
        suasana(p, NADA.biara, 'dahan', [980, 300, 0.85], [antara(t, 0, 5), 1.06, 1.2, -30, 36]);
        for (const [i, x] of [250, 470, 1130, 1350].entries()) pohon(b, x, TANAH + 6, 360, 60 + i, 1, 2 * (1 - antara(t, 0, 3)));
        tanah(c, TANAH, 14);
        nisan(c, LEBAR / 2 + 90, TANAH + 6, 120);
        raja(c, LEBAR / 2 - 60, TANAH + 46, 280, antara(t, 2, 4) * 0.8);
      },
    },
    {
      // Hutan menurut: akar mengangkat yang sudah dikubur.
      sampai: 20,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.75 + 0.25 * Math.sin(t * 9) * 0.3);
        suasana(p, NADA.hutan, 'dahan', [LEBAR / 2 + 90, 600, 1.25], [antara(t, 0, 4), 1.05, 1.17, -40 + guncang(t, 0.4, 12), 10]);
        for (const [i, x] of [250, 470, 1130, 1350].entries()) pohon(b, x, TANAH + 6, 390, 60 + i);
        const naik = antara(t, 0.3, 3.2);
        for (let i = 0; i < 9; i++) akar(c, LEBAR / 2 + 90 + (i - 4) * 26, TANAH + 20, -Math.PI / 2 + (4 - i) * 0.08, 330, 400 + i, naik, 13);
        orang(c, LEBAR / 2 + 90, TANAH + 40 - naik * 200, 130, 'mengangkat', null, Math.sin(t * 2));
        tanah(c, TANAH, 14);
        raja(c, LEBAR / 2 - 150, TANAH + 6, 280, 0.9);
      },
    },
  ],
  2: [
    segelTerbuka(4, NADA.biara, 'lengkung'),
    {
      // Anaknya pulang tanpa suara. Para biarawan berdoa untuknya.
      sampai: 11,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p);
        suasana(p, NADA.biara, 'lengkung', [LEBAR / 2, 330, 1], [antara(t, 0, 7), 1.04, 1.14, 30, 24]);
        biara(b, TANAH, 560, 5);
        tanah(c, TANAH, 26);
        raja(c, 450, TANAH + 6, 300);
        orang(c, 575, TANAH + 6, 135, 'berdiri');
        for (let i = 0; i < 4; i++) {
          const muncul = antara(t, 0.8 + i * 0.6, 1.8 + i * 0.6);
          c.globalAlpha = muncul;
          orang(c, 860 + i * 175, TANAH + 6, 215, 'berlutut', null, 0, true);
          c.globalAlpha = 1;
          lilin(c, 775 + i * 175, TANAH + 6, 52, muncul, t);
        }
      },
    },
    {
      // Yang menjawab doa itu bukan anaknya.
      sampai: 16,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.9 - 0.35 * antara(t, 1, 4));
        suasana(p, campur(NADA.biara, NADA.takhta, antara(t, 1, 4)), 'lengkung', [LEBAR / 2, 330 + 330 * antara(t, 0.8, 4), 1.1], [antara(t, 0, 5), 1.05, 1.16, guncang(t, 0.7, 12), 30]);
        biara(b, TANAH, 560, 5);
        const naik = antara(t, 0.6, 4);
        for (const [i, x] of [230, 640, 1010, 1400].entries()) tanganBawah(c, x, TANAH + 40, 470 - (i % 2) * 90, naik * (0.9 + (i % 2) * 0.1), i > 1);
        tanah(c, TANAH, 26);
        for (let i = 0; i < 4; i++) {
          orang(c, 430 + i * 250, TANAH + 6, 200, 'berlutut', null, 0, i > 1);
          lilin(c, 345 + i * 250, TANAH + 6, 52, 1 - antara(t, 1 + i * 0.5, 1.6 + i * 0.5), t);
        }
      },
    },
    {
      // Raja mengunci pintu dan mengalirkan sungai.
      sampai: 20,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.8);
        suasana(p, NADA.biara, 'lengkung', [LEBAR / 2, 250, 0.95], [antara(t, 0, 4), 1.05, 1.1, 0, 50]);
        biara(b, TANAH, 560, 5);
        tanah(c, TANAH, 26);
        const y = TANAH - antara(t, 0, 3.6) * 330;
        for (let i = 0; i < 4; i++) orang(c, 480 + i * 320, TANAH + 6 - Math.max(0, TANAH - y - 150) * 0.8, 215, 'mengangkat', null, Math.sin(t * 5 + i));
        air(c, y, t);
      },
    },
  ],
  3: [
    segelTerbuka(4, NADA.tambang, 'gua'),
    {
      // Rakyat menggali sampai membeku di tempatnya.
      sampai: 11,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p);
        suasana(p, NADA.tambang, 'gua', [LEBAR / 2, 470, 0.95], [antara(t, 0, 7), 1.04, 1.13, 34, 14]);
        gua(b, TANAH, 520, 41);
        tanah(c, TANAH, 33);
        for (let i = 0; i < 5; i++) {
          const x = 300 + i * 250;
          const beku = antara(t, 2.2 + i * 0.7, 4 + i * 0.7);
          const fase = ((t * (1 - beku * 0.9)) * 0.7 + i * 0.31) % 1;
          orang(c, x, TANAH + 6, 210, 'menggali', null, beku > 0.6 ? 0.5 : fase < 0.6 ? fase / 0.6 : 0, i > 2);
          kristal(c, x, TANAH + 10, 210, beku, 50 + i);
        }
      },
    },
    {
      // Jantung yang masih berdetak di dasar tambang.
      sampai: 16,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.62);
        const denyut = 0.2 * Math.max(0, Math.sin(t * 4.4)) ** 5;
        suasana(p, NADA.kota, 'gua', [LEBAR / 2, TANAH + 40, 0.4 + 0.75 * antara(t, 0.5, 2.2) + denyut], [antara(t, 0, 5), 1.05, 1.24, 0, -70]);
        gua(b, TANAH, 520, 41);
        tanah(c, TANAH, 33, { x: LEBAR / 2, lebar: 300, dalam: 150, isi: 0 });
        jantung(c, LEBAR / 2, TANAH + 62, 54, t, antara(t, 0.5, 2.2));
        for (const [x, balik] of [[560, false], [1040, true]] as const) orang(c, x, TANAH + 6, 215, 'berlutut', null, 0, balik);
        for (let i = 0; i < 8; i++) akar(c, LEBAR / 2, TANAH + 100, Math.PI * (i / 7), 520, 610 + i, antara(t, 1.6, 4.6), 10, '#7a2415');
      },
    },
    {
      // Raja memasang jantung itu di dadanya.
      sampai: 20,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.75);
        suasana(p, NADA.kota, 'gua', [LEBAR / 2, 420, 0.8 + 0.6 * antara(t, 1.7, 2.1)], [antara(t, 0, 4), 1.04, 1.18, guncang(t, 1.9, 14), 30]);
        gua(b, TANAH, 560, 41);
        tanah(c, TANAH, 33);
        raja(c, LEBAR / 2, TANAH + 6, 430, 0.15 + 0.6 * antara(t, 1.8, 3.4));
        const masuk = antara(t, 0.3, 1.9);
        jantung(c, LEBAR / 2 + 210 * (1 - masuk), TANAH - 235 - Math.sin(masuk * Math.PI) * 40, 32, t * (1 + masuk), 1);
      },
    },
  ],
  4: [
    segelTerbuka(4, NADA.kota, 'kota'),
    {
      // Jantung itu mengambil napas warganya, satu rumah setiap malam.
      sampai: 11,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 0.75);
        suasana(p, NADA.takhta, 'kota', [LEBAR / 2, TANAH - 190, 0.85 + 0.15 * Math.sin(t * 5.7)], [antara(t, 0, 7), 1.04, 1.15, 0, 26]);
        const padam = (i: number) => antara(t, 0.8 + i * 0.62, 1.7 + i * 0.62);
        const letak = rumah(b, TANAH, 52, (i) => 1 - padam(i));
        tanah(c, TANAH, 51);
        letak.forEach((l, i) => napas(c, [l.x, l.atas + 60], [LEBAR / 2, TANAH - 170], padam(i) < 1 ? padam(i) : 1 - antara(t, 2.2 + i * 0.62, 3 + i * 0.62) || 0, t, i));
        raja(c, LEBAR / 2, TANAH + 12, 360, 0.35);
        jantung(c, LEBAR / 2, TANAH - 195, 26, t * 1.3, 1);
      },
    },
    {
      // Ratu membakar kotanya sendiri.
      sampai: 16,
      gambar: (p, t) => {
        const { b, c } = p;
        latar(p, 1);
        suasana(p, NADA.kota, 'kota', [LEBAR / 2, 560, 0.7 + 0.6 * antara(t, 0.8, 3)], [antara(t, 0, 5), 1.05, 1.14, 0, 22]);
        const letak = rumah(b, TANAH, 52, () => 0, 0.35 * antara(t, 1.5, 5));
        for (const [i, l] of letak.entries()) {
          const besar = antara(t, 0.7 + Math.abs(l.x - LEBAR / 2) / 420, 2.6 + Math.abs(l.x - LEBAR / 2) / 420);
          kobaran(c, l.x, l.atas + 40, l.lebar * 0.95, 300 * besar, t + i);
          kobaran(c, l.x + 30, TANAH + 6, l.lebar * 0.6, 170 * besar, t * 1.2 + i);
        }
        tanah(c, TANAH, 51);
        ratu(c, LEBAR / 2 - 20, TANAH + 14, 360, antara(t, 0, 1.2), t);
      },
    },
    {
      // Raja tetap berdiri. Para penggali datang.
      sampai: 20,
      gambar: (p, t, warna) => {
        const { b, c } = p;
        latar(p, 0.8);
        suasana(p, NADA.kota, 'kota', [LEBAR / 2, 500, 0.95], [antara(t, 0, 4), 1.05, 1.19, 0, 34]);
        rumah(b, TANAH, 52, () => 0, 1);
        for (let i = 0; i < 7; i++) kobaran(c, 120 + i * 230, TANAH + 6, 50, 44, t + i * 1.7);
        tanah(c, TANAH, 51);
        raja(c, LEBAR / 2, TANAH + 10, 390, 0.12);
        jantung(c, LEBAR / 2, TANAH - 212, 28, t * 1.5, 1);
        penggali(warna).forEach((w, i) => {
          const kiri = i % 2 === 0;
          const jauh = 300 + Math.floor(i / 2) * 150 + 220 * (1 - antara(t, 0.2, 2.6));
          orang(c, LEBAR / 2 + (kiri ? -jauh : jauh), TANAH + 6, 235, 'menggali', w, 0.12 + 0.08 * Math.sin(t * 5 + i), !kiri);
        });
      },
    },
  ],
};

/** Lentera yang tergantung di tangan. */
function lentera(c: Kuas, x: number, y: number): void {
  c.fillStyle = c.strokeStyle = '#170d07';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y - 42, 13, Math.PI, 0);
  c.stroke();
  for (const [a, b, l, h] of [[-13, -42, 26, 7], [-15, 0, 30, 8], [-12, -36, 3, 38], [9, -36, 3, 38]] as const) c.fillRect(x + a, y + b, l, h);
}

/** Balairung raja: kolom tinggi di kiri dan kanan. */
function balairung(c: Kuas): void {
  c.fillStyle = '#3a2112';
  for (const x of [150, 380, 1220, 1450]) {
    c.fillRect(x - 34, 120, 68, TANAH - 100);
    c.fillRect(x - 58, 96, 116, 34);
    c.fillRect(x - 54, TANAH - 26, 108, 34);
  }
  c.fillRect(0, 60, LEBAR, 40);
}

const PENUTUP: Babak[] = [
  {
    // Raja berlutut, lalu jantungnya dikeluarkan.
    sampai: 13,
    gambar: (p, t, warna) => {
      const { b, c } = p;
      latar(p, 0.85 - 0.2 * antara(t, 1, 9));
      const rebah = antara(t, 1, 6);
      suasana(p, campur(NADA.takhta, NADA.liang, antara(t, 6, 11)), 'tirai', [LEBAR / 2, TANAH - 215 + rebah * 130 - antara(t, 6.6, 10.5) * 350, 1 - 0.35 * antara(t, 3, 11)], [antara(t, 0, 13), 1.04, 1.16, 0, 24]);
      balairung(b);
      raja(c, LEBAR / 2, TANAH + 10 + rebah * 130, 400, 0.6 * (1 - antara(t, 0.4, 3.4)));
      tanah(c, TANAH, 61);
      const lepas = antara(t, 6.6, 10.5);
      // Detaknya melambat sampai berhenti.
      jantung(c, LEBAR / 2, TANAH - 215 + rebah * 130 - lepas * 350, 30 + lepas * 16, 5 * (1 - Math.exp(-t / 2.6)), 1 - 0.55 * antara(t, 3, 11));
      penggali(warna).forEach((w, i) => {
        const kiri = i % 2 === 0;
        const jauh = 330 + Math.floor(i / 2) * 170 - 70 * antara(t, 5, 7.5);
        orang(c, LEBAR / 2 + (kiri ? -jauh : jauh), TANAH + 6, 245, i < 2 && t > 7 ? 'mengangkat' : 'berdiri', w, 0.2 * Math.sin(t * 2 + i), !kiri);
      });
    },
  },
  {
    // Napas yang diambilnya pulang ke rumahnya masing-masing.
    sampai: 20,
    gambar: (p, t) => {
        const { b, c } = p;
      latar(p, 0.7 + 0.2 * antara(t, 2, 6));
      suasana(p, campur(NADA.takhta, NADA.pagi, antara(t, 1.5, 6.5) * 0.7), 'kota', [LEBAR / 2, TANAH - 130 - 150 * antara(t, 2, 6), 0.85], [antara(t, 0, 7), 1.14, 1.04, 0, 20]);
      const pulang = (i: number) => antara(t, 0.5 + i * 0.5, 2 + i * 0.5);
      const letak = rumah(b, TANAH, 52, (i) => antara(t, 1.7 + i * 0.5, 2.6 + i * 0.5));
      tanah(c, TANAH, 51);
      letak.forEach((l, i) => {
        c.globalAlpha = 1 - antara(t, 2.6 + i * 0.5, 3.8 + i * 0.5);
        napas(c, [LEBAR / 2, TANAH - 90], [l.x, l.atas + 60], pulang(i), t, i);
        c.globalAlpha = 1;
      });
      jantung(c, LEBAR / 2, TANAH - 90, 44, 0, 0.45 * (1 - antara(t, 1, 5.4)));
    },
  },
  {
    // Keempat segel padam, dan akarnya ditarik kembali.
    sampai: 26,
    gambar: (p, t) => {
        const { c } = p;
      latar(p, 0.8 - 0.3 * antara(t, 0.6, 5));
      suasana(p, NADA.takhta, 'akar', [LEBAR * (0.17 + 0.22 * Math.min(3, Math.max(0, (t - 0.8) / 0.95))), TINGGI / 2, 0.9], [antara(t, 0, 6), 1.03, 1.1, -26, 0]);
      for (let i = 0; i < 4; i++) {
        const x = LEBAR * (0.17 + i * 0.22);
        const padam = antara(t, 0.8 + i * 0.95, 2.2 + i * 0.95);
        for (let j = 0; j < 5; j++) akar(c, x, TINGGI / 2, (j / 5) * Math.PI * 2 + i, 260, 800 + i * 9 + j, 1 - padam, 9, '#6a2414');
        segel(c, x, TINGGI / 2, 118, t, 1, 1 - padam);
      }
    },
  },
  {
    // Dikubur sekali lagi, di samping anaknya.
    sampai: 38,
    gambar: (p, t, warna) => {
      const { c } = p;
      latar(p, 0.85);
      suasana(p, campur(NADA.hutan, NADA.pagi, antara(t, 6, 12) * 0.6), 'dahan', [1180, 260, 0.95], [antara(t, 0, 12), 1.05, 1.17, -24, -44]);
      const x = LEBAR / 2 - 60;
      const isi = antara(t, 3.6, 9.4) * 0.98;
      c.save();
      c.translate(x + 128, TANAH + 196);
      c.rotate(-Math.PI / 2);
      raja(c, 0, 0, 250);
      c.restore();
      tanah(c, TANAH, 9, { x, lebar: 330, dalam: 230, isi });
      nisan(c, x + 300, TANAH + 8, 92);
      lilin(c, x + 352, TANAH + 8, 40, antara(t, 0.6, 1.4), t);
      const nama = antara(t, 9.2, 10.6);
      if (nama > 0) nisan(c, x, TANAH + 8 + 170 * (1 - nama), 160);
      if (nama > 0 && nama < 1) {
        c.save();
        c.beginPath();
        c.rect(x - 90, TANAH + 8, 180, 200);
        c.clip();
        tanah(c, TANAH, 9, { x, lebar: 330, dalam: 230, isi });
        c.restore();
      }
      penggali(warna).forEach((w, i) => {
        const kiri = i % 2 === 0;
        const letak = kiri ? x - 290 - Math.floor(i / 2) * 160 : x + 480 + Math.floor(i / 2) * 160;
        const selesai = t > 9.2;
        const fase = (t * 0.45 + i * 0.41) % 1;
        orang(c, letak, TANAH + 4, 235, selesai ? 'berlutut' : 'menggali', w, !selesai && fase < 0.6 ? fase / 0.6 : 0, !kiri);
        if (!selesai && t > 2.2) lemparan(c, [letak + (kiri ? 120 : -120), TANAH - 110], [x + (kiri ? -50 : 60), TANAH + 170 * (1 - isi)], (fase - 0.3) / 0.55, i * 7 + Math.floor(t * 0.45 + i * 0.41));
      });
    },
  },
  {
    // Keluar dari liang, dan melihat pagi.
    sampai: 50,
    gambar: (p, t, warna) => {
      const { b, c } = p;
      const pagi = antara(t, 1.5, 9);
      latar(p, 0.3 + 0.7 * pagi);
      const y = TANAH + 30 - pagi * 330;
      suasana(p, campur(NADA.biara, NADA.pagi, pagi), 'dahan', [LEBAR / 2, y, 0.35 + 1.05 * pagi], [antara(t, 0, 12), 1.16, 1.03, 0, 30]);
      const matahari = b.createRadialGradient(LEBAR / 2, y, 30, LEBAR / 2, y, 74);
      matahari.addColorStop(0, `rgba(255,244,212,${pagi})`);
      matahari.addColorStop(0.8, `rgba(255,226,164,${0.9 * pagi})`);
      matahari.addColorStop(1, 'rgba(255,200,120,0)');
      b.fillStyle = matahari;
      b.fillRect(LEBAR / 2 - 80, y - 80, 160, 160);
      for (const [i, x] of [140, 330, 1290, 1470].entries()) pohon(b, x, TANAH + 8, 300 - (i % 2) * 70, 90 + i, antara(t, 3 + i * 0.6, 9 + i * 0.4), 2 * antara(t, 6, 11));
      penggali(warna).forEach((w, i, semua) => {
        const naik = antara(t, 0.8 + i * 0.6, 3.6 + i * 0.6);
        orang(c, LEBAR / 2 + (i - (semua.length - 1) / 2) * 190, TANAH + 8 + 260 * (1 - naik), 250, naik < 0.9 ? 'mengangkat' : 'berdiri', w, Math.sin(t * 5 + i));
      });
      tanah(c, TANAH, 71);
    },
  },
  {
    // Jauh di bawah mereka, sesuatu berdetak satu kali.
    sampai: 60,
    gambar: (p, t, warna) => {
      const { c } = p;
      latar(p, 1 - 0.55 * antara(t, 2, 5));
      const dalam = antara(t, 2.2, 5);
      suasana(p, campur(NADA.pagi, NADA.kota, dalam), 'akar', [LEBAR / 2, 150 + 662 * dalam, (1 - dalam) * 0.9 + 0.95 * antara(t, 5, 5.35) * (1 - antara(t, 5.5, 7.6))], [antara(t, 1, 5), 1.04, 1.2, 0, -90]);
      penggali(warna).forEach((w, i, semua) => orang(c, LEBAR / 2 + (i - (semua.length - 1) / 2) * 96 + t * 5, 258, 120, 'berdiri', w));
      tanah(c, 250, 12);
      c.fillStyle = 'rgba(190,124,58,0.12)';
      for (let i = 0; i < 4; i++) c.fillRect(0, 352 + i * 118, LEBAR, 6);
      const detak = antara(t, 5, 5.35) * (1 - antara(t, 5.5, 7.6));
      jantung(c, LEBAR / 2, 812, 26 + 8 * detak, 0, 0.9 * detak);
    },
  },
];

function babakCerita(jenis: JenisAdegan, wilayah: NomorWilayah): readonly Babak[] {
  if (jenis === 'pembukaan') return PEMBUKAAN;
  if (jenis === 'segel') return SEGEL[wilayah] ?? [segelTerbuka(20, NADA.takhta, 'tirai')];
  return jenis === 'penutup' ? PENUTUP : [];
}

/** Menggambar cerita pada detik `t`. Setiap babak dipisah oleh perkamen yang terbakar. */
export function gambarCerita(panggung: PanggungCerita, jenis: JenisAdegan, wilayah: NomorWilayah, t: number, warna: readonly string[]): void {
  const semua = babakCerita(jenis, wilayah);
  const cari = semua.findIndex((b) => t < b.sampai);
  const i = cari < 0 ? semua.length - 1 : cari;
  const kini = semua[i];
  if (!kini) return;
  const dari = semua[i - 1]?.sampai ?? 0;
  panggung.gambar(t, jepit(Math.min(i ? (t - dari) / PUDAR : 1, (kini.sampai - t) / PUDAR)), (p) => kini.gambar(p, t - dari, warna));
}

/** Tanah yang menutup layar saat semua gugur, digambar di atas dunia. */
export function gambarKalah(kanvas: HTMLCanvasElement, t: number): void {
  const c = kanvas.getContext('2d')!;
  const { clientWidth: l, clientHeight: h } = kanvas;
  if (kanvas.width !== l || kanvas.height !== h) Object.assign(kanvas, { width: l, height: h });
  const skala = Math.max(l / LEBAR, h / TINGGI);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, l, h);
  c.setTransform(skala, 0, 0, skala, (l - LEBAR * skala) / 2, (h - TINGGI * skala) / 2);
  tutupTanah(c, t, antara(t, 0.3, 2.6));
  const gelap = 1 - jepit((5 - t) / PUDAR);
  if (!gelap) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = `rgba(6,3,2,${gelap})`;
  c.fillRect(0, 0, l, h);
}
