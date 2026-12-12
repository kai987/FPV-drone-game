import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const test = base.extend<{ appErrors: string[] }>({
  appErrors: [async ({ page, context }, use) => {
    const errors: string[] = [];
    page.on('pageerror', error => { errors.push(error.message); console.error('[browser exception]', error.message); });
    page.on('console', message => {
      if (message.type() === 'error') { errors.push(message.text()); console.error('[browser error]', message.text()); }
    });
    // The game itself is local. Fonts must not make CI depend on third-party network access.
    await context.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
    await context.addInitScript(() => {
      try { if (!localStorage.getItem('aeroflow-language')) localStorage.setItem('aeroflow-language', 'en'); } catch { /* Storage fallback is tested separately. */ }
    });
    await use(errors);
    expect(errors, 'no JavaScript errors or WebGL shader compilation errors').toEqual([]);
  }, { auto: true }],
});

const canvas = (page: Page) => page.locator('canvas[data-flight-core="rust-wasm"]');
async function ready(page: Page) {
  // On a CPU renderer, shader warmup can take the full startup budget.
  // Allow a second interval only after two maps have finished, in any order.
  if (process.env.CI) {
    await expect(canvas(page)).toHaveAttribute('data-preloaded-maps', /[^,]+,[^,]+/, { timeout: 100_000 });
  }
  await expect(canvas(page)).toHaveAttribute('data-preloaded-maps', 'valley,factory,harbor,desert,downtown,mountains', { timeout: 100_000 });
  await expect(canvas(page)).toHaveAttribute('data-graphics-state', 'ready');
  await expect(page.locator('.scene-loading')).toHaveCount(0);
}
const number = async (page: Page, id: string) => Number(await page.getByTestId(id).textContent());
const preferenceKey = 'aeroflow:preferences';

const expandFlightSettings = (page: Page) => page.getByRole('button', { name: 'Expand flight settings', exact: true });
const collapseFlightSettings = (page: Page) => page.getByRole('button', { name: 'Collapse flight settings', exact: true });
const flightViewHeight = async (page: Page) => (await page.getByTestId('viewport').boundingBox())!.height;
const elapsedSeconds = async (page: Page) => {
  const [minutes, seconds] = (await page.getByTestId('timer').textContent())!.split(':');
  return Number(minutes) * 60 + Number(seconds);
};

test('flight settings preserve desktop access and enlarge the small-screen view without interrupting touch flight', async ({ page, context }, info) => {
  if (info.project.name === 'chromium-touch') await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/'); await ready(page);

  const desert = page.getByLabel('Switch to Red Dune Desert', { exact: true });
  if (info.project.name === 'chromium-desktop') {
    await expect(expandFlightSettings(page)).toBeHidden();
    await expect(collapseFlightSettings(page)).toBeHidden();
    await expect(desert).toBeVisible();

    await page.setViewportSize({ width: 360, height: 640 });
    await expect(collapseFlightSettings(page)).toHaveAttribute('aria-expanded', 'true');
    await collapseFlightSettings(page).click();
    await expect(expandFlightSettings(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(desert).toBeHidden();
    await expect(page.locator('.launch-button')).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 960 });
    await expect(expandFlightSettings(page)).toBeHidden();
    await expect(collapseFlightSettings(page)).toBeHidden();
    await expect(desert).toBeVisible();
    await desert.click();
    await expect(canvas(page)).toHaveAttribute('data-map-id', 'desert');
    await expect(canvas(page)).toHaveAttribute('data-graphics-state', 'ready');
    return;
  }

  await expect(collapseFlightSettings(page)).toHaveAttribute('aria-expanded', 'true');
  const controlledId = await collapseFlightSettings(page).getAttribute('aria-controls');
  expect(controlledId, 'disclosure identifies the controlled settings panel').toBeTruthy();
  const panel = page.locator(`[id=${JSON.stringify(controlledId)}]`);
  await expect(panel).not.toHaveCSS('display', 'none');
  await expect(desert).toBeVisible();
  await desert.click();
  await page.getByRole('button', { name: 'Free flight', exact: true }).click();
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'desert');
  const expandedHeight = await flightViewHeight(page);

  await collapseFlightSettings(page).click();
  await expect(expandFlightSettings(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveCSS('display', 'none');
  await expect(desert).toBeHidden();
  await expect(page.locator('#flight-settings-summary')).toBeVisible();
  await expect(page.locator('#flight-settings-summary')).toContainText('Desert');
  await expect(page.locator('.launch-button')).toBeVisible();
  await expect.poll(() => flightViewHeight(page)).toBeGreaterThanOrEqual(expandedHeight + 100);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'desert');

  // Traverse the surrounding controls; a visually collapsed panel must also be
  // absent from the keyboard sequence rather than retaining hidden map buttons.
  await expandFlightSettings(page).focus();
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab');
    expect(await panel.evaluate(element => element.contains(document.activeElement))).toBe(false);
  }

  await expandFlightSettings(page).click();
  await expect(panel).not.toHaveCSS('display', 'none');
  await expect(desert).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.launch-button').click();
  await expect(expandFlightSettings(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveCSS('display', 'none');
  await expect.poll(() => elapsedSeconds(page)).toBeGreaterThan(1);
  const beforeReopening = await elapsedSeconds(page);

  const beforeMenuBounds = (await page.locator('.touch-gesture-controls').boundingBox())!;
  const menuTouch = await context.newCDPSession(page);
  try {
    await menuTouch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{
      x: beforeMenuBounds.x + beforeMenuBounds.width * 0.35,
      y: beforeMenuBounds.y + beforeMenuBounds.height * 0.65, id: 1,
    }] });
    await expect(page.locator('.touch-gesture-flight')).toHaveCount(1);
    await expandFlightSettings(page).click();
    await expect(page.locator('.touch-gesture-flight')).toHaveCount(0);
  } finally {
    await menuTouch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await menuTouch.detach();
  }
  await expect(panel).not.toHaveCSS('display', 'none');
  await expect(page.locator('.pause-panel')).toHaveCount(0);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'desert');
  await expect(canvas(page)).toHaveAttribute('data-graphics-state', 'ready');
  const afterReopening = await elapsedSeconds(page);
  expect(afterReopening).toBeGreaterThanOrEqual(beforeReopening);
  await expect.poll(() => elapsedSeconds(page)).toBeGreaterThan(afterReopening);
  await collapseFlightSettings(page).click();

  await page.setViewportSize({ width: 844, height: 390 });
  await expect(expandFlightSettings(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveCSS('display', 'none');
  const controls = page.locator('.touch-gesture-controls');
  await expect(controls).toBeVisible();
  const bounds = (await controls.boundingBox())!;
  const point = { x: bounds.x + bounds.width * 0.4, y: bounds.y + bounds.height * 0.65, id: 1 };
  const cdp = await context.newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await expect(page.locator('.touch-gesture-flight')).toHaveCount(1);
    await expect.poll(() => number(page, 'speed'), { timeout: 20_000 }).toBeGreaterThan(20);
    // Rotation while a finger is down must release its input, even before the
    // browser sends touchEnd at the old viewport coordinates.
    await page.setViewportSize({ width: 360, height: 640 });
    await expect(page.locator('.touch-gesture-flight')).toHaveCount(0);
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  }
  await expect.poll(() => number(page, 'speed'), { timeout: 20_000 }).toBeLessThan(15);
  await expect(expandFlightSettings(page)).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

  await page.locator('.mobile-pause').click();
  await expect(page.locator('.pause-panel')).toBeVisible();
  await info.attach('mobile-flight-settings-collapsed', { body: await page.screenshot(), contentType: 'image/png' });
  await page.locator('.pause-panel').getByRole('button', { name: 'Return to start', exact: true }).click();
  if (await expandFlightSettings(page).isVisible()) await expandFlightSettings(page).click();
  await page.getByLabel('Switch to Sea Port', { exact: true }).click();
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'harbor');
  await expect(page.getByTestId('timer')).toHaveText('00:00.00');
});

test('all six maps render with day/night switching and urban minimap navigation', async ({ page }, info) => {
  await page.goto('/'); await ready(page);
  await expect(page).toHaveTitle('AEROFLOW — FPV drone playground');
  const night = page.getByLabel('Switch to night', { exact: true });
  const day = page.getByLabel('Switch to day', { exact: true });
  const frames = async () => Number(await canvas(page).getAttribute('data-rendered-frames'));
  for (const [id, name] of [['valley', 'Pine Valley'], ['factory', 'Iron Works'], ['harbor', 'Sea Port'],
    ['desert', 'Red Dune Desert'], ['downtown', 'City Centre'], ['mountains', 'Alpine Ridges']]) {
    await page.getByLabel(`Switch to ${name}`, { exact: true }).click();
    await expect(canvas(page)).toHaveAttribute('data-map-id', id);
    if (id === 'factory' || id === 'harbor' || id === 'downtown') {
      const surface = page.locator('.minimap-pan-surface');
      const layer = surface.locator('.minimap-base-layer');
      const roads = layer.locator('path').first();
      await expect(roads).toHaveAttribute('d', /^M/);
      expect(await surface.locator('rect').count()).toBeLessThan(20);
      const path = await roads.getAttribute('d');
      const original = await layer.getAttribute('transform');
      await surface.press('=');
      await expect(layer).not.toHaveAttribute('transform', original!);
      const zoomed = await layer.getAttribute('transform');
      await surface.press('ArrowRight');
      await expect(layer).not.toHaveAttribute('transform', zoomed!);
      expect(await roads.getAttribute('d')).toBe(path);
      await surface.press('Home');
      await expect(page.locator('.geographic-minimap')).toHaveAttribute('data-map-mode', 'follow');
    }
    // Exercise both pointer and keyboard activation of the shared toggle.
    // Check the next frame explicitly instead of relying on click stability
    // checks to give the software renderer time to draw the new lighting.
    for (const [button, next] of [[night, day], [day, night]]) {
      await expect(button).toBeVisible();
      if (id === 'valley') await button.click();
      else await button.press('Enter');
      await expect(next).toBeVisible();
      const previous = await frames();
      await expect.poll(frames, { timeout: 60_000 }).toBeGreaterThan(previous);
    }
  }
  await info.attach('alpine-day', { body: await canvas(page).screenshot(), contentType: 'image/png' });
});

test('malformed or unavailable preference storage never prevents map preparation', async ({ page, context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('aeroflow:preferences', '{broken');
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'aeroflow:preferences') throw new DOMException('Storage is disabled', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await page.goto('/'); await ready(page);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'valley');
  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('This browser cannot save settings.');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('practice awards one pad once, pauses the score and clears it on restart', async ({ page, context }, info) => {
  const touch = info.project.name === 'chromium-touch';
  await context.addInitScript(({ key, touch }) => {
    localStorage.setItem(key, JSON.stringify({
      version: 1, mode: 'free', droneId: touch ? 'guardian' : 'freestyle',
      cameraMode: 'bomb', windSettings: { strength: 'calm', direction: 0 },
    }));
  }, { key: preferenceKey, touch });
  await page.goto('/'); await ready(page);
  await page.locator('.launch-button').click();
  const panel = page.getByTestId('practice-panel');
  if (touch) {
    const cdp = await context.newCDPSession(page);
    const button = (await panel.locator('button').boundingBox())!;
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{
        x: button.x + button.width / 2, y: button.y + button.height / 2, id: 1,
      }] });
      await expect(panel).toHaveAttribute('data-score', '100', { timeout: 60_000 });
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    }
    // Changing HUD siblings must never leave duplicate flight controls behind.
    await expect(page.locator('.touch-gesture-controls')).toHaveCount(1);
    await expect(page.locator('.touch-aim-controls')).toHaveCount(1);
    const chain = (await page.getByTestId('practice-chain').boundingBox())!;
    const hint = (await page.locator('.touch-gesture-hint').boundingBox())!;
    expect(chain.y + chain.height).toBeLessThanOrEqual(hint.y);
  } else {
    await page.keyboard.press('b');
    await expect(panel).toHaveAttribute('data-score', '100', { timeout: 60_000 });
  }
  await expect(panel).toHaveAttribute('data-hits', '1');
  await expect(page.getByTestId('practice-chain')).toContainText('×1');
  await page.keyboard.press('Escape');
  await expect(page.locator('.practice-summary')).toContainText('100');
  await expect(page.locator('.touch-gesture-controls')).toHaveCount(0);
  await page.keyboard.press('r');
  await expect(panel).toHaveAttribute('data-score', '0');
  await expect(page.getByTestId('practice-chain')).toHaveCount(0);
});

test('preferences survive a reload, quality really applies, build identity agrees, and reset retains personal records', async ({ page, context, request }, info) => {
  await context.addInitScript(() => {
    const Original = window.AudioContext;
    Object.defineProperty(window, '__audioContextsCreated', { value: 0, writable: true });
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        const owner = window as unknown as { __audioContextsCreated: number };
        owner.__audioContextsCreated++;
      }
    };
  });
  await page.goto('/'); await ready(page);
  await page.getByLabel('Switch to City Centre', { exact: true }).click();
  await page.getByRole('button', { name: 'Free flight', exact: true }).click();
  await page.getByLabel('Switch to night', { exact: true }).click();
  await page.locator('.view-toggle').click();
  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Flight preferences', exact: true });
  const version = await (await request.get('/version.json')).json();
  await expect(settings.getByTestId('build-info')).toContainText(version.buildId);
  expect(version.sourceFingerprint).toMatch(/^[a-f0-9]{64}$/);
  await settings.getByRole('combobox', { name: 'Graphics quality', exact: true }).selectOption('low');
  await settings.getByLabel('Control sensitivity', { exact: true }).press('End');
  await settings.getByLabel('Hold-to-accelerate time', { exact: true }).press('Home');
  await settings.getByLabel('Reverse vertical dragging', { exact: true }).check();
  await settings.getByLabel('Game sound', { exact: true }).check();
  await settings.getByRole('button', { name: 'Apply settings', exact: true }).click();
  await ready(page);
  await expect(canvas(page)).toHaveAttribute('data-quality-preset', 'low');
  const budget = JSON.parse((await canvas(page).getAttribute('data-graphics-budget'))!);
  expect(budget.panoramaResolution).toBe(3548); expect(budget.shadowMapSize).toBe(0);
  await page.getByLabel('Switch to Alpine Ridges', { exact: true }).click();
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'mountains');
  await info.attach('alpine-low-quality', { body: await canvas(page).screenshot(), contentType: 'image/png' });
  await page.getByLabel('Switch to City Centre', { exact: true }).click();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), preferenceKey);
  expect(saved).toMatchObject({ version: 1, mapId: 'downtown', mode: 'free', night: true, cameraMode: 'bomb',
    sound: true, qualityPreset: 'low', touch: { sensitivity: 2, accelerationMs: 500, invertVertical: true } });
  for (const transient of ['position', 'ammo', 'elapsed', 'checkpoint']) expect(saved).not.toHaveProperty(transient);
  await page.reload(); await ready(page);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'downtown');
  await expect(canvas(page)).toHaveAttribute('data-quality-preset', 'low');
  await expect(page.getByLabel('Switch to day', { exact: true })).toBeVisible();
  await expect(page.getByTestId('timer')).toHaveText('00:00.00');
  expect(await page.evaluate(() => (window as unknown as { __audioContextsCreated: number }).__audioContextsCreated)).toBe(0);
  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  await expect(settings.getByLabel('Control sensitivity', { exact: true })).toHaveValue('2');
  await expect(settings.getByLabel('Hold-to-accelerate time', { exact: true })).toHaveValue('500');
  await expect(settings.getByLabel('Reverse vertical dragging', { exact: true })).toBeChecked();
  await info.attach('preferences', { body: await page.screenshot(), contentType: 'image/png' });
  await page.evaluate(() => localStorage.setItem('aeroflow:v5:best:valley:freestyle:assisted:calm', '42'));
  await settings.getByRole('button', { name: 'Reset all preferences', exact: true }).click();
  await ready(page);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'valley');
  await expect(canvas(page)).toHaveAttribute('data-quality-preset', 'auto');
  expect(await page.evaluate(() => localStorage.getItem('aeroflow:v5:best:valley:freestyle:assisted:calm'))).toBe('42');
});

test('changing resolution in flight preserves the current run and defers scene detail until reset', async ({ page }, info) => {
  await page.goto('/'); await ready(page);
  await page.getByLabel('Switch to City Centre', { exact: true }).click();
  await page.getByRole('button', { name: 'Start flight', exact: true }).click();
  const altitude = await number(page, 'altitude');
  await page.keyboard.down('Space');
  try { await expect.poll(() => number(page, 'altitude')).toBeGreaterThan(altitude + 5); }
  finally { await page.keyboard.up('Space'); }
  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  const original = await canvas(page).elementHandle();
  if (!original) throw new Error('Flight canvas is missing');
  const originalWidth = await canvas(page).evaluate(el => (el as HTMLCanvasElement).width);
  const timer = page.getByTestId('timer');
  const pausedTime = await timer.innerText();
  const pausedHeight = await number(page, 'altitude');
  const settings = page.getByRole('dialog', { name: 'Flight preferences' });
  await settings.getByRole('combobox', { name: 'Graphics quality', exact: true }).selectOption('low');
  await settings.getByRole('button', { name: 'Apply settings' }).click();

  await expect(page.locator('.pause-panel')).toBeVisible();
  await expect(timer).toHaveText(pausedTime);
  expect(await number(page, 'altitude')).toBe(pausedHeight);
  expect(await original.evaluate(el => el.isConnected)).toBe(true);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'downtown');
  const ratio = await page.evaluate(() => Math.min(1, devicePixelRatio * 0.75));
  await expect(canvas(page)).toHaveAttribute('data-pixel-ratio', String(ratio));
  expect(JSON.parse((await canvas(page).getAttribute('data-graphics-budget'))!).maxPixelRatio).toBe(ratio);
  const width = await canvas(page).evaluate(el => (el as HTMLCanvasElement).width);
  expect(width).toBeLessThanOrEqual(originalWidth);
  expect(Math.abs(width - await canvas(page).evaluate(el => el.getBoundingClientRect().width) * ratio)).toBeLessThan(2);
  await info.attach('paused-after-resolution-change', { body: await page.screenshot(), contentType: 'image/png' });

  await page.locator('.pause-panel').getByRole('button', { name: 'Resume flight' }).click();
  await expect.poll(() => timer.innerText()).not.toBe(pausedTime);
  if (info.project.name === 'chromium-desktop') {
    await page.keyboard.press('r');
    await expect(canvas(page)).toHaveAttribute('data-quality-preset', 'low');
    await ready(page);
    await expect(canvas(page)).toHaveAttribute('data-render-mode', 'active');
    await expect(canvas(page)).toHaveAttribute('data-map-id', 'downtown');
    expect(JSON.parse((await canvas(page).getAttribute('data-graphics-budget'))!).shadowMapSize).toBe(0);
    expect(await original.evaluate(el => el.isConnected)).toBe(false);
    await expect(timer).not.toHaveText('00:00.00');
  }
  await page.keyboard.press('Escape');
  await page.locator('.pause-panel').getByRole('button', { name: 'Return to start' }).click();
  await expect(canvas(page)).toHaveAttribute('data-quality-preset', 'low');
  await ready(page);
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'downtown');
  await expect(timer).toHaveText('00:00.00');
  await original.dispose();
});

test('graphics context loss retains the flight and recovers without automatically resuming', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.getByRole('button', { name: 'Free flight', exact: true }).click();
  await page.getByRole('button', { name: 'Start flight', exact: true }).click();
  await expect(page.getByTestId('timer')).not.toHaveText('00:00.00');
  const extension = await canvas(page).evaluateHandle(element => {
    const gl = (element as HTMLCanvasElement).getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (!extension) throw new Error('This browser must expose WEBGL_lose_context for the recovery test');
    return extension;
  });
  await extension.evaluate(value => value.loseContext());
  await expect(canvas(page)).toHaveAttribute('data-graphics-state', 'lost');
  const pausedTime = await page.getByTestId('timer').textContent();
  await extension.evaluate(value => value.restoreContext());
  await expect(canvas(page)).toHaveAttribute('data-graphics-state', 'ready', { timeout: 60_000 });
  await expect(page.locator('.pause-panel')).toBeVisible();
  await expect(page.getByTestId('timer')).toHaveText(pausedTime!);
  await page.locator('.pause-panel').getByRole('button', { name: 'Resume flight', exact: true }).click();
  await expect(page.locator('.pause-panel')).toHaveCount(0);
  await extension.dispose();
});

test('all graphics presets render alpine shaders after rebuilding the six-map cache', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Desktop covers the explicit high-memory override');
  await page.goto('/'); await ready(page);
  await page.getByLabel('Switch to Alpine Ridges', { exact: true }).click();
  for (const preset of ['low', 'medium', 'high']) {
    await page.getByRole('button', { name: 'Open settings', exact: true }).click();
    const settings = page.getByRole('dialog', { name: 'Flight preferences', exact: true });
    await settings.getByRole('combobox', { name: 'Graphics quality', exact: true }).selectOption(preset);
    await settings.getByRole('button', { name: 'Apply settings', exact: true }).click();
    await expect(canvas(page)).toHaveAttribute('data-quality-preset', preset);
    await ready(page);
    await expect(canvas(page)).toHaveAttribute('data-map-id', 'mountains');
    const budget = JSON.parse((await canvas(page).getAttribute('data-graphics-budget'))!);
    expect(budget.alpineDetail).toBe(preset);
    await info.attach(`alpine-${preset}`, { body: await canvas(page).screenshot(), contentType: 'image/png' });
  }
});

test('the hangar renders a model and keyboard flight pauses and resumes in the mountains', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.getByLabel('Switch to Alpine Ridges', { exact: true }).click();
  await expect(canvas(page)).toHaveAttribute('data-map-id', 'mountains');
  await page.locator('.drone-hangar-toggle').click();
  const hangar = page.getByRole('dialog');
  await expect(hangar).toBeVisible();
  // The preview creates its own WebGL context after the dialog opens. Wait
  // for that renderer, then check that a real canvas replaced the placeholder.
  const preview = hangar.locator('.drone-preview-canvas');
  await expect(preview).toHaveAttribute('aria-busy', 'false', { timeout: 60_000 });
  await expect(preview.locator('canvas')).toBeVisible();
  await hangar.getByRole('button', { name: 'Close hangar', exact: true }).click();
  await expect(hangar).toHaveCount(0);
  await page.getByRole('button', { name: 'Free flight', exact: true }).click();
  await page.getByRole('button', { name: 'Start flight', exact: true }).click();
  const startAltitude = await number(page, 'altitude');
  await page.keyboard.down('Space');
  try { await expect.poll(() => number(page, 'altitude')).toBeGreaterThan(startAltitude + 3); }
  finally { await page.keyboard.up('Space'); }
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause-panel')).toBeVisible();
  await page.locator('.pause-panel').getByRole('button', { name: 'Resume flight', exact: true }).click();
  await expect(page.locator('.pause-panel')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('.pause-panel').getByRole('button', { name: 'Return to start', exact: true }).click();
  await expect(page.getByTestId('timer')).toHaveText('00:00.00');
});

test('landscape touch devices keep the mobile texture budget and gestures release their axes', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'chromium-touch', 'Requires a coarse primary pointer and real touch events');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/'); await ready(page);
  const budget = JSON.parse((await canvas(page).getAttribute('data-graphics-budget'))!);
  expect(budget.panoramaResolution).toBe(3548);
  const images = await page.evaluate(() => performance.getEntriesByType('resource')
    .map(entry => new URL(entry.name).pathname).filter(path => path.endsWith('.webp')));
  expect(images.filter(path => path.includes('/assets/mobile/'))).toHaveLength(5);
  expect(images.filter(path => path.endsWith('/pine-tree.webp'))).toHaveLength(1);
  expect(budget.maxPixelRatio).toBeLessThanOrEqual(1.25);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Free flight', exact: true }).click();
  await page.getByRole('button', { name: 'Start flight', exact: true }).click();
  const controls = page.locator('.touch-gesture-controls');
  await expect(controls).toBeVisible();
  const bounds = (await controls.boundingBox())!;
  const point = { x: bounds.x + bounds.width * 0.35, y: bounds.y + bounds.height * 0.58, id: 1 };
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  try {
    await expect(page.locator('.touch-gesture-flight')).toHaveCount(1);
    await expect.poll(() => number(page, 'speed'), { timeout: 20_000 }).toBeGreaterThan(20);
  } finally { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  await expect(page.locator('.touch-gesture-flight')).toHaveCount(0);
  await expect.poll(() => number(page, 'speed'), { timeout: 20_000 }).toBeLessThan(15);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await cdp.detach();
  // The gesture assertions run in flight. Capture the evidence after pausing so
  // SwiftShader's continuous flight frames do not compete with the screenshot.
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause-panel')).toBeVisible();
  await info.attach('touch-flight-paused', { body: await page.screenshot(), contentType: 'image/png' });
});
