import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4174);
const allowed = new Set([
  '/index.html',
  '/tests/v0.0.117-regression.html',
  '/tests/v0.0.118-regression.html',
  '/tests/v0.0.119-compatibility.html'
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end('Method Not Allowed');
      return;
    }
    const url = new URL(req.url || '/', 'http://127.0.0.1:' + port);
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); }
    catch { res.writeHead(400); res.end('Bad Request'); return; }
    if (pathname === '/') pathname = '/tests/v0.0.119-compatibility.html';
    if (!allowed.has(pathname)) { res.writeHead(404); res.end('Not Found'); return; }
    const path = resolve(root, '.' + pathname);
    if (!path.startsWith(root + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
    const info = await stat(path);
    if (!info.isFile()) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, {
      'Content-Type': types[extname(path).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD') { res.end(); return; }
    res.end(await readFile(path));
  } catch (error) {
    res.writeHead(error?.code === 'ENOENT' ? 404 : 500);
    res.end(error?.code === 'ENOENT' ? 'Not Found' : 'Server Error');
  }
});

server.listen(port, host, () => {
  console.log('V0.0.119 local device test server: http://127.0.0.1:' + port + '/');
  if (host === '0.0.0.0' || host === '::') {
    console.log('LAN URLs (accessible to devices on the same network):');
    for (const interfaces of Object.values(networkInterfaces())) {
      for (const item of interfaces || []) {
        if (item.family === 'IPv4' && !item.internal) {
          console.log('  http://' + item.address + ':' + port + '/tests/v0.0.119-compatibility.html');
        }
      }
    }
  } else {
    console.log('Loopback-only binding. To allow a trusted LAN device, set HOST=0.0.0.0 explicitly.');
  }
  console.log('Only index.html and the three V0.0.117–V0.0.119 test pages are served.');
  console.log('Stop with Ctrl+C. This is HTTP; Web Crypto SHA-256 may be unavailable on remote devices.');
});
