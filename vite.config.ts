import http from 'node:http';
import https from 'node:https';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** public 内の .php を静的配信せず、DEV_API_TARGET へ転送する */
function devApiProxyPlugin(apiOrigin: string): Plugin {
  const origin = apiOrigin?.trim() || 'http://127.0.0.1:8080';
  return {
    name: 'dev-api-proxy',
    apply: 'serve',
    enforce: 'pre',
    configureServer(server) {
      const hint =
        origin.startsWith('http://127.0.0.1') || origin.startsWith('http://localhost')
          ? '別ターミナルで npm run dev:api を実行するか、.env.development の DEV_API_TARGET を https://sakurai-tekko.jp にしてください。'
          : 'API の参照先を確認してください。';

      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/api/')) return next();

        const target = new URL(url, origin);
        const transport = target.protocol === 'https:' ? https : http;
        const isLocalApi =
          target.hostname === '127.0.0.1' || target.hostname === 'localhost';
        // 本番 API 参照時: ブラウザの Origin が localhost のままだと POST が 403 になるため差し替える
        const fwdHeaders: Record<string, string | string[] | undefined> = {
          ...req.headers,
          host: target.host,
        };
        if (!isLocalApi) {
          fwdHeaders.origin = target.origin;
          fwdHeaders.referer = `${target.origin}/`;
        }
        const proxyReq = transport.request(
          {
            protocol: target.protocol,
            hostname: target.hostname,
            port: target.port || (target.protocol === 'https:' ? 443 : 80),
            path: target.pathname + target.search,
            method: req.method,
            headers: fwdHeaders,
          },
          (proxyRes) => {
            res.statusCode = proxyRes.statusCode ?? 502;
            for (const [k, v] of Object.entries(proxyRes.headers)) {
              if (v !== undefined) res.setHeader(k, v);
            }
            proxyRes.pipe(res);
          },
        );
        proxyReq.on('error', () => {
          if (res.headersSent) return;
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              ok: false,
              message: `API に接続できません（${origin}）。${hint}`,
            }),
          );
        });
        req.pipe(proxyReq);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const devApiTarget = env.DEV_API_TARGET?.trim() || 'http://127.0.0.1:8080';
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
      plugins: [react(), devApiProxyPlugin(devApiTarget)],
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
