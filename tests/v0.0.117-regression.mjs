import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const baseUrl = 'http://127.0.0.1:' + port;
const profiles = [
  {
    name: 'Desktop Chromium',
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false
  },
  {
    name: 'Tablet Chromium',
    viewport: { width: 768, height: 1024 },
    deviceScaleFactor: 2,
    isMobile: false,
    hasTouch: true
  },
  {
    name: 'Mobile Chromium',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true
  }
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

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end('Method Not Allowed');
      return;
    }

    const requestUrl = new URL(request.url || '/', baseUrl);
    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch {
      response.writeHead(400);
      response.end('Bad Request');
      return;
    }

    const filePath = resolve(repositoryRoot, '.' + pathname);
    if (filePath !== repositoryRoot && !filePath.startsWith(repositoryRoot + sep)) {
      response.writeHead(403);
      response.end('Forbidden');
      return;
    }

    const info = await stat(filePath);
    if (!info.isFile()) {
      response.writeHead(404);
      response.end('Not Found');
      return;
    }

    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });

    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    response.end(await readFile(filePath));
  } catch (error) {
    response.writeHead(error?.code === 'ENOENT' ? 404 : 500);
    response.end(error?.code === 'ENOENT' ? 'Not Found' : 'Server Error');
  }
});

const requiredPasses = [
  'PC／タブレット／モバイルのviewport',
  'FrameEngine selfTest',
  'ProjectDataEngine selfTest',
  'TimelineEngine selfTest',
  'IndexedDB起動・必要ストア',
  '旧拡張子 .tveproj の拒否',
  '汎用 .zip 拡張子の拒否',
  'schemaVersion欠落・assets欠落の旧JSON移行',
  '旧v0.9.0・29.97fpsデータ移行',
  '実素材Blob付き旧プロジェクト保存・再読込',
  '素材参照付き旧プロジェクトのV2変換',
  'V2シャドウ＋旧形式バックアップ',
  '旧形式バックアップからの復元',
  '.tmeproj ZIP・manifest・素材CRC検証',
  '破損した素材BlobのCRC拒否',
  '.tmeprojインポート・新IDへの素材再割当',
  '素材Blobの内容・サイズ・ライブラリ属性復元',
  '素材参照付きプロジェクトを編集状態へロード',
  'スナップショットUndo／Redo',
  'Timeline change set Undo／Redo',
  'Undo／Redo後のIndexedDB保存・再読込',
  '保存データからの再オープン',
  '一時プロジェクト・素材Blob・ライブラリの後片付け'
];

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

      await page.goto(baseUrl + '/tests/v0.0.117-regression.html', {
        waitUntil: 'domcontentloaded',
        timeout: 60000
      });

      await page.evaluate(width => {
        window.__V0117_EXPECTED_WIDTH__ = width;
      }, profile.viewport.width);

      const suppliedLegacyFile = process.env.TME_PROJECT_FILE;
      if (suppliedLegacyFile) {
        await page.locator('#legacyFile').setInputFiles(suppliedLegacyFile);
      }

      await page.waitForFunction(() => {
        const button = document.querySelector('#run');
        const status = document.querySelector('#status')?.textContent || '';
        return button && !button.disabled && status.includes('読み込みが完了');
      }, undefined, { timeout: 60000 });

      await page.locator('#run').click();

      await page.waitForFunction(() => {
        const status = document.querySelector('#status')?.textContent || '';
        return status.includes('テストが終了しました') || status.includes('テストランナーが異常終了');
      }, undefined, { timeout: 210000 });

      const rows = await page.locator('#results tr').evaluateAll(elements =>
        elements.map(element => ({
          state: element.children[0]?.classList.contains('pass') ? 'pass'
            : element.children[0]?.classList.contains('fail') ? 'fail'
            : 'skip',
          name: element.children[1]?.textContent?.trim() || '',
          detail: element.children[2]?.textContent?.trim() || ''
        }))
      );

      const pass = rows.filter(row => row.state === 'pass');
      const fail = rows.filter(row => row.state === 'fail');
      const skip = rows.filter(row => row.state === 'skip');
      const passedNames = new Set(pass.map(row => row.name));
      const missing = requiredPasses.filter(name => !passedNames.has(name));
      const profileOk = fail.length === 0 && missing.length === 0 && runtimeErrors.length === 0;

      profileResults.push({
        profile: profile.name,
        viewport: profile.viewport,
        deviceScaleFactor: profile.deviceScaleFactor,
        isMobile: profile.isMobile,
        hasTouch: profile.hasTouch,
        summary: { pass: pass.length, fail: fail.length, skip: skip.length },
        rows,
        pageErrors: runtimeErrors,
        missingRequiredPasses: missing,
        ok: profileOk
      });

      if (!profileOk) exitCode = 1;
    } catch (error) {
      profileResults.push({
        profile: profile.name,
        ok: false,
        error: error?.stack || String(error),
        pageErrors: runtimeErrors
      });
      exitCode = 1;
    } finally {
      await context.close();
    }
  }

  console.log(JSON.stringify({
    browser: 'Chromium',
    profiles: profileResults,
    totals: profileResults.reduce((total, profile) => {
      const counts = profile.summary || {};
      total.pass += counts.pass || 0;
      total.fail += counts.fail || 0;
      total.skip += counts.skip || 0;
      return total;
    }, { pass: 0, fail: 0, skip: 0 }),
    result: exitCode === 0 ? 'PASS' : 'FAIL'
  }, null, 2));

  if (exitCode === 0) {
    console.log('V0.0.117 desktop/tablet/mobile regression passed.');
  }
} catch (error) {
  console.error(error?.stack || error);
  exitCode = 1;
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

if (exitCode) process.exitCode = exitCode;
