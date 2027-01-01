import { defineConfig } from 'vitest/config';
import { apiKur, ayarOku } from './sunucu/api.ts';
import { BELIRTEC } from './sunucu/guvenlik.ts';

const ayar = ayarOku();
export default defineConfig({
  server: { host: '127.0.0.1', port: ayar.port, strictPort: true }, build: { assetsInlineLimit: 0 },
  plugins: [{ name: 'arsevan-api', apply: 'serve', configureServer(s) { if (process.env.VITEST) return; const api = apiKur(ayar); s.middlewares.use((i, y, n) => { api(i, y).then((bitti) => { if (!bitti) n(); }, n); }); }, transformIndexHtml: (h) => h.replace('%BELIRTEC%', BELIRTEC).replace('%SISTEM%', process.platform) }],
  test: { include: ['test/*.test.ts'], testTimeout: 5000, retry: 0 },
});
