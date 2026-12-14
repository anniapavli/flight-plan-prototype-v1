// Serves ./dist like Netlify would: case-sensitive paths, 404 for anything missing, logs misses.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const port = Number(process.env.PORT || 4180);
// BASE=/repo-name/ mimics GitHub Pages, which serves the site under a sub-folder.
const base = process.env.BASE || '/';
async function exactCase(file) {
  let dir = root;
  for (const part of path.relative(root, file).split(path.sep)) {
    if (!(await fs.readdir(dir)).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}
http.createServer(async (req, res) => {
  const full = decodeURIComponent((req.url || '/').split('?')[0]);
  if (!full.startsWith(base)) { console.log('404 ' + full); res.writeHead(404); res.end('Not found'); return; }
  const reqPath = '/' + full.slice(base.length);
  const file = path.resolve(root, '.' + reqPath, reqPath.endsWith('/') ? 'index.html' : '');
  try {
    if (!file.startsWith(root) || !(await exactCase(file))) throw new Error('miss');
    const data = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(data);
  } catch { console.log('404 ' + reqPath); res.writeHead(404); res.end('Not found'); }
}).listen(port, () => console.log('dist on port ' + port));
