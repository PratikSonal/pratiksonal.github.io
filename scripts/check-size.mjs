// Fails the build when any page's HTML is over 16 KB brotli:
// the first TCP round trip carries about 14.6 KB, so a page near the limit needs a second one for its last part.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

const LIMIT = 16_000;
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.html')) files.push(p);
  }
})('dist');

let failed = false;
for (const file of files) {
  const size = brotliCompressSync(readFileSync(file)).length;
  const ok = size <= LIMIT;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(size).padStart(6)} B  ${file}`);
}
if (failed) {
  console.error(`\nA page is over ${LIMIT} B brotli. Trim it to keep the first paint fast.`);
  process.exit(1);
}
