import fs from 'node:fs';
import zlib from 'node:zlib';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function precompressAssets(): Plugin {
  return {
    name: 'precompress-assets',
    apply: 'build',
    closeBundle() {
      const assetsDir = path.resolve(__dirname, 'dist/assets');
      if (!fs.existsSync(assetsDir)) return;
      for (const entry of fs.readdirSync(assetsDir)) {
        if (!/\.(js|css)$/i.test(entry)) continue;
        const fullPath = path.join(assetsDir, entry);
        const stat = fs.statSync(fullPath);
        if (!stat.isFile() || stat.size < 1024) continue;
        const raw = fs.readFileSync(fullPath);
        const br = zlib.brotliCompressSync(raw, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 },
        });
        fs.writeFileSync(`${fullPath}.br`, br);
        const gz = zlib.gzipSync(raw, { level: 9 });
        fs.writeFileSync(`${fullPath}.gz`, gz);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), precompressAssets()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      reportCompressedSize: false,
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          masterAdmin: path.resolve(__dirname, 'master-admin/index.html'),
          dashboard: path.resolve(__dirname, 'dashboard/index.html'),
          publicView: path.resolve(__dirname, 'public-view/index.html'),
        },
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/qrcode')) {
              return 'vendor-qr';
            }
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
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
