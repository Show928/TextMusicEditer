import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 4174);
const origin = 'http://127.0.0.1:' + port;
const profiles = [
  { name: 'Desktop', viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { name: 'Tablet', viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: false, hasTouch: true },
  { name: 'Mobile', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
];
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'
};
const required = [
  'ブラウザー／端末情報', 'viewport・端末エミュレーション', 'レスポンシブページ横はみ出し',
  'localStorage一時保存・削除', 'IndexedDB一時DB保存・再読込・削除',
  'File／Blob読み込みAPI', 'Web Audio WAVの生成・再デコード'
];
const server = createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }); res.end('Method Not Allowed'); return;
    }
    const url = new URL(req.url || '/', origin);
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { res.writeHead(400); res.end('Bad Request'); return; }
    const path = resolve(root, '.' + pathname);
    if (path !== root && !path.startsWith(root + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
    const info = await stat(path);
    if (!info.isFile()) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, {
      'Content-Type': mime[extname(path).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD') { res.end(); return; }
    res.end(await readFile(path));
  } catch (error) {
    res.writeHead(error?.code === 'ENOENT' ? 404 : 500);
    res.end(error?.code === 'ENOENT' ? 'Not Found' : 'Server Error');
  }
});

let browser;
let exitCode = 0;
const outputs = [];
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });
  browser = await chromium.launch({ headless: true });
  const projectFilePath = process.env.TME_PROJECT_FILE || '';
  for (const profile of profiles) {
    const pageErrors = [];
    const context = await browser.newContext({
      viewport: profile.viewport, deviceScaleFactor: profile.deviceScaleFactor,
      isMobile: profile.isMobile, hasTouch: profile.hasTouch, serviceWorkers: 'block'
    });
    try {
      const page = await context.newPage();
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto(origin + '/tests/v0.0.119-compatibility.html?profile=' + profile.name, {
        waitUntil: 'domcontentloaded', timeout: 60000
      });
      await page.waitForFunction(() => window.__V0119_READY__ === true && !document.querySelector('#run')?.disabled,
        undefined, { timeout: 180000 });
      if (projectFilePath) {
        await page.locator('#legacyFile').setInputFiles(projectFilePath);
      } else {
        // Generate a synthetic project JSON fixture from the app's own regression API.
        // This exercises the visible file input and nested iframe handoff without pretending it is a user file.
        const fixtureJson = await page.evaluate(() => {
          const v118 = document.getElementById('suite')?.contentWindow;
          const v117 = v118?.document?.getElementById('suite')?.contentWindow;
          const app = v117?.document?.getElementById('app')?.contentWindow;
          const api = app?.__V0117Regression;
          if (!api) throw new Error('V0.0.117 regression API is not available for the synthetic JSON fixture');
          return JSON.stringify(api.createLegacyFixture());
        });
        await page.locator('#legacyFile').setInputFiles({
          name: 'ci-synthetic-legacy-project.json',
          mimeType: 'application/json',
          buffer: Buffer.from(fixtureJson, 'utf8')
        });
        await page.evaluate(() => { window.__V0119_SYNTHETIC_FILE__ = true; });
      }
      await page.locator('#run').click();
      await page.waitForFunction(() => {
        const output = window.__V0119_RESULT__;
        return !!output?.rows?.length;
      }, undefined, { timeout: 420000 });
      const result = await page.evaluate(() => window.__V0119_RESULT__);
      const failed = result.rows.filter(row => row.state === 'fail');
      const filePathRequired = projectFilePath ? [] : [
        '選択JSONの事前構造確認',
        '選択ファイルのSHA-256記録',
        'V0.0.117実ファイル検査への受け渡し',
        'V0.0.118 / V0.0.117 / CI合成旧JSONファイルの保存・移行',
        'V0.0.118 / V0.0.117 / CI合成.tmeprojファイルのインポート・素材Blob復元'
      ];
      const missing = [...required, ...filePathRequired].filter(name =>
        !result.rows.some(row => row.name === name && row.state === 'pass')
      );
      const ok = failed.length === 0 && missing.length === 0 && pageErrors.length === 0;
      outputs.push({
        profile: profile.name, viewport: profile.viewport, dpr: profile.deviceScaleFactor,
        touchEmulation: profile.hasTouch, totals: result.totals,
        rows: result.rows, missingRequiredPasses: missing, pageErrors, ok
      });
      if (!ok) exitCode = 1;
    } catch (error) {
      outputs.push({ profile: profile.name, ok: false, error: error?.stack || String(error), pageErrors });
      exitCode = 1;
    } finally {
      await context.close();
    }
  }
  console.log(JSON.stringify({
    browser: 'Headless Chromium',
    scope: 'Desktop / Tablet / Mobile viewport and touch emulation; not physical devices or Safari',
    actualProjectFileSupplied: !!projectFilePath,
    syntheticJsonFixtureUsed: !projectFilePath,
    profiles: outputs,
    totals: outputs.reduce((acc, item) => {
      acc.pass += item.totals?.pass || 0; acc.fail += item.totals?.fail || 0; acc.skip += item.totals?.skip || 0;
      return acc;
    }, { pass: 0, fail: 0, skip: 0 }),
    result: exitCode === 0 ? 'PASS' : 'FAIL'
  }, null, 2));
} catch (error) {
  console.error(error?.stack || error); exitCode = 1;
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
if (exitCode) process.exitCode = exitCode;
