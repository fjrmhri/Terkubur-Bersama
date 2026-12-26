import { defineConfig } from 'vite';

export default defineConfig(({ mode }) =>
  mode === 'itch'
    ? { root: 'uji/itch', envDir: '../..', base: './', build: { outDir: '../../dist/uji-itch', emptyOutDir: true } }
    : { base: './', build: { outDir: 'dist/permainan', emptyOutDir: true, chunkSizeWarningLimit: 6_000 } },
);
