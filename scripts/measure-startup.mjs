import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const build = JSON.parse(await readFile(new URL('../dist/version.json', import.meta.url), 'utf8'));
const server = await preview({
  root, configFile: false, logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, headers: { 'Cache-Control': 'public, max-age=3600' } },
});
const url = 'http://127.0.0.1:' + server.httpServer.address().port;
const samples = { first: [], revisit: [] };
let browser;
try {
  browser = await chromium.launch({ channel: 'chromium' });
  for (let pair = 0; pair < 3; pair++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
      isMobile: true, hasTouch: true });
    try {
      for (const visit of ['first', 'revisit']) {
        const page = await context.newPage();
        const session = await context.newCDPSession(page);
        await session.send('Network.enable');
        // Interception through Playwright routing would disable the HTTP cache.
        await session.send('Network.setBlockedURLs', { urls: ['*://fonts.googleapis.com/*', '*://fonts.gstatic.com/*'] });
        await session.send('Network.emulateNetworkConditions', { offline: false, latency: 40,
          downloadThroughput: 10_000_000 / 8, uploadThroughput: 10_000_000 / 8 });
        await page.addInitScript(() => {
          function observe() {
            const canvas = document.querySelector('canvas[data-flight-core]');
            if (canvas?.dataset.graphicsState === 'ready'
              && canvas.dataset.preloadedMaps === 'valley,factory,harbor,desert,downtown,mountains'
              && canvas.dataset.loadingMetrics && document.querySelector('.launch-button:enabled')) {
              performance.mark('six-maps-playable');
            } else requestAnimationFrame(observe);
          }
          requestAnimationFrame(observe);
        });
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => performance.getEntriesByName('six-maps-playable').length > 0, null, { timeout: 120_000 });
        const result = await page.evaluate(() => {
          const metrics = JSON.parse(document.querySelector('canvas[data-flight-core]').dataset.loadingMetrics);
          const resources = performance.getEntriesByType('resource').filter(item => new URL(item.name).origin === location.origin);
          return {
            playableMs: Math.round(performance.getEntriesByName('six-maps-playable')[0].startTime),
            initMs: metrics.total, textureReadyMs: metrics.phases.textures.duration,
            mapPrepareMs: Object.fromEntries(Object.entries(metrics.phases)
              .filter(([key]) => key.endsWith('.gpu')).map(([key, phase]) => [key.split('.')[0], phase.duration])),
            transferBytes: resources.reduce((sum, item) => sum + item.transferSize, 0),
            cachedResources: resources.filter(item => item.transferSize === 0 && item.decodedBodySize > 0).length,
          };
        });
        samples[visit].push(result);
        console.log(JSON.stringify({ pair: pair + 1, visit, ...result }));
        await page.close();
      }
    } finally { await context.close(); }
  }
  const median = (rows) => rows.map(row => row.playableMs).sort((a, b) => a - b)[1];
  console.log(JSON.stringify({ buildId: build.buildId, chromium: browser.version(),
    medianMs: { first: median(samples.first), revisit: median(samples.revisit) } }));
} finally {
  await browser?.close();
  await server.close();
}
