import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {PNG_ICONS, renderIconPng} from './scripts/iconPng.ts';

/** Publishes the build id next to index.html. */
function emitVersionJson(buildId: string): Plugin {
  return {
    name: 'emit-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({buildId}),
      });
    },
  };
}

/** Renders public/icons/icon.svg to the PNG sizes that need a bitmap. */
function emitPngIcons(): Plugin {
  return {
    name: 'emit-png-icons',
    apply: 'build',
    generateBundle() {
      const svg = fs.readFileSync(path.resolve(__dirname, 'public/icons/icon.svg'), 'utf8');
      for (const {fileName, size} of PNG_ICONS) {
        this.emitFile({type: 'asset', fileName, source: renderIconPng(svg, size)});
      }
    },
  };
}

/** Publishes the station files next to the Godot web preview. */
function copyGodotRadioTracks(): Plugin {
  return {
    name: 'copy-godot-radio-tracks',
    apply: 'build',
    closeBundle(error?: Error): void {
      const srcDir = path.resolve(__dirname, 'godot/assets/radio');
      const distDir = path.resolve(__dirname, 'dist');
      if (error || !fs.existsSync(srcDir) || !fs.existsSync(distDir)) {
        return;
      }
      const radioDir = path.join(distDir, 'radio');
      fs.mkdirSync(radioDir, {recursive: true});
      for (const entry of fs.readdirSync(srcDir, {withFileTypes: true})) {
        if (entry.isFile() && entry.name.endsWith('.ogg.b64')) {
          fs.copyFileSync(path.join(srcDir, entry.name), path.join(radioDir, entry.name));
        }
      }
    },
  };
}

export default defineConfig(() => {
  // Same id in the bundle and in version.json: the running game compares both.
  const buildId = String(Date.now());
  return {
    base: './',
    define: {
      __BUILD_ID__: JSON.stringify(buildId),
    },
    plugins: [
      react(),
      tailwindcss(),
      emitVersionJson(buildId),
      emitPngIcons(),
      copyGodotRadioTracks(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
