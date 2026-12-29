import { PERSIAPAN } from '../data/tampilan';
import { tunggu } from './tunggu';

/** Pekerjaan panjang yang berhenti sebentar di setiap `yield`. */
export type Cicilan = Generator<void, void>;

/** Menyelesaikan semuanya sekarang juga. */
export function tuntaskan(kerja: Cicilan): void {
  while (!kerja.next().done);
}

/** Memberi giliran kepada jaringan, simulasi, dan layar. Tidak diperlambat di tab yang tidak terlihat, berbeda dengan setTimeout. */
function giliran(): Promise<void> {
  return new Promise((selesai) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      selesai();
    };
    port2.postMessage(0);
  });
}

/** Menunggu satu bingkai layar, atau sebentar saja kalau tabnya tidak terlihat. */
export const bingkai = (): Promise<void> => Promise.race([new Promise<void>((selesai) => requestAnimationFrame(() => selesai())), tunggu(PERSIAPAN.tungguBingkai)]);

/** Mengerjakan sedikit demi sedikit supaya permainan tetap berjalan. Mengembalikan false kalau `lanjut` menghentikannya. */
export async function cicil(kerja: Cicilan, lanjut: () => boolean): Promise<boolean> {
  for (;;) {
    const batas = performance.now() + PERSIAPAN.cicilan;
    do {
      if (!lanjut()) return false;
      if (kerja.next().done) return true;
    } while (performance.now() < batas);
    await giliran();
  }
}
