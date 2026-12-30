import { defineConfig, loadEnv } from 'vite';

const PERMAINAN = { base: './', build: { outDir: 'dist/permainan', emptyOutDir: true, chunkSizeWarningLimit: 6_000 } };

export default defineConfig(({ mode }) => {
  if (mode === 'itch') return { root: 'uji/itch', envDir: '../..', base: './', build: { outDir: '../../dist/uji-itch', emptyOutDir: true } };
  if (mode !== 'rilis') return PERMAINAN;
  const alamat = loadEnv(mode, '.', 'VITE_').VITE_ALAMAT_SERVER ?? '';
  if (!alamat.startsWith('https://')) throw new Error('Isi VITE_ALAMAT_SERVER dengan alamat permainan di Cloudflare yang diawali https:// sebelum membuat ZIP rilis.');
  return { ...PERMAINAN, build: { ...PERMAINAN.build, outDir: 'dist/rilis-itch' } };
});
