import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const baseUrl = 'http://127.0.0.1:' + port;
const profiles = [
  { name: 'Desktop Chromium', viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { name: 'Tablet Chromium', viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: false, hasTouch: true },
  { name: 'Mobile Chromium', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
];
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp'
};
const requiredPasses = [
  'IndexedDB transaction abortのロールバックと再試行',
  'ProjectDataEngine移行失敗後の再保存・復旧',
  '同一プロジェクトの並行削除と孤立レコード検査',
  'Music Studio MIDI読込・ローカル保存・再オープン',
  'Music Studio MIDI書き出しとSMFヘッダー検証',
  'Music Studio WAV書き出し・RIFF構造・再デコード'
];

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end('Method Not Allowed');
      return;
    }
    const requestUrl = new URL(request.url || '/', baseUrl);
    let pathname;
    try { pathname = decodeURIComponent(requestUrl.pathname); }
    catch { response.writeHead(400); response.end('Bad Request'); return; }
    const filePath = resolve(repositoryRoot, '.' + pathname);
    if (filePath !== repositoryRoot && !filePath.startsWith(repositoryRoot + sep)) {
      response.writeHead(403); response.end('Forbidden'); return;
    }
    const info = await stat(filePath);
    if (!info.isFile()) { response.writeHead(404); response.end('Not Found'); return; }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    if (request.method === 'HEAD') { response.end(); return; }
    response.end(await readFile(filePath));
  } catch (error) {
    response.writeHead(error?.code === 'ENOENT' ? 404 : 500);
    response.end(error?.code === 'ENOENT' ? 'Not Found' : 'Server Error');
  }
});

let browser;
let exitCode = 0;
const profileResults = [];
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });
  browser = await chromium.launch({ headless: true });

  for (const profile of profiles) {
    const runtimeErrors = [];
    const context = await browser.newContext({
      viewport: profile.viewport,
      deviceScaleFactor: profile.deviceScaleFactor,
      isMobile: profile.isMobile,
      hasTouch: profile.hasTouch,
      serviceWorkers: 'block'
    });
    try {
      const page = await context.newPage();
      page.on('pageerror', error => runtimeErrors.push(error.message));
      await page.goto(baseUrl + '/tests/v0.0.118-regression.html', {
        waitUntil: 'domcontentloaded',
        timeout: 60000
      });
      await page.waitForFunction(() => {
        const button = document.querySelector('#run');
        return button && !button.disabled && window.__V0118_READY__ === true;
      }, undefined, { timeout: 120000 });

      const suppliedLegacyFile = process.env.TME_PROJECT_FILE;
      if (suppliedLegacyFile) {
        await page.frameLocator('#suite').locator('#legacyFile').setInputFiles(suppliedLegacyFile);
      }
      await page.locator('#run').click();
      await page.waitForFunction(() => {
        const status = document.querySelector('#status')?.textContent || '';
        return status.includes('テストが終了しました') || status.includes('テストランナーが異常終了しました');
      }, undefined, { timeout: 360000 });

      const result = await page.evaluate(() => window.__V0118_RESULT__ || null);
      if (!result?.rows?.length) throw new Error('V0.0.118 result payload is missing');
      const passedNames = new Set(result.rows.filter(row => row.state === 'pass').map(row => row.name));
      const missing = requiredPasses.filter(name => !passedNames.has(name));
      const failedRows = result.rows.filter(row => row.state === 'fail');
      const profileOk = failedRows.length === 0 && missing.length === 0 && runtimeErrors.length === 0;
      profileResults.push({
        profile: profile.name,
        viewport: profile.viewport,
        deviceScaleFactor: profile.deviceScaleFactor,
        isMobile: profile.isMobile,
        hasTouch: profile.hasTouch,
        totals: result.totals,
        rows: result.rows,
        pageErrors: runtimeErrors,
        missingRequiredPasses: missing,
        ok: profileOk
      });
      if (!profileOk) exitCode = 1;
    } catch (error) {
      profileResults.push({ profile: profile.name, ok: false, error: error?.stack || String(error), pageErrors: runtimeErrors });
      exitCode = 1;
    } finally {
      await context.close();
    }
  }

  console.log(JSON.stringify({
    browser: 'Chromium',
    scope: 'Desktop / Tablet / Mobile viewport emulation; not physical devices or Safari',
    profiles: profileResults,
    totals: profileResults.reduce((total, profile) => {
      const counts = profile.totals || {};
      total.pass += counts.pass || 0;
      total.fail += counts.fail || 0;
      total.skip += counts.skip || 0;
      return total;
    }, { pass: 0, fail: 0, skip: 0 }),
    result: exitCode === 0 ? 'PASS' : 'FAIL'
  }, null, 2));
  if (exitCode === 0) console.log('V0.0.118 storage and Music Studio regression passed.');
} catch (error) {
  console.error(error?.stack || error);
  exitCode = 1;
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
if (exitCode) process.exitCode = exitCode;
