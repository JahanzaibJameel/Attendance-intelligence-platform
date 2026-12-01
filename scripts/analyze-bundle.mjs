// Reproducible bundle attribution using Vite's own build API (no new deps).
// Prints, per output chunk, the transfer size and top contributing packages/modules.
// Run: npm run analyze:bundle
import { build } from 'vite';
import { gzipSync } from 'node:zlib';

const KB = (n) => Math.round(n / 1024);
const budgets = {
  entry: { raw: 340, gzip: 110 },
  dashboard: { raw: 230, gzip: 75 },
  routeFallback: 100,
  motionProxy: { raw: 120, gzip: 40 },
};

const attributionPlugin = {
  name: 'bundle-attribution',
  apply: 'build',
  generateBundle(_options, bundle) {
    const chunks = [];
    for (const [fileName, out] of Object.entries(bundle)) {
      if (out.type !== 'chunk') continue;
      const modules = out.modules ?? {};
      const agg = new Map();
      let moduleBytes = 0;
      for (const [id, meta] of Object.entries(modules)) {
        const bytes = meta.renderedLength || meta.originalLength || 0;
        moduleBytes += bytes;
        const p = id.replace(/\\/g, '/');
        const idx = p.lastIndexOf('node_modules/');
        let key;
        if (idx !== -1) {
          const parts = p.slice(idx + 'node_modules/'.length).split('/');
          key = 'dep:' + (parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0]);
        } else if (p.includes('/src/')) {
          key = 'app:' + p.slice(p.indexOf('/src/') + 1);
        } else {
          key = 'meta:' + (p.split('/').pop() || p);
        }
        agg.set(key, (agg.get(key) || 0) + bytes);
      }
      const top = [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
      chunks.push({
        fileName,
        transferKB: KB(Buffer.byteLength(out.code ?? '')),
        gzipKB: KB(gzipSync(out.code ?? '').byteLength),
        moduleBytesKB: KB(moduleBytes),
        top: top.map(([k, v]) => ({ k, kb: KB(v) })),
      });
    }
    chunks.sort((a, b) => b.transferKB - a.transferKB);
    console.log('\n=== Bundle attribution (per chunk, JS) ===');
    for (const c of chunks) {
      console.log(`\n# ${c.fileName}  raw≈${c.transferKB}KB  gzip≈${c.gzipKB}KB  (source≈${c.moduleBytesKB}KB)`);
      for (const t of c.top) console.log(`   ${String(t.kb).padStart(6)} KB  ${t.k}`);
    }
    console.log('\n(raw and gzip values use 1024-byte KB; gzip is measured from emitted JS)');
    const entry = chunks.find((chunk) => chunk.fileName.startsWith('assets/index-'));
    const dashboard = chunks.find((chunk) => chunk.fileName.startsWith('assets/DashboardPage-'));
    const violations = [];
    if (entry && entry.transferKB > budgets.entry.raw) violations.push(`entry chunk ${entry.transferKB}KB exceeds ${budgets.entry.raw}KB raw`);
    if (entry && entry.gzipKB > budgets.entry.gzip) violations.push(`entry chunk ${entry.gzipKB}KB exceeds ${budgets.entry.gzip}KB gzip`);
    if (dashboard && dashboard.transferKB > budgets.dashboard.raw) violations.push(`Dashboard chunk ${dashboard.transferKB}KB exceeds ${budgets.dashboard.raw}KB raw`);
    if (dashboard && dashboard.gzipKB > budgets.dashboard.gzip) violations.push(`Dashboard chunk ${dashboard.gzipKB}KB exceeds ${budgets.dashboard.gzip}KB gzip`);
    const motionProxy = chunks.find((chunk) => chunk.fileName.startsWith('assets/proxy-'));
    if (motionProxy && motionProxy.transferKB > budgets.motionProxy.raw) violations.push(`motion proxy ${motionProxy.transferKB}KB exceeds ${budgets.motionProxy.raw}KB raw`);
    if (motionProxy && motionProxy.gzipKB > budgets.motionProxy.gzip) violations.push(`motion proxy ${motionProxy.gzipKB}KB exceeds ${budgets.motionProxy.gzip}KB gzip`);
    for (const chunk of chunks) {
      if (!chunk.fileName.startsWith('assets/index-') && !chunk.fileName.startsWith('assets/DashboardPage-') && !chunk.fileName.startsWith('assets/proxy-') && !chunk.fileName.includes('node_modules') && chunk.transferKB > budgets.routeFallback) {
        violations.push(`${chunk.fileName} ${chunk.transferKB}KB exceeds fallback route budget ${budgets.routeFallback}KB`);
      }
    }
    if (violations.length) {
      console.error(`\nBundle budget violations:\n- ${violations.join('\n- ')}`);
      process.exitCode = 1;
    } else {
      console.log('\nBundle budgets passed.');
    }
  },
};

await build({
  logLevel: 'warn',
  configFile: 'vite.config.ts',
  plugins: [attributionPlugin],
});
