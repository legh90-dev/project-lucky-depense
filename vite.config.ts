import { defineConfig } from 'vite';

export default defineConfig({
  // 상대 경로: GitHub Pages 같은 하위 경로 배포에서도 그대로 동작한다
  base: './',
  server: { host: true },
  build: { chunkSizeWarningLimit: 1600 },
});
