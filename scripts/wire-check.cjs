// Optional test with a loopback HTTPS server and an isolated browser. No VRChat traffic.
const fs = require('node:fs/promises');
const path = require('node:path');
const https = require('node:https');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { loadPlaywright, root } = require('./browser-lib.cjs');
const manifest = require('../manifest.json');
const { avatar, avatarId, userId } = require('../tests/helpers.cjs');

(async () => {
  await fs.mkdir(path.join(root, '.test-artifacts'), { recursive: true });
  const dir = await fs.mkdtemp(path.join(root, '.test-artifacts/ua-wire-'));
  // Ephemeral self-signed certificate for this loopback-only test. No OS trust-store changes.
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const tlv = (tag, value) => {
    const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value);
    let length = Buffer.from([bytes.length]);
    if (bytes.length >= 128) {
      let hex = bytes.length.toString(16); if (hex.length % 2) hex = '0' + hex;
      const size = Buffer.from(hex, 'hex'); length = Buffer.concat([Buffer.from([128 + size.length]), size]);
    }
    return Buffer.concat([Buffer.from([tag]), length, bytes]);
  };
  const seq = (...items) => tlv(0x30, Buffer.concat(items));
  const oid = hex => tlv(6, Buffer.from(hex, 'hex'));
  const algorithm = seq(oid('2a864886f70d01010b'), Buffer.from([5, 0]));
  const name = seq(tlv(0x31, seq(oid('550403'), tlv(12, 'vrchat.com'))));
  const utc = date => tlv(23, date.toISOString().slice(2, 19).replace(/[T:-]/g, '') + 'Z');
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  const sans = seq(tlv(0x82, 'vrchat.com'), tlv(0x82, 'api.vrchat.cloud'));
  const extensions = tlv(0xa3, seq(seq(oid('551d11'), tlv(4, sans))));
  const tbs = seq(tlv(0xa0, tlv(2, [2])), tlv(2, [1]), algorithm, name,
    seq(utc(new Date(Date.now() - 60000)), utc(new Date(Date.now() + 86400000))), name, spki, extensions);
  const signature = crypto.sign('sha256', tbs, privateKey);
  const certificate = seq(tbs, algorithm, tlv(3, Buffer.concat([Buffer.from([0]), signature])));
  const pem = '-----BEGIN CERTIFICATE-----\n' + certificate.toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END CERTIFICATE-----\n';
  assert.equal(new crypto.X509Certificate(pem).verify(publicKey), true);
  const fingerprint = crypto.createHash('sha256').update(spki).digest('base64');
  const observed = [];
  let requireMarkedRequests = false, selected = '';
  const server = https.createServer({ key: privateKey.export({ type: 'pkcs8', format: 'pem' }), cert: pem }, (req, res) => {
    const url = new URL(req.url, 'https://vrchat.com');
    observed.push({ path: url.pathname, query: url.search, method: req.method, ua: req.headers['user-agent'] || '' });
    if (url.pathname === '/home') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end('<!doctype html><title>Fictional session</title><p>Local fixture only</p>');
    }
    const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Credentials': 'true' };
    if (requireMarkedRequests && !url.searchParams.has('vrc_dashboard_client')) {
      res.writeHead(401, headers); return res.end('{}');
    }
    if (req.method === 'PUT' && url.pathname === `/api/1/avatars/${avatarId(1)}/select`) {
      selected = avatarId(1); res.writeHead(204); return res.end();
    }
    const value = url.pathname === '/api/1/auth/user' ? { id: userId, currentAvatar: selected }
      : url.pathname === '/api/1/avatars' ? [avatar(1)]
      : url.pathname === `/api/1/avatars/${avatarId(1)}` ? { ...avatar(1), authorId: userId } : [];
    res.writeHead(200, headers); res.end(JSON.stringify(value));
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  let context;
  try {
    context = await loadPlaywright().chromium.launchPersistentContext(path.join(dir, 'profile'), {
      headless: true, timeout: 20000, ignoreDefaultArgs: ['--disable-extensions'],
      args: ['--enable-unsafe-extension-debugging', '--no-proxy-server',
        `--ignore-certificate-errors-spki-list=${fingerprint}`,
        `--host-resolver-rules=MAP vrchat.com 127.0.0.1:${port},MAP api.vrchat.cloud 127.0.0.1:${port},MAP * ~NOTFOUND`],
      ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {})
    });
    const cdp = await context.browser().newBrowserCDPSession();
    context.on('requestfailed', req => console.log('FIXTURE_NETWORK_ERROR', req.url(), req.failure()?.errorText));
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: root });
    const worker = context.serviceWorkers().find(w => w.url().startsWith(`chrome-extension://${id}/`)) || await context.waitForEvent('serviceworker');
    await worker.evaluate(() => prepareHeaders());
    const page = await context.newPage();
    await page.goto(`chrome-extension://${id}/dashboard.html`);
    const direct = await page.evaluate(() => chrome.runtime.sendMessage({ type: 'SYNC_CURRENT' }));
    if (!direct.ok) console.log('FIXTURE_DIAGNOSTIC', JSON.stringify({ port, observed, direct }));
    assert.equal(direct.ok, true, direct.error);
    const identifier = `VRChatAvatarDashboard/${manifest.version} https://github.com/honomin3`;
    const background = observed.filter(r => r.path.startsWith('/api/1/'));
    console.log('Background User-Agent received by fixture:', background[0]?.ua);
    assert.ok(background.length > 0 && background.every(r => r.ua === identifier), 'Background requests must identify the app');
    const website = await context.newPage();
    await website.goto('https://vrchat.com/home');
    requireMarkedRequests = true;
    const job = await page.evaluate(() => chrome.runtime.sendMessage({ type: 'START_FETCH' }));
    assert.equal(job.ok, true, job.error);
    for (let n = 0; n < 300; n++) {
      const result = await page.evaluate(() => chrome.storage.local.get('vrcAvatarFetchJob'));
      if (result.vrcAvatarFetchJob?.status === 'error') throw Error(result.vrcAvatarFetchJob.error);
      if (result.vrcAvatarFetchJob?.status === 'complete') break;
      await new Promise(r => setTimeout(r, 100));
    }
    const change = await page.evaluate(id => chrome.runtime.sendMessage({ type: 'WEAR_AVATAR', id }), avatarId(1));
    assert.equal(change.ok, true, change.error); assert.equal(change.value.verified, true);
    const marked = observed.filter(r => r.query.includes('vrc_dashboard_client='));
    console.log('Website User-Agent received by fixture:', marked[0]?.ua);
    assert.ok(marked.length > 0 && marked.every(r => r.ua.startsWith('Mozilla/') && r.ua.includes(identifier)), 'Website-origin extension requests must append app identification');
    assert.equal(marked.filter(r => r.method === 'PUT').length, 1);
    await website.evaluate(() => fetch('/api/1/auth/user?fixture_unmarked=1').then(r => r.status));
    const official = observed.find(r => r.query === '?fixture_unmarked=1');
    assert.ok(official && !official.ua.includes(identifier), 'Unmarked website requests must keep their normal browser identity');
    console.log('Local HTTPS server verified real outgoing User-Agent headers, including one avatar selection; no VRChat connection was made.');
  } finally {
    if (context) await context.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
