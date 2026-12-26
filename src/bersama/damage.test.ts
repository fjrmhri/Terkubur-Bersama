import { describe, expect, it } from 'vitest';
import { damageAkhir, damageSenjata, gabungKurang } from './damage';

describe('rumus damage', () => {
  it('senjata level 10 Legendaris menghasilkan 2,58 kali damage dasar', () => {
    expect(damageSenjata(18, 1, 0)).toBe(18);
    expect(damageSenjata(100, 10, 3)).toBeCloseTo(258, 5);
    expect(damageSenjata(100, 4, 1)).toBeCloseTo(100 * 1.24 * 1.15, 5);
  });

  it('total buff damage dibatasi 50 persen, sedangkan critical dan titik lemah tetap mengalikan', () => {
    const biasa = { damage: 100, buff: 0, critical: false, titikLemah: false };
    expect(damageAkhir({ ...biasa, buff: 0.2 })).toBeCloseTo(120);
    expect(damageAkhir({ ...biasa, buff: 1.7 })).toBeCloseTo(150);
    expect(damageAkhir({ ...biasa, critical: true, titikLemah: true })).toBeCloseTo(225);
  });

  it('pengurangan damage bertumpuk menurut sisanya dan berhenti di 60 persen', () => {
    // Zirah Tulang level 10 mengurangi 50 persen. Bersama irama bertahan menjadi sekitar 57 persen.
    expect(gabungKurang(0.5, 0.15)).toBeCloseTo(0.575);
    expect(gabungKurang(0.5, 0.4, 0.2)).toBe(0.6);
    expect(gabungKurang()).toBe(0);
  });
});
