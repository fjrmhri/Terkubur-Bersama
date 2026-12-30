import { describe, expect, it, vi } from 'vitest';
import { ambilRelay, SimpananRelay } from './relay';

const RAHASIA = { TURN_KEY_ID: 'kunci', TURN_KEY_API_TOKEN: 'token' };
const TURN = { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'u', credential: 'c' };
const jawaban = () => Response.json({ iceServers: [{ urls: ['stun:stun.cloudflare.com:3478'] }, TURN] }, { status: 201 });

describe('kredensial relay', () => {
  it('meminta kredensial berumur terbatas dan hanya meneruskan server TURN', async () => {
    const minta = vi.fn(async (_url: string, _isi: RequestInit) => jawaban());
    expect(await ambilRelay(RAHASIA, minta)).toEqual([TURN]);
    const [url, isi] = minta.mock.calls[0]!;
    expect(url).toBe('https://rtc.live.cloudflare.com/v1/turn/keys/kunci/credentials/generate-ice-servers');
    expect(new Headers(isi.headers).get('Authorization')).toBe('Bearer token');
    expect(JSON.parse(isi.body as string)).toEqual({ ttl: 43_200 });
  });

  it('tetap jalan tanpa relay kalau kunci belum diisi atau layanannya gagal', async () => {
    const galat = vi.spyOn(console, 'error').mockImplementation(() => {});
    const minta = vi.fn(async () => jawaban());
    expect(await ambilRelay({}, minta)).toEqual([]);
    expect(minta).not.toHaveBeenCalled();
    expect(await ambilRelay(RAHASIA, async () => new Response('', { status: 401 }))).toEqual([]);
    expect(await ambilRelay(RAHASIA, async () => Response.json({ salah: true }))).toEqual([]);
    expect(await ambilRelay(RAHASIA, () => Promise.reject(new Error('putus')))).toEqual([]);
    expect(galat).toHaveBeenCalledTimes(3);
    galat.mockRestore();
  });

  it('satu room memakai kredensial yang sama selama satu jam, dan kegagalan tidak disimpan', async () => {
    const hasil = [[], [TURN], [TURN]];
    const ambil = vi.fn(async () => hasil.shift()!);
    const s = new SimpananRelay(ambil);
    expect(await s.ambil(0)).toEqual([]);
    expect(await Promise.all([s.ambil(1_000), s.ambil(1_000)])).toEqual([[TURN], [TURN]]);
    await s.ambil(3_600_000);
    expect(ambil).toHaveBeenCalledTimes(2);
    await s.ambil(3_602_000);
    expect(ambil).toHaveBeenCalledTimes(3);
  });
});
