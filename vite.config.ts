import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      // 本番環境ではルートパスを使用（サブディレクトリにデプロイする場合は変更）
      base: '/',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      build: {
        // ビルド出力の最適化
        outDir: 'dist',
        assetsDir: 'assets',
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
            admin: path.resolve(__dirname, 'admin.html'),
          },
        },
        // ソースマップは本番環境では無効化（セキュリティとパフォーマンスのため）
        sourcemap: false,
        // チャンクサイズの警告を無効化
        chunkSizeWarningLimit: 1000,
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
