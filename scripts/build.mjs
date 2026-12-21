import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';
import sharp from 'sharp';

const manifest = JSON.parse(await readFile('extension/manifest.json', 'utf8'));
await mkdir('extension/icons', { recursive: true });
await mkdir('dist', { recursive: true });
for (const [size, file] of Object.entries(manifest.icons)) {
  await sharp('scripts/icon.svg', { density: 288 })
    .resize(Number(size)).png().toFile('extension/' + file);
}

// Only ship files referenced by the manifest.
const files = ['manifest.json', ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap(({ js, css }) => [...js, ...css])];
const archive = {};
for (const file of files) archive[file] = await readFile('extension/' + file);
const path = 'dist/copy-youtube-transcript-' + manifest.version + '.zip';
await writeFile(path, zipSync(archive, { mtime: new Date(2026, 0, 1) }));
console.log(path);
