// Fails the build when any page's HTML is over 14 KB brotli:
// that is roughly what fits in the first TCP round trip, so the first paint needs one trip.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

const LIMIT = 14_000;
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
  console.error(`\nA page is over ${LIMIT} B brotli. Move something out of the first round trip.`);
  process.exit(1);
}
