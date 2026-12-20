import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const hasGallery = existsSync('dist/client/component-preview/index.html');

test('the corner mascot mounts once on wide screens and answers clicks', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  let animationRequests = 0;
  page.on('request', request => { if (/octopus\.json/.test(request.url())) animationRequests += 1; });
  await page.goto('/posts/');
  const octopus = page.locator('#inky-lottie svg');
  await expect(octopus).toBeVisible();
  const mascot = page.locator('#inky-mascot');
  await expect(mascot).toHaveAttribute('aria-expanded', 'false');
  await mascot.click();
  const bubble = page.locator('#inky-bubble');
  await expect(bubble).toHaveClass(/visible/);
  await expect(mascot).toHaveAttribute('aria-expanded', 'true');
  const first = (await page.locator('#inky-text').textContent())?.trim();
  expect(first).toBeTruthy();
  await mascot.click();
  const second = (await page.locator('#inky-text').textContent())?.trim();
  expect(second).not.toBe(first);
  // Clicking elsewhere closes the bubble; the octopus stays surfaced.
  await page.locator('h1').first().click();
  await expect(bubble).not.toHaveClass(/visible/);
  await expect(mascot).toHaveAttribute('aria-expanded', 'false');
  await expect(mascot).toHaveClass(/activated/);
  // Escape closes it too and leaves the keyboard on the mascot.
  await mascot.focus();
  await page.keyboard.press('Enter');
  await expect(bubble).toHaveClass(/visible/);
  await page.keyboard.press('Escape');
  await expect(bubble).not.toHaveClass(/visible/);
  await expect(mascot).toHaveAttribute('aria-expanded', 'false');
  await expect(mascot).toBeFocused();
  expect(animationRequests).toBe(1);

  // Client navigation replaces the document; the replacement must initialize too.
  await page.locator('main a[href*="saving-a-markdown-file"]').click();
  await expect(page.locator('article')).toBeVisible();
  await expect(page.locator('#inky-lottie svg')).toBeVisible();
  await page.locator('#inky-mascot').click();
  await expect(page.locator('#inky-bubble')).toHaveClass(/visible/);
  expect(animationRequests).toBe(2);
  expect(errors).toEqual([]);
});

test('the corner mascot is a still picture until the page has loaded', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  // Hold the animation back to observe the state every visitor starts in.
  let release: () => void = () => {};
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(/octopus\.json/, async route => { await held; await route.continue(); });
  const scripts: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
  await page.goto('/posts/', { waitUntil: 'domcontentloaded' });
  const poster = page.locator('#inky-mascot img.inky-poster');
  await expect(poster).toBeVisible();
  expect(await poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.locator('#inky-container')).not.toHaveClass(/inky-animated/);
  // No script the page asks for up front carries the animation library.
  const html = await (await page.request.get('/posts/')).text();
  const eager = [...html.matchAll(/<script[^>]+src="([^"]+)"/g), ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map(match => match[1]);
  expect(eager.filter(url => /lottie/i.test(url))).toEqual([]);
  // He answers before the animation exists.
  await page.locator('#inky-mascot').click();
  await expect(page.locator('#inky-bubble')).toHaveClass(/visible/);
  release();
  await expect(page.locator('#inky-lottie svg')).toBeVisible();
  await expect(poster).toBeHidden();
  expect(scripts.some(url => /lottie/i.test(url))).toBe(true);
});

test('reduced motion keeps the corner mascot still and downloads no animation', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 844 } });
  const page = await context.newPage();
  const requests: string[] = [];
  page.on('request', request => { if (/octopus\.json|lottie/i.test(request.url())) requests.push(request.url()); });
  await page.goto('/posts/');
  const mascot = page.locator('#inky-mascot');
  await expect(mascot.locator('img.inky-poster')).toBeVisible();
  await mascot.hover();
  await mascot.click();
  await expect(page.locator('#inky-bubble')).toHaveClass(/visible/);
  await expect(page.locator('#inky-text')).not.toBeEmpty();
  await page.waitForTimeout(500);
  await expect(mascot.locator('img.inky-poster')).toBeVisible();
  expect(requests).toEqual([]);
  await context.close();
});

test('the corner mascot can be hidden, stays hidden and comes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/posts/');
  const container = page.locator('#inky-container');
  const show = page.getByRole('button', { name: 'Show Inky' });
  await expect(show).toBeHidden();
  // The control is reachable from the keyboard, right after the mascot.
  await page.locator('#inky-mascot').focus();
  await page.keyboard.press('Tab');
  const hide = page.getByRole('button', { name: 'Hide Inky' });
  await expect(hide).toBeFocused();
  await expect(hide).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect(container).toBeHidden();
  await expect(show).toBeFocused();

  // The choice survives a reload and client navigation, and loads no animation.
  const requests: string[] = [];
  page.on('request', request => { if (/octopus\.json/.test(request.url())) requests.push(request.url()); });
  await page.reload();
  await expect(container).toBeHidden();
  await expect(show).toBeVisible();
  await page.locator('main a[href*="saving-a-markdown-file"]').click();
  await expect(page.locator('article')).toBeVisible();
  await expect(page.locator('#inky-container')).toBeHidden();
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);

  await page.getByRole('button', { name: 'Show Inky' }).click();
  await expect(page.locator('#inky-container')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show Inky' })).toBeHidden();
  await expect(page.locator('#inky-mascot')).toBeFocused();
  await page.locator('#inky-mascot').click();
  await expect(page.locator('#inky-bubble')).toHaveClass(/visible/);
  await page.reload();
  await expect(page.locator('#inky-container')).toBeVisible();
  expect(errors).toEqual([]);
});

test('hiding the corner mascot works when storage is blocked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    });
  });
  await page.goto('/posts/');
  await page.locator('#inky-mascot').hover();
  await page.getByRole('button', { name: 'Hide Inky' }).click();
  await expect(page.locator('#inky-container')).toBeHidden();
  // Without storage the choice still follows client navigation.
  await page.locator('main a[href*="saving-a-markdown-file"]').click();
  await expect(page.locator('article')).toBeVisible();
  await expect(page.locator('#inky-container')).toBeHidden();
  expect(errors).toEqual([]);
});

test('narrow screens never download the animation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on('request', request => { if (/octopus\.json|lottie/i.test(request.url())) requests.push(request.url()); });
  await page.goto('/posts/');
  await page.getByRole('heading', { name: 'Blog', exact: true }).waitFor();
  await expect(page.locator('#inky-container')).toBeHidden();
  expect(requests).toEqual([]);
});

for (const width of [1280, 390]) {
  test(`the inline demo works with the keyboard at ${width}px`, async ({ page }) => {
    test.skip(!hasGallery, 'Component gallery is excluded from live builds');
    await page.setViewportSize({ width, height: 844 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/component-preview/');
    const demo = page.locator('inky-demo');
    await demo.scrollIntoViewIfNeeded();
    const mascot = demo.getByRole('button', { name: 'Ask Inky for the next comment' });
    await expect(mascot).toBeEnabled();
    await expect(demo.locator('[data-inky-lottie] svg')).toBeVisible();
    const speech = demo.locator('[data-inky-speech]');
    const first = (await speech.textContent())?.trim();
    expect(first).toBeTruthy();

    const next = demo.getByRole('button', { name: 'Next →' });
    const prev = demo.getByRole('button', { name: '← Previous' });
    await expect(next).toBeEnabled();
    await expect(prev).toBeDisabled();

    await mascot.focus();
    await page.keyboard.press('Enter');
    await expect(demo).toHaveClass(/is-active/);
    const second = (await speech.textContent())?.trim();
    const seen = new Set([first, second]);
    await next.focus();
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Enter');
      seen.add((await speech.textContent())?.trim());
    }
    // Five fallback jokes, each once, then an exhausted line.
    expect(seen.size).toBe(5);
    await expect(demo.locator('[data-inky-status]')).toContainText('Comment 5 of 5');
    await next.click();
    await expect(demo.locator('[data-inky-status]')).toContainText('All 5 comments used');
    // Previous walks back through what he already said.
    await prev.click();
    await expect(demo.locator('[data-inky-status]')).toContainText('Comment 5 of 5');
    for (let i = 0; i < 4; i++) await prev.click();
    await expect(speech).toHaveText(first!);
    await expect(prev).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('the inline demo keeps its first line and poster without JavaScript', async ({ browser }) => {
  test.skip(!hasGallery, 'Component gallery is excluded from live builds');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/component-preview/');
  const demo = page.locator('inky-demo');
  await expect(demo.locator('[data-inky-speech]')).not.toBeEmpty();
  await expect(demo.locator('img.poster')).toBeVisible();
  await expect(demo.getByRole('button', { name: 'Ask Inky for the next comment' })).toBeDisabled();
  await context.close();
});

test('reduced motion keeps the poster and skips the animation download', async ({ browser }) => {
  test.skip(!hasGallery, 'Component gallery is excluded from live builds');
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1000, height: 844 } });
  const page = await context.newPage();
  const requests: string[] = [];
  page.on('request', request => { if (/octopus\.json/.test(request.url())) requests.push(request.url()); });
  await page.goto('/component-preview/');
  const demo = page.locator('inky-demo');
  await demo.scrollIntoViewIfNeeded();
  const mascot = demo.getByRole('button', { name: 'Ask Inky for the next comment' });
  await expect(mascot).toBeEnabled();
  await mascot.click();
  await expect(demo).toHaveClass(/is-active/);
  await expect(demo.locator('img.poster')).toBeVisible();
  expect(requests).toEqual([]);
  await context.close();
});

test('on a heckled post the mascot follows the cursor and heckles the section under it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/posts/2026/07/2026-07-17_saving-a-markdown-file/');
  const heckles: { section: string; comment: string }[] = await page
    .locator('#inky-heckles')
    .evaluate(el => JSON.parse(el.textContent ?? '[]'));
  expect(heckles.length).toBeGreaterThan(1);
  await expect(page.locator('#inky-lottie svg')).toBeVisible();
  const container = page.locator('#inky-container');
  await expect(container).toHaveClass(/inky-roaming/);

  const target = heckles.find(h => h.section !== 'intro')!;
  const heading = page.locator(`#${target.section}`);
  await heading.scrollIntoViewIfNeeded();
  await heading.hover();
  const bubble = page.locator('#inky-bubble');
  await expect(bubble).toHaveClass(/visible/);
  await expect(page.locator('#inky-text')).toHaveText(target.comment);
  await expect(page.locator('#inky-source')).toBeHidden();
  const top = await container.evaluate(el => parseFloat(getComputedStyle(el).top));
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThanOrEqual(844 - 200);

  // Entering the intro speaks its line; returning to the first section does not repeat it.
  const intro = heckles.find(h => h.section === 'intro')!;
  await page.locator('article h1').first().hover();
  await expect(page.locator('#inky-text')).toHaveText(intro.comment);
  await heading.hover();
  await page.waitForTimeout(300);
  await expect(page.locator('#inky-text')).toHaveText(intro.comment);
  // Clicking him switches from the section commentary to his own material.
  await page.locator('#inky-mascot').click();
  const spoken = (await page.locator('#inky-text').textContent())?.trim();
  expect(heckles.map(h => h.comment)).not.toContain(spoken);
  expect(errors).toEqual([]);
});

test('Save-Data keeps the corner mascot still even when a reader reaches for him', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
  });
  await page.setViewportSize({ width: 1280, height: 844 });
  const requests: string[] = [];
  page.on('request', request => { if (/octopus\.json|lottie/i.test(request.url())) requests.push(request.url()); });
  await page.goto('/posts/');
  const mascot = page.locator('#inky-mascot');
  await mascot.hover();
  await mascot.focus();
  await mascot.click();
  await expect(page.locator('#inky-bubble')).toHaveClass(/visible/);
  await page.waitForTimeout(500);
  await expect(mascot.locator('img.inky-poster')).toBeVisible();
  expect(requests).toEqual([]);
});

test('a window that widens past the breakpoint wakes the corner mascot', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 844 });
  await page.goto('/posts/');
  await page.getByRole('heading', { name: 'Blog', exact: true }).waitFor();
  await expect(page.locator('#inky-container')).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 844 });
  const mascot = page.locator('#inky-mascot');
  await expect(mascot).toBeVisible();
  await mascot.click();
  await expect(page.locator('#inky-bubble')).toHaveClass(/visible/);
  await expect(mascot).toHaveAttribute('aria-expanded', 'true');
});

for (const width of [390, 1280]) {
  test(`ask Inky, share eight cookies and follow a recommendation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/posts/');
    const ask = page.getByRole('button', { name: 'Ask Inky', exact: true });
    await ask.click();
    const bubble = page.locator('#inky-bubble');
    await expect(bubble).toBeVisible();
    for (let i = 1; i <= 8; i++) {
      await bubble.getByRole('button', { name: 'Feed' }).click();
      await expect(bubble.locator('.inky-hearts .full')).toHaveCount(i);
    }
    await expect(bubble).toContainText('All arms busy');
    await bubble.getByRole('button', { name: 'Joke' }).click();
    await expect(bubble.locator('.inky-hearts')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(bubble).not.toHaveClass(/visible/);
    await ask.click();
    const pick = bubble.getByRole('button', { name: 'Pick a post' });
    await pick.click();
    const link = bubble.locator('.inky-pick');
    const first = await link.getAttribute('href');
    await pick.click();
    await expect(link).not.toHaveAttribute('href', first!);
    const url = await link.getAttribute('href');
    await link.click();
    await expect(page).toHaveURL(url!);
    await expect(page.locator('.post-art')).toBeVisible();
  });
}

test('Inky keeps the tail visible and scrolls only long messages', async ({ page }) => {
  for (const [width, height] of [[1920, 1080], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.ask-inky').click();
    const bubble = page.locator('#inky-bubble');
    await expect(bubble).toHaveCSS('overflow-y', 'visible');
    const message = bubble.locator('.inky-message');
    const text = bubble.locator('#inky-text');
    await text.evaluate(el => { el.textContent = 'Your git history looks like a kraken fight, but sure, let’s pretend rebasing will fix everything 🌊'; });
    expect(await message.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(false);
    await text.evaluate(el => { el.textContent = el.textContent!.repeat(10); });
    await expect(bubble).toBeInViewport({ ratio: 1 });
    expect(await message.evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    })).toBeGreaterThan(0);
    await expect(bubble.locator('.inky-dismiss')).toBeInViewport({ ratio: 1 });
    await expect(bubble.locator('.inky-read')).toBeInViewport({ ratio: 1 });
  }
});

test('phone readers can ask for section comments without a mouse', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/posts/2026/07/2026-07-17_saving-a-markdown-file/');
  const lines = await page.locator('#inky-heckles').evaluate(node => JSON.parse(node.textContent!));
  await page.getByRole('button', { name: 'Ask Inky', exact: true }).click();
  const roast = page.getByRole('button', { name: 'Roast this post' });
  await roast.click();
  await expect(page.locator('#inky-text')).toHaveText(lines[0].comment);
  await roast.click();
  await expect(page.locator('#inky-text')).toHaveText(lines[1].comment);
  await page.getByRole('link', { name: 'Jump to section' }).click();
  await expect(page).toHaveURL(new RegExp('#' + lines[1].section + '$'));
  await expect(page.locator('#inky-bubble')).toBeHidden();
});

test('Inky can rewind an incident and return to the same recommendation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/posts/');
  await page.locator('.ask-inky').click();
  const bubble = page.locator('#inky-bubble');
  await bubble.getByRole('button', { name: 'Pick a post' }).click();
  const link = bubble.locator('.inky-pick');
  const title = await link.innerText();
  await bubble.getByRole('button', { name: 'Do not press' }).click();
  await expect(link).toBeHidden();
  await expect(bubble.getByRole('button', { name: 'Hang up' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(bubble).toContainText('blew a kiss');
  await bubble.getByRole('button', { name: 'Rewind' }).click();
  await bubble.getByRole('button', { name: 'Wait' }).click();
  await expect(bubble).toContainText('going round the room');
  await expect(bubble.locator('.inky-meter .full')).toHaveCount(1);
  await bubble.getByRole('button', { name: /Back/ }).click();
  await expect(link).toBeVisible();
  await expect(link).toHaveText(title);
  await bubble.getByRole('button', { name: 'Do not press' }).click();
  for (let i = 1; i < 8; i++) {
    await bubble.getByRole('button', { name: 'Next' }).click();
    await bubble.locator('.inky-choices button').first().click();
  }
  await expect(bubble).toContainText('Crown earned!');
  await expect(page.locator('.inky-crown')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bubble).toBeHidden();
  await expect(page.locator('.ask-inky')).toBeFocused();
  await page.locator('.site-header a[href="/"]').first().click();
  await expect(page).toHaveURL('/');
  await page.locator('.ask-inky').click();
  await expect(page.locator('.inky-crown')).toBeVisible();
});

test('Inky dances to the radio only when motion is welcome', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Music player' }).click();
  await page.getByRole('button', { name: 'Play music' }).click();
  await expect(page.locator('.radio')).toHaveClass(/playing/);
  await page.keyboard.press('Escape');
  await page.locator('.ask-inky').click();
  await expect(page.locator('#inky-text')).toContainText('the radio');
  const frame = page.locator('#inky-mascot .inky-frame');
  await expect(frame).toHaveCSS('animation-name', /inky-groove/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(frame).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(frame).toHaveCSS('animation-name', /inky-groove/);
  await page.locator('#radio-panel audio').evaluate((audio: HTMLAudioElement) => audio.pause());
  await expect(frame).toHaveCSS('animation-name', 'none');
});
