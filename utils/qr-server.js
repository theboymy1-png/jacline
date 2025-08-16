// utils/qr-server.js - optional lightweight QR web UI
// Call: require('./utils/qr-server')(client, { keepAlive: process.env.KEEP_ALIVE === 'true' })

const http = require('http');
const fs = require('fs');
const path = require('path');
const qrcodeTerminal = require('qrcode-terminal');

module.exports = function initQrServer(client, opts = {}) {
  const keepAlive = Boolean(opts.keepAlive);
  let QR = null;
  try { QR = require('qrcode'); } catch (e) { QR = null; }

  let latestDataUrl = null;
  let latestTs = 0;
  const pngPath = path.join('/tmp', 'jaklin-qr.png');

  client.on('qr', async (qr) => {
    try {
      qrcodeTerminal.generate(qr, { small: true });
      latestTs = Date.now();
      if (QR) {
        try {
          const dataUrl = await QR.toDataURL(qr, { margin: 1, width: 320 });
          latestDataUrl = dataUrl;
          const m = dataUrl.match(/^data:image\/png;base64,(.+)$/);
          if (m) fs.writeFileSync(pngPath, Buffer.from(m[1], 'base64'));
          console.log('[qr-server] QR updated (web UI available if KEEP_ALIVE=true)');
        } catch (e) {
          latestDataUrl = null;
          console.warn('[qr-server] qrcode.toDataURL failed:', e && e.message ? e.message : e);
        }
      } else {
        console.log('[qr-server] qrcode package not installed; serving terminal QR only');
      }
    } catch (e) {
      console.error('[qr-server] qr handler error:', e && e.stack ? e.stack : e);
    }
  });

  if (!keepAlive) {
    console.log('[qr-server] KEEP_ALIVE not true — web QR disabled');
    return { getLatest: () => ({ latestDataUrl, latestTs, pngPath }) };
  }

  const port = Number(process.env.PORT || 3000);
  const htmlPage = (body) => `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head><body style="font-family:system-ui,Arial;background:#071024;color:#e6eef3;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="max-width:480px;width:100%;padding:20px;border-radius:8px;background:#07182a;text-align:center">${body}</div><script>setTimeout(()=>location.reload(),5000)</script></body></html>`;

  const server = http.createServer((req, res) => {
    try {
      if (req.url === '/qr.png') {
        if (fs.existsSync(pngPath)) {
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' });
          fs.createReadStream(pngPath).pipe(res);
          return;
        } else if (latestDataUrl) {
          const buf = Buffer.from(latestDataUrl.split(',')[1], 'base64');
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' });
          res.end(buf);
          return;
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('No QR available yet');
          return;
        }
      }

      if (req.url === '/' || req.url === '/qr') {
        const body = latestDataUrl
          ? `<h2>Scan with WhatsApp</h2><img src="/qr.png" style="max-width:320px;width:100%"/><p style="opacity:.8;font-size:12px">Last: ${new Date(latestTs).toLocaleString()}</p>`
          : `<h2>No QR yet</h2><p style="opacity:.85">Waiting for QR. Check logs for ASCII QR.</p>`;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(htmlPage(body));
        return;
      }

      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, hasQr: !!latestTs, ts: latestTs || null }));
        return;
      }

      res.writeHead(404); res.end('Not found');
    } catch (e) {
      console.error('[qr-server] http error:', e && e.stack ? e.stack : e);
      try { res.writeHead(500); res.end('Server error'); } catch (er) {}
    }
  });

  server.listen(port, () => console.log(`[qr-server] listening on port ${port} — open /qr`));
  return { getLatest: () => ({ latestDataUrl, latestTs, pngPath }) };
};