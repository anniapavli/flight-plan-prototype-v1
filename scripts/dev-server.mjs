import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.pdf':'application/pdf'};
const port = Number(process.env.PORT||4173);
http.createServer(async (req,res)=>{
  try {
    const reqPath=decodeURIComponent((req.url||'/').split('?')[0]);
    const requested=path.resolve(root, '.'+reqPath, reqPath.endsWith('/')?'index.html':'');
    if(requested!==root && !requested.startsWith(root+path.sep)) throw new Error('Forbidden');
    const data=await fs.readFile(requested);
    res.writeHead(200,{'Content-Type':mime[path.extname(requested)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch(err){res.writeHead(err.message==='Forbidden'?403:404);res.end('Not found');}
}).listen(port,()=>console.log(`Flight Plan Test 01: http://localhost:${port}`));
