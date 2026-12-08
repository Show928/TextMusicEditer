import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const baseUrl = 'http://127.0.0.1:' + port;
const runtimeErrors = [];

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

let browser;
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    serviceWorkers: 'block'
  });
  const page = await context.newPage();
  page.on('pageerror', error => runtimeErrors.push(error.message));

  await page.goto(baseUrl + '/tests/v0.0.116-regression.html', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  await page.waitForFunction(() => {
    const button = document.querySelector('#run');
    const status = document.querySelector('#status')?.textContent || '';
    return button && !button.disabled && status.includes('読み込みが完了');
  }, undefined, { timeout: 60000 });

  await page.locator('#run').click();

  await page.waitForFunction(() => {
    const status = document.querySelector('#status')?.textContent || '';
    return status.includes('テストが終了しました') || status.includes('テストランナーが異常終了');
  }, undefined, { timeout: 190000 });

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
  console.log(JSON.stringify({
    browser: 'Chromium',
    summary: { pass: pass.length, fail: fail.length, skip: skip.length },
    rows,
    pageErrors: runtimeErrors
  }, null, 2));

  const requiredPasses = [
    'FrameEngine selfTest',
    'ProjectDataEngine selfTest',
    'TimelineEngine selfTest',
    'アプリIndexedDBを開く',
    '旧形式プロジェクトをIndexedDBへ保存',
    'プロジェクト文書を再読込',
    '旧データからV2フレーム形式へ変換',
    'V2シャドウと旧形式バックアップ',
    '.tveproj ZIP書き出し／再読込',
    '.tveprojインポートと保存',
    '編集画面で旧プロジェクトを開く',
    '編集操作をUndo／Redo',
    'タイムラインchange setのUndo／Redo',
    'Undo／Redo後の保存・再読込',
    '保存後のプロジェクト再オープン',
    '一時テストデータの後片付け'
  ];
  const passedNames = new Set(pass.map(row => row.name));
  const missing = requiredPasses.filter(name => !passedNames.has(name));

  if (fail.length || missing.length || runtimeErrors.length) {
    console.error('Browser regression failed.', {
      failures: fail.map(row => row.name),
      missingRequiredPasses: missing,
      pageErrors: runtimeErrors
    });
    process.exitCode = 1;
  } else {
    console.log('V0.0.116 Chromium regression passed.');
  }

  await context.close();
} catch (error) {
  console.error(error?.stack || error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
