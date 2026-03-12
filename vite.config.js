import { defineConfig } from 'vite';

export default defineConfig({
  // 개발 서버 설정
  server: {
    port: 5173,
    open: true, // 브라우저 자동 열기
    host: true  // 네트워크 접근 허용
  },
  
  // 빌드 설정
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild', // esbuild는 기본값이며 terser보다 빠름
    rollupOptions: {
      output: {
        manualChunks: {
          'three': ['three']
        }
      }
    }
  },
  
  // 최적화 설정
  optimizeDeps: {
    include: ['three']
  }
});
