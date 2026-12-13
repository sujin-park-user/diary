import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:file` → 더블클릭으로 열 수 있는 HTML 파일 하나 (../다이어리.html)
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'file' ? [viteSingleFile()] : [])],
  base: './',
  build: mode === 'file' ? { outDir: 'dist-file', emptyOutDir: true } : {},
  test: {
    environment: 'node',
    setupFiles: ['./src/test-setup.ts'],
  },
}) as any);
