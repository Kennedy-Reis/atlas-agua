import {defineConfig} from 'vite';

/**
 * Builds only this folder, into dist/control. It runs after the build of the game,
 * which knows nothing about it, so the game keeps its own bundle.
 */
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: false,
  build: {
    outDir: '../dist/control',
    emptyOutDir: true,
  },
});
