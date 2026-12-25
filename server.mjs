// Zero-dependency static server for the built site (dist/).
// Railway runs `npm start`; it injects PORT.
import { createServer } from 'node:http';
import { stat, readFile, readdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { brotliCompress, gzip, constants as zc } from 'node:zlib';
import { promisify } from 'node:util';

const ROOT = resolve('dist');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json',
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.svg', '.webmanifest']);

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'self' https://formsubmit.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

// Text files are compressed once at the strongest setting and kept in memory.
// Compressing per request cost every visitor the wait; now only the first compression of a file does.
const brotli = promisify(brotliCompress);
const gz = promisify(gzip);
const packed = new Map(); // "path|encoding|mtime" -> Promise<Buffer>
function pack(file, enc) {
  const key = `${file.path}|${enc}|${file.mtime.getTime()}`;
  let job = packed.get(key);
  if (!job) {
    job = readFile(file.path).then((buf) =>
      enc === 'br'
        ? brotli(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: zc.BROTLI_MAX_QUALITY, [zc.BROTLI_PARAM_SIZE_HINT]: buf.length } })
        : gz(buf, { level: 9 }),
    );
    job.catch(() => packed.delete(key));
    packed.set(key, job);
  }
  return job;
}

// Compress everything right after start-up, one file at a time, so the first visitor does not wait either.
async function warm(dir = ROOT) {
  let n = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) n += await warm(path);
    else if (COMPRESSIBLE.has(extname(entry.name).toLowerCase())) {
      const s = await stat(path);
      if (s.size <= 1024) continue;
      const file = { path, size: s.size, mtime: s.mtime };
      await pack(file, 'br');
      await pack(file, 'gzip');
      n++;
    }
  }
  return n;
}

async function resolveFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const target = normalize(join(ROOT, decoded));
  // Block path traversal outside dist/
  if (target !== ROOT && !target.startsWith(ROOT + sep)) return null;
  try {
    const s = await stat(target);
    if (s.isFile()) return { path: target, size: s.size, mtime: s.mtime };
    if (s.isDirectory()) {
      const index = join(target, 'index.html');
      const si = await stat(index);
      if (si.isFile()) return { path: index, size: si.size, mtime: si.mtime, dir: true };
    }
  } catch {}
  return null;
}

// HSTS + upgrade-insecure-requests only behind HTTPS (Railway sets X-Forwarded-Proto),
// so local http previews keep working.
function baseHeaders(req) {
  if (req.headers['x-forwarded-proto'] === 'https') {
    return {
      ...SECURITY_HEADERS,
      'Content-Security-Policy': CSP + '; upgrade-insecure-requests',
      'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    };
  }
  return SECURITY_HEADERS;
}

function send(req, res, status, headers, body) {
  res.writeHead(status, { ...baseHeaders(req), ...headers });
  res.end(body);
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(req, res, 405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' }, 'Method Not Allowed');
  }

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return send(req, res, 400, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Bad Request');
  }

  if (url.pathname === '/healthz') {
    return send(req, res, 200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, 'ok');
  }

  const file = await resolveFile(url.pathname);

  // Directory without trailing slash -> redirect so relative URLs resolve.
  if (file?.dir && !url.pathname.endsWith('/')) {
    return send(req, res, 301, { Location: url.pathname + '/' + url.search }, '');
  }

  if (!file) {
    const notFound = join(ROOT, '404.html');
    let body = 'Not Found';
    try {
      body = await readFile(notFound);
    } catch {}
    return send(req, res, 404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, req.method === 'HEAD' ? '' : body);
  }

  const ext = extname(file.path).toLowerCase();
  const type = TYPES[ext] || 'application/octet-stream';
  const immutable = url.pathname.startsWith('/_astro/');
  const headers = {
    'Content-Type': type,
    'Last-Modified': file.mtime.toUTCString(),
    'Cache-Control': immutable
      ? 'public, max-age=31536000, immutable'
      : ext === '.html'
        ? 'public, max-age=0, must-revalidate'
        : 'public, max-age=86400',
  };

  if (req.headers['if-modified-since'] && new Date(req.headers['if-modified-since']) >= new Date(file.mtime.toUTCString())) {
    return send(req, res, 304, headers, '');
  }

  const accept = String(req.headers['accept-encoding'] || '');
  if (COMPRESSIBLE.has(ext) && file.size > 1024) {
    headers['Vary'] = 'Accept-Encoding';
    const enc = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
    if (enc) {
      let body;
      try {
        body = await pack(file, enc);
      } catch {
        return send(req, res, 500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, 'Server error');
      }
      headers['Content-Encoding'] = enc;
      headers['Content-Length'] = body.length;
      res.writeHead(200, { ...baseHeaders(req), ...headers });
      return res.end(req.method === 'HEAD' ? undefined : body);
    }
  }
  // Byte ranges for media: iOS Safari will not play a video without them.
  let range = null;
  {
    headers['Accept-Ranges'] = 'bytes';
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
    if (m && (m[1] || m[2])) {
      let start = m[1] ? Number(m[1]) : Math.max(0, file.size - Number(m[2]));
      let end = m[1] && m[2] ? Math.min(Number(m[2]), file.size - 1) : file.size - 1;
      if (start >= file.size || start > end) {
        return send(req, res, 416, { 'Content-Range': `bytes */${file.size}` }, '');
      }
      range = { start, end };
      headers['Content-Range'] = `bytes ${start}-${end}/${file.size}`;
      headers['Content-Length'] = end - start + 1;
    } else {
      headers['Content-Length'] = file.size;
    }
  }

  res.writeHead(range ? 206 : 200, { ...baseHeaders(req), ...headers });
  if (req.method === 'HEAD') return res.end();
  const stream = range ? createReadStream(file.path, range) : createReadStream(file.path);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
});

server.headersTimeout = 20_000;
server.requestTimeout = 30_000;
server.listen(PORT, HOST, () => {
  console.log(`Serving dist/ on http://${HOST}:${PORT}`);
  const t = Date.now();
  warm().then((n) => console.log(`Pre-compressed ${n} text files in ${Date.now() - t} ms`), (err) => console.error('Pre-compression skipped:', err.message));
});

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)));
