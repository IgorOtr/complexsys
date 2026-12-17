// Servidor local com as mesmas regras de rota do deploy/nginx.conf:
//   /index.html -> 301 /      /servicos.html -> 301 /servicos
//   /servicos/  -> 301 /servicos   /servicos -> servicos.html   inexistente -> 404.html (404)
// Uso: npm run dev  (porta 4173, ou PORT=xxxx npm run dev)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT) || 4173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// Só o que vai para o deploy é servido.
const PUBLIC = /^\/(assets\/(css|js|images)\/|favicon\.ico$|robots\.txt$|sitemap\.xml$|site\.webmanifest$)/;

async function isFile(path) {
  try { return (await stat(path)).isFile(); } catch { return false; }
}

function redirect(res, location) {
  res.writeHead(301, { Location: location });
  res.end();
}

async function send(res, file, status = 200) {
  const body = await readFile(file);
  res.writeHead(status, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(body);
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const qs = url.search;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { path = '/'; }

  if (path === '/index.html' || path === '/index') return redirect(res, '/' + qs);
  const html = path.match(/^\/(.+)\.html$/);
  if (html) return redirect(res, '/' + html[1] + qs);
  if (path.length > 1 && path.endsWith('/')) return redirect(res, path.replace(/\/+$/, '') + qs);

  const safe = normalize(path).replace(/^([/\\])+/, '');
  if (safe.split(sep).includes('..')) return send(res, join(ROOT, '404.html'), 404);

  if (path === '/') return send(res, join(ROOT, 'index.html'));
  if (PUBLIC.test(path) && await isFile(join(ROOT, safe))) return send(res, join(ROOT, safe));
  if (!safe.includes('/') && safe !== '404' && await isFile(join(ROOT, safe + '.html'))) {
    return send(res, join(ROOT, safe + '.html'));
  }
  return send(res, join(ROOT, '404.html'), 404);
}).listen(PORT, () => {
  console.log(`ComplexSys em http://localhost:${PORT}`);
});
