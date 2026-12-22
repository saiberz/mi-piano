// Mi Piano: HTTPS static server for the local network (no dependencies).
//   https://<mac-ip>:8443  -> the app (mic + MIDI need HTTPS)
//   http://<mac-ip>:8080   -> setup page to download the CA certificate for the tablet;
//                             every other path redirects to HTTPS.
//   http://localhost:8080  -> the app over plain HTTP (localhost counts as secure; for testing on the Mac)
import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(DIR, 'public');
const CERTS = path.join(DIR, 'certs');
const HTTPS_PORT = Number(process.env.PORT || 8443);
const HTTP_PORT = Number(process.env.HTTP_PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
};

function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function hostOnly(req) {
  const host = req.headers.host || 'localhost';
  return host.replace(/:\d+$/, '');
}

const isLocalhost = (h) => h === 'localhost' || h === '127.0.0.1' || h === '[::1]';

function setupPage(host) {
  const appUrl = `https://${host}:${HTTPS_PORT}/`;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Mi Piano: configuración</title>
<style>body{font-family:system-ui,sans-serif;max-width:680px;margin:2rem auto;padding:0 1rem;line-height:1.5}
a.btn{display:inline-block;background:#6c3ce0;color:#fff;padding:.8rem 1.2rem;border-radius:12px;text-decoration:none;font-weight:700;margin:.3rem 0}
code{background:#eee;padding:.1rem .3rem;border-radius:4px}</style></head><body>
<h1>🎹 Mi Piano: configurar la tableta</h1>
<p>Esto lo hace un adulto, una sola vez.</p>
<ol>
<li><a class="btn" href="/rootCA.crt">1. Descargar el certificado</a><br>
Luego: <b>Ajustes → Seguridad → Cifrado y credenciales → Instalar un certificado → Certificado de CA</b>
y elige <code>rootCA.crt</code> de Descargas.</li>
<li><a class="btn" href="${appUrl}">2. Abrir Mi Piano</a><br>
Si no aparece ninguna advertencia de seguridad, el certificado funcionó. Permite el <b>micrófono</b> cuando lo pida.</li>
<li>En Chrome: menú ⋮ → <b>Agregar a la pantalla principal</b>.</li>
<li>En Family Link: Chrome → <b>Permitir solo sitios aprobados</b> → agrega <code>${appUrl}</code>.</li>
</ol></body></html>`;
}

function httpHandler(req, res) {
  const host = hostOnly(req);
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/rootCA.crt') {
    const ca = path.join(CERTS, 'rootCA.pem'); // public CA certificate only, never the key
    if (!fs.existsSync(ca)) return res.writeHead(404).end('Falta certs/rootCA.pem: ejecuta npm run certs');
    res.writeHead(200, {
      'Content-Type': 'application/x-x509-ca-cert',
      'Content-Disposition': 'attachment; filename="rootCA.crt"',
    });
    return fs.createReadStream(ca).pipe(res);
  }
  if (isLocalhost(host)) return serveStatic(req, res);
  if (url.pathname === '/' || url.pathname === '/setup') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(setupPage(host));
  }
  res.writeHead(302, { Location: `https://${host}:${HTTPS_PORT}${req.url}` }).end();
}

function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

const certFile = path.join(CERTS, 'cert.pem');
const keyFile = path.join(CERTS, 'key.pem');

http.createServer(httpHandler).listen(HTTP_PORT, '0.0.0.0');

if (fs.existsSync(certFile) && fs.existsSync(keyFile)) {
  https
    .createServer({ cert: fs.readFileSync(certFile), key: fs.readFileSync(keyFile) }, serveStatic)
    .listen(HTTPS_PORT, '0.0.0.0');
  console.log('🎹 Mi Piano is running');
  for (const ip of lanAddresses()) {
    console.log(`   Tablet app:    https://${ip}:${HTTPS_PORT}/`);
    console.log(`   Tablet setup:  http://${ip}:${HTTP_PORT}/   (download the CA certificate)`);
  }
} else {
  console.log('⚠️  No certificates in certs/: run `npm run certs`. Serving HTTP only.');
}
console.log(`   On this Mac:   http://localhost:${HTTP_PORT}/`);
