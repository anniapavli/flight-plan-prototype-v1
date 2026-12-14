// Builds the static website for Netlify into ./dist (no bundler, files copied as-is).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const include = ['index.html', 'src', 'design-system', 'artwork'];
const skip = (name) => name === '.DS_Store' || name.endsWith('.md');

async function copy(from, to) {
  const stat = await fs.stat(from);
  if (stat.isDirectory()) {
    await fs.mkdir(to, { recursive: true });
    for (const name of await fs.readdir(from)) {
      if (!skip(name)) await copy(path.join(from, name), path.join(to, name));
    }
  } else {
    await fs.copyFile(from, to);
  }
}

await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out);
for (const item of include) await copy(path.join(root, item), path.join(out, item));

// Make site-root paths ("/artwork/...") relative so the same build works at a domain root
// (Netlify) and under a sub-folder (GitHub Pages: user.github.io/<repo>/). Source files keep
// their root paths for the dev server; only the copies in dist are rewritten.
const rootPath = /(["'(`])\/(src|design-system|artwork)\//g;
async function relativise(file, prefix) {
  const text = await fs.readFile(file, 'utf8');
  const next = text.replace(rootPath, (_, quote, dir) => quote + prefix + dir + '/');
  if (next !== text) await fs.writeFile(file, next);
}
await relativise(path.join(out, 'index.html'), './');
for (const name of await fs.readdir(path.join(out, 'src'))) {
  // JS paths resolve against the page (dist/index.html); CSS urls resolve against dist/src/.
  if (name.endsWith('.js')) await relativise(path.join(out, 'src', name), './');
  if (name.endsWith('.css')) await relativise(path.join(out, 'src', name), '../');
}

// Netlify settings: hash-based routes need no rewrites; cache images, keep code fresh.
await fs.writeFile(path.join(out, 'netlify.toml'), `[[headers]]
  for = "/artwork/*"
  [headers.values]
    Cache-Control = "public, max-age=86400"

[[headers]]
  for = "/design-system/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=86400"
`);
console.log('Built ' + out);
