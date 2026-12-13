import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';

// 홈 화면 설치(PWA) + 오프라인 실행. 사이트 주소에서 "앱 설치/홈 화면에 추가"로 설치한다.
const pwa = VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['icon.svg', 'apple-touch-icon.png'],
  manifest: {
    name: '나의 다이어리',
    short_name: '다이어리',
    description: '달력 · 타임라인 · to-do · 일기 · 사진을 한곳에',
    lang: 'ko',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f6f3ef',
    theme_color: '#f6f3ef',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,png}'],
    navigateFallback: 'index.html',
    // 글꼴(구글 폰트, Pretendard)도 저장해 두어 인터넷 없이도 같은 모양으로 보이게 한다
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)\/.*/,
        handler: 'CacheFirst',
        options: {
          cacheName: 'fonts',
          expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
    ],
  },
});

// `npm run build:file` → 더블클릭으로 열 수 있는 HTML 파일 하나 (../다이어리.html)
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'file' ? [viteSingleFile()] : [pwa])],
  base: './',
  build: mode === 'file' ? { outDir: 'dist-file', emptyOutDir: true, copyPublicDir: false } : {},
  test: {
    environment: 'node',
    setupFiles: ['./src/test-setup.ts'],
  },
}) as any);
