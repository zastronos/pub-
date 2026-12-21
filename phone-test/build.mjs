// Bundles the page's script and copies the map library beside it. The map library loads its own worker file, so it stays unbundled.
import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';

for (const file of ['maplibre-gl.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css']) {
  await copyFile(`node_modules/maplibre-gl/dist/${file}`, `public/${file}`);
}
await build({
  entryPoints: ['src/main.js'], outfile: 'public/main.js',
  bundle: true, minify: true, format: 'esm', target: 'safari16.4', external: ['./maplibre-gl.mjs'],
});
