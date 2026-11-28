// Jednoduchý lokální server bez závislostí: node serve.js [port]
// Hra pak běží na http://localhost:8080 a načítá soubory z assets/.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +process.argv[2] || 8080, ROOT = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.json': 'application/json' };
http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {   // při lokálním vývoji přepošle žebříček na server/server.js (port 8091)
    const pr = http.request({ host: '127.0.0.1', port: 8091, path: req.url, method: req.method, headers: req.headers }, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    pr.on('error', () => { res.writeHead(502); res.end('{"error":"API neběží (node server/server.js)"}'); });
    return req.pipe(pr);
  }
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Pustina běží na http://localhost:${PORT}`));
