import http from 'node:http';
import { readFile } from 'node:fs/promises';

const {
  SAP_URL = '', SAP_USER = '', SAP_PASSWORD = '', HOST = '127.0.0.1',
} = process.env;
const PORT = Number(process.env.PORT) || 3000;
const TIMEOUT_MS = Number(process.env.SAP_TIMEOUT_MS) || 20000;
const DEMO = process.argv.includes('--demo');

// Only these files are ever served, so .env can never be requested.
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function getDashboard() {
  if (DEMO) {
    const file = new URL('./sample/dashboard.json', import.meta.url);
    return { ...JSON.parse(await readFile(file, 'utf8')), DEMO: true };
  }
  if (!SAP_URL || !SAP_USER || !SAP_PASSWORD) {
    throw new ApiError(500, 'SAP login is not set. Fill in SAP_URL, SAP_USER and SAP_PASSWORD in .env, then restart the server.');
  }

  let status, text;
  try {
    const res = await fetch(SAP_URL, {
      headers: {
        Accept: 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${SAP_USER}:${SAP_PASSWORD}`).toString('base64'),
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    status = res.status;
    text = await res.text();
  } catch (err) {
    if (err.name === 'TimeoutError') throw new ApiError(504, 'SAP did not reply in time.');
    throw new ApiError(502, `Cannot reach SAP (${err.cause?.code || err.name}).`);
  }

  if (status === 401) throw new ApiError(502, 'SAP rejected the login (401). Check SAP_USER and SAP_PASSWORD.');
  if (status !== 200) throw new ApiError(502, `SAP returned an error (HTTP ${status}).`);

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError(502, 'SAP did not return valid JSON.');
  }
  if (!data?.DAS_SUMMARY || !Array.isArray(data.LIVE_FEED)) {
    throw new ApiError(502, 'SAP reply is missing DAS_SUMMARY or LIVE_FEED.');
  }
  return data;
}

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:",
  });
  res.end(body);
}
const sendJson = (res, status, data) =>
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(data));

const server = http.createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  try {
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Only GET is allowed.' });
    if (path === '/api/dashboard') return sendJson(res, 200, await getDashboard());
    if (!Object.hasOwn(FILES, path)) return sendJson(res, 404, { error: 'Not found.' });
    const [name, type] = FILES[path];
    send(res, 200, type, await readFile(new URL(`./public/${name}`, import.meta.url)));
  } catch (err) {
    console.error(new Date().toISOString(), path, err.message);
    sendJson(res, err.status || 500, {
      error: err instanceof ApiError ? err.message : 'Unexpected server error.',
    });
  }
});

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE'
    ? `Port ${PORT} is already in use. Set another PORT in .env.` : err.message);
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  console.log(`Dashboard${DEMO ? ' (DEMO DATA)' : ''}: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
});
