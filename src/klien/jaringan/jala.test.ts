import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Sinyal } from '../../bersama/pesan';
import { Jala } from './jala';

/** Tiruan RTCPeerConnection yang mencatat setelan dan urutan tawaran. */
class PcTiruan {
  static semua: PcTiruan[] = [];
  signalingState = 'stable';
  connectionState = 'new';
  localDescription: { type: string; sdp: string } | null = null;
  onconnectionstatechange: (() => void) | null = null;
  tawaran = 0;
  constructor(readonly setelan: RTCConfiguration) {
    PcTiruan.semua.push(this);
  }
  createDataChannel = () => ({ readyState: 'connecting', close() {} });
  addTransceiver = () => ({ sender: { replaceTrack: async () => {} } });
  createOffer = async () => ({ type: 'offer', sdp: `tawaran ${++this.tawaran}` });
  setLocalDescription = async (d: { type: string; sdp: string }) => {
    this.localDescription = d;
    this.signalingState = 'have-local-offer';
  };
  close = () => {};
  ubah(keadaan: string) {
    this.connectionState = keadaan;
    this.onconnectionstatechange?.();
  }
}

const TURN = { urls: ['turn:turn.cloudflare.com:3478?transport=udp'], username: 'u', credential: 'c' };

beforeEach(() => {
  PcTiruan.semua = [];
  vi.stubGlobal('RTCPeerConnection', PcTiruan);
});
afterEach(() => vi.unstubAllGlobals());

it('memakai STUN dan relay dari server', () => {
  new Jala(2, [TURN], () => {}).perbarui([1, 2]);
  expect(PcTiruan.semua[0]!.setelan.iceServers).toEqual([{ urls: 'stun:stun.cloudflare.com:3478' }, TURN]);
});

it('hanya mengirim satu tawaran saat kedua pihak meminta sambung ulang bersamaan', async () => {
  const terkirim: Sinyal[] = [];
  const jala = new Jala(2, [], (_, isi) => terkirim.push(isi));
  jala.perbarui([1, 2]);
  await vi.waitFor(() => expect(terkirim).toHaveLength(1));
  const pc = PcTiruan.semua[0]!;
  pc.signalingState = 'stable';
  pc.ubah('failed');
  await jala.terimaSinyal(1, { ulang: true });
  await vi.waitFor(() => expect(terkirim.length).toBeGreaterThan(1));
  expect(terkirim).toHaveLength(2);
});

it('melaporkan keadaan koneksi setiap teman', () => {
  const jala = new Jala(2, [], () => {});
  const berubah = vi.fn();
  jala.onStatus = berubah;
  jala.perbarui([1, 2]);
  const pc = PcTiruan.semua[0]!;
  expect(jala.status(1)).toBe('menyambung');
  pc.ubah('failed');
  expect(jala.status(1)).toBe('gagal');
  pc.ubah('connecting');
  expect(jala.status(1)).toBe('gagal');
  pc.ubah('connected');
  expect(jala.status(1)).toBe('tersambung');
  expect(berubah).toHaveBeenCalled();
});
