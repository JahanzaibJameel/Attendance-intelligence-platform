// Reproducible bundle attribution using Vite's own build API (no new deps).
// Prints, per output chunk, the transfer size and top contributing packages/modules.
// Run: npm run analyze:bundle
import { build } from 'vite';

const KB = (n) => Math.round(n / 1024);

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
        moduleBytesKB: KB(moduleBytes),
        top: top.map(([k, v]) => ({ k, kb: KB(v) })),
      });
    }
    chunks.sort((a, b) => b.transferKB - a.transferKB);
    console.log('\n=== Bundle attribution (per chunk, JS) ===');
    for (const c of chunks) {
      console.log(`\n# ${c.fileName}  transfer≈${c.transferKB}KB  (source≈${c.moduleBytesKB}KB)`);
      for (const t of c.top) console.log(`   ${String(t.kb).padStart(6)} KB  ${t.k}`);
    }
    console.log('\n(note: gzip applies on the wire; these are transfer/source bytes pre-compression)');
  },
};

await build({
  logLevel: 'warn',
  configFile: 'vite.config.ts',
  plugins: [attributionPlugin],
});
process.exit(0);
