// Offline WebP encoding only. Builds and CI use the checked-in variants.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const assets = fileURLToPath(new URL('../public/assets/', import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), 'aeroflow-webp-'));
const png = join(temporary, 'decoded.png');
try {
  mkdirSync(join(assets, 'mobile'), { recursive: true });
  for (const name of ['pine-tree', 'grass-texture', 'weathered-rock', 'alpine-rock-v2', 'alpine-snow']) {
    const filename = name + '.webp';
    const tree = name === 'pine-tree';
    execFileSync('dwebp', [join(assets, filename), '-quiet', '-o', png]);
    execFileSync('cwebp', ['-quiet', '-resize', tree ? '512' : '768', '0',
      '-q', tree ? '86' : '82', '-alpha_q', '100', '-m', '6', '-sharp_yuv', png,
      '-o', join(assets, 'mobile', filename)]);
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
