import { expect, test } from '@playwright/test';

const CORE_ROUTES = [
  '/',
  '/projects/',
  '/projects/focal/',
  '/projects/takewise/',
  '/posts/',
  '/reading/',
  '/listening/',
  '/about/',
  '/reviews/',
];

const SWEEP_WIDTHS = [320, 375, 639, 640, 641, 768, 799, 800, 801, 1024, 1280, 1440, 1920, 2560];

test('no horizontal overflow and clean header across all responsive breakpoints', async ({ page }) => {
  for (const route of CORE_ROUTES) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    for (const width of SWEEP_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const check = await page.evaluate(() => {
        const vw = window.innerWidth;
        const sw = document.documentElement.scrollWidth;
        const navLinks = [...document.querySelectorAll<HTMLElement>('.site-nav-link')]
          .filter((el) => el.getBoundingClientRect().width > 0);
        const navRows = new Set(navLinks.map((el) => Math.round(el.getBoundingClientRect().top))).size;
        const toggles = [...document.querySelectorAll<HTMLElement>('[data-theme-toggle]')]
          .filter((el) => el.getBoundingClientRect().width > 0);
        const toggleClipped = toggles.some((el) => el.getBoundingClientRect().right > vw + 0.5);
        return { vw, sw, navRows, toggleClipped };
      });
      expect(check.sw, `${route} overflows at ${width}px (scrollWidth=${check.sw})`).toBeLessThanOrEqual(check.vw);
      expect(check.navRows, `${route} desktop nav wrapped at ${width}px`).toBeLessThanOrEqual(1);
      expect(check.toggleClipped, `${route} theme toggle clipped at ${width}px`).toBe(false);
    }
  }
});

test('latest posts crop panoramic headers to square thumbnails', async ({ page }) => {
  await page.goto('/');
  const covers = page.locator('.latest-cover');
  await expect(covers).toHaveCount(3);
  await covers.first().scrollIntoViewIfNeeded();
  await covers.evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  for (const width of [390, 1024, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    for (const cover of await covers.all()) {
      await expect(cover).toHaveCSS('object-fit', 'cover');
      const box = await cover.boundingBox();
      expect(box!.height).toBeCloseTo(box!.width, 0);
    }
  }
});

test('mobile drawer closes on Escape, outside click, and widening to desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const button = page.locator('#mobile-menu-button');
  const menu = page.locator('#mobile-menu');

  // Escape closes and returns focus to the toggle button.
  await button.click();
  await expect(menu).toHaveClass(/open/);
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveClass(/open/);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();

  // Outside click closes the drawer.
  await button.click();
  await expect(menu).toHaveClass(/open/);
  await page.mouse.click(20, 760);
  await expect(menu).not.toHaveClass(/open/);

  // Widening across the 50rem desktop breakpoint closes and resets aria-expanded.
  await button.click();
  await expect(menu).toHaveClass(/open/);
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(menu).not.toHaveClass(/open/);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(menu).not.toHaveClass(/open/);
});

test('large displays scale typography smoothly while keeping prose readable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/posts/');
  const postHref = await page.locator('main a[href^="/posts/2"]').first().getAttribute('href');
  expect(postHref).toBeTruthy();

  await page.goto(postHref!);
  const at1280 = await page.evaluate(() => ({
    body: parseFloat(getComputedStyle(document.body).fontSize),
    pWidth: document.querySelector('.prose > p')?.getBoundingClientRect().width ?? 0,
  }));

  await page.setViewportSize({ width: 1920, height: 1080 });
  const at1920 = await page.evaluate(() => ({
    body: parseFloat(getComputedStyle(document.body).fontSize),
    pWidth: document.querySelector('.prose > p')?.getBoundingClientRect().width ?? 0,
  }));

  await page.setViewportSize({ width: 2560, height: 1440 });
  const at2560 = await page.evaluate(() => ({
    body: parseFloat(getComputedStyle(document.body).fontSize),
    pWidth: document.querySelector('.prose > p')?.getBoundingClientRect().width ?? 0,
  }));

  expect(at1920.body).toBeGreaterThan(at1280.body);
  expect(at2560.body).toBeGreaterThan(at1920.body);
  expect(at2560.body).toBeGreaterThanOrEqual(19.5);
  expect(at2560.pWidth).toBeLessThanOrEqual(900);
});

test('project video facade makes zero third-party requests until play is clicked', async ({ page }) => {
  const thirdParty: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    if (/youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com/i.test(url)) {
      thirdParty.push(url);
    }
  });

  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto('/projects/focal/');
  const film = page.locator('project-film');
  await expect(film).toBeVisible();
  await expect(film.locator('iframe')).toHaveCount(0);
  expect(thirdParty).toEqual([]);

  // Block actual YouTube network load so the test stays fast and offline-safe.
  await page.route(/youtube-nocookie\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>player</body></html>' }));
  await film.locator('[data-film-trigger]').click();
  const iframe = film.locator('iframe');
  await expect(iframe).toHaveCount(1);
  await expect(iframe).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/RAGhqeU2rJ0/);
  await expect(iframe).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
});

test('projects video filter combines with category chips', async ({ page }) => {
  await page.goto('/projects/');
  const chips = page.getByRole('group', { name: 'Filter by category' });
  const videoToggle = page.locator('button[data-video-filter]');
  await expect(videoToggle).toBeVisible();
  const allCount = await page.locator('.project-card:visible').count();

  await videoToggle.click();
  await expect(videoToggle).toHaveAttribute('aria-pressed', 'true');
  const videoCount = await page.locator('.project-card:visible').count();
  expect(videoCount).toBeGreaterThanOrEqual(5);
  expect(videoCount).toBeLessThan(allCount);
  for (const card of await page.locator('.project-card:visible').all()) {
    await expect(card).toHaveAttribute('data-has-video', 'true');
  }

  // Combine with a category chip: only apps with video remain visible.
  await chips.locator('button[data-filter="apps"]').click();
  await expect(chips.locator('button[data-filter="apps"]')).toHaveAttribute('aria-pressed', 'true');
  const appsWithVideo = await page.locator('.project-card:visible').count();
  expect(appsWithVideo).toBeGreaterThanOrEqual(2);
  expect(appsWithVideo).toBeLessThan(videoCount);
  await expect(page.locator('[data-category="tools"]')).toBeHidden();
  for (const card of await page.locator('.project-card:visible').all()) {
    await expect(card).toHaveAttribute('data-has-video', 'true');
  }

  // Reset both filters back to all projects.
  await chips.locator('button[data-filter="all"]').click();
  await videoToggle.click();
  await expect(page.locator('.project-card:visible')).toHaveCount(allCount);
});
