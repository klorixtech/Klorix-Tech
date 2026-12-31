import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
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
          if (fs.existsSync(distDir)) {
            const rootFiles = [
              'klorix-app.js',
              'klorix-firebase.js',
              'klorix-views-public.js',
              'klorix-views-workspace.js',
              'klorix-cv-maker.js',
              'klorix-reels-maker.js',
              'klorix-qr-maker.js',
              'klorix-pdf-studio.js',
              'klorix-video-editor.js',
              'klorix-caption-studio.js',
              'klorix-lead-studio.js',
              'klorix-agent-studio.js',
              'klorix-flowrix.js',
              'klorix-keyword-research.js',
              'klorix-keyrush.js',
              'robots.txt',
              'sitemap.xml',
              'llms.txt',
              'site.webmanifest',
            ];
            for (const f of rootFiles) {
              const srcFile = path.resolve(__dirname, f);
              if (fs.existsSync(srcFile)) {
                fs.copyFileSync(srcFile, path.resolve(distDir, f));
              }
            }
            // Ensure stale static SEO stub folders (if left behind in GitHub/public) never shadow the live SPA routes on Vercel
            const legacyStubDirs = [
              'tools',
              'services',
              'products',
              'members',
              'community',
              'certificates',
              'portfolio',
              'privacy',
              'terms',
            ];
            for (const dirName of legacyStubDirs) {
              const targetDir = path.resolve(distDir, dirName);
              if (fs.existsSync(targetDir)) {
                fs.rmSync(targetDir, { recursive: true, force: true });
              }
            }
          }
        },
      },
    ],
    resolve: {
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
