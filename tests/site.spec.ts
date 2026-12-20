import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { initReadingFilters } from '../src/utils/reading-filters';
import { privateRepositoryNames } from './private-project-names';

test('each page counts its view and shows the total, also after client navigation', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  test.skip(!html.includes('data-page-views'), 'View counts disabled');
  const counted: string[] = [];
  const totals: Record<string, number> = { '/': 1234, '/posts': 1, '/about': 56789 };
  await page.route('**/api/view', async (route) => {
    const { path } = route.request().postDataJSON();
    counted.push(path);
    await route.fulfill({ json: { views: totals[path] ?? 0 } });
  });
  const counter = page.locator('[data-page-views]');

  // A live build counts only on nheer.com: here it must not count and the line stays invisible.
  if (html.includes('data-host="nheer.com"')) {
    await page.goto('/');
    await expect(counter).toBeAttached();
    await expect(counter).toBeHidden();
    await page.waitForLoadState('networkidle');
    expect(counted).toEqual([]);
    return;
  }

  await page.goto('/');
  await expect(counter).toHaveText('1,234 views on this page');
  await page.locator('.nav-menu-container').hover();
  await page.locator('header a[href="/posts/"]').first().click();
  await expect(counter).toHaveText('1 view on this page');
  await page.locator('.nav-menu-container').hover();
  await page.locator('header a[href="/about/"]').first().click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(counter).toHaveText('56,789 views on this page');
  expect(counted).toEqual(['/', '/posts', '/about']);
  expect(await page.locator('script[src*="insights/script"]').count()).toBe(0);

  // Not counted: an unknown address has no counter, and a failed count leaves the line invisible.
  await page.goto('/missing-page-counter-test');
  await expect(counter).toHaveCount(0);
  await page.unroute('**/api/view');
  await page.route('**/api/view', (route) => route.fulfill({ status: 503, body: '' }));
  await page.goto('/reading/');
  await expect(counter).toBeAttached();
  await page.waitForLoadState('networkidle');
  await expect(counter).toBeHidden();
  expect(counted).toEqual(['/', '/posts', '/about']);
});

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`theme works and survives navigation at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('[data-theme-toggle]')).toHaveCount(2);
    for (const toggle of await page.locator('[data-theme-toggle]').all()) {
      await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark theme');
    }
    // A document marker distinguishes client navigation from a full reload.
    await page.evaluate(() => { (window as any).__navigationMarker = true; });
    for (const href of ['/about', '/posts', '/']) {
      await page.locator('main').evaluate((main, href) => {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = 'Test navigation';
        main.append(link);
      }, href);
      await page.getByRole('link', { name: 'Test navigation' }).click();
      await expect(page).toHaveURL(new RegExp(`${href}/?$`));
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await expect(page.locator('#nav-loading-bar')).not.toHaveClass(/(?:^|\s)(?:loading|complete)(?:\s|$)/);
    }
    expect(await page.evaluate(() => (window as any).__navigationMarker)).toBe(true);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(errors).toEqual([]);
  });
}

test('theme remains usable when storage is blocked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    });
  });
  await page.goto('/posts');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await page.locator('header a[href="/"]').first().click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(errors).toEqual([]);
});

test('reading filters combine title, author and year and reset accessibly', async ({ page }) => {
  // A fixed shelf exercises the production filter function without account data.
  const shelf = `<section data-reading-list>
    <div class="reading-filters" hidden>
      <input aria-label="Search books" data-book-search>
      <select aria-label="Year" data-book-year><option value="">All years</option><option>2026</option><option>2025</option></select>
      <button data-clear-filters>Clear filters</button><p role="status" data-reading-results></p>
    </div>
    <div class="year-group" data-reading-year="2026">
      <div class="month-group"><a data-book-search-text="Clean Code Robert Martin">Clean Code</a></div>
      <div class="month-group"><a data-book-search-text="Germinal Émile Zola">Germinal</a></div>
    </div>
    <div class="year-group" data-reading-year="2025">
      <div class="month-group"><a data-book-search-text="Clean Architecture Robert Martin">Clean Architecture</a></div>
    </div>
  </section>`;
  await page.setContent(shelf);
  await page.evaluate(initReadingFilters);
  const search = page.getByRole('textbox', { name: 'Search books' });
  const year = page.getByRole('combobox', { name: 'Year' });
  const visibleBooks = page.locator('[data-book-search-text]:visible');
  await expect(page.getByRole('status')).toHaveText('3 books shown');
  await search.fill('  ROBERT   clean ');
  await expect(visibleBooks).toHaveText(['Clean Code', 'Clean Architecture']);
  await year.selectOption('2025');
  await expect(visibleBooks).toHaveText(['Clean Architecture']);
  await expect(page.locator('[data-reading-year="2026"]')).toBeHidden();
  await expect(page.getByRole('status')).toHaveText('1 book shown');
  await year.selectOption('');
  await search.fill('GERMINAL emile');
  await expect(visibleBooks).toHaveText(['Germinal']);
  await search.fill('no such book');
  await expect(visibleBooks).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('No books match');
  await year.selectOption('2025');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(year).toHaveValue('');
  await expect(visibleBooks).toHaveCount(3);
  await search.fill('zola');
  await page.evaluate(initReadingFilters);
  await expect(visibleBooks).toHaveText(['Germinal']);
  await page.evaluate((init) => {
    document.addEventListener('astro:page-load', new Function(`return (${init})()`) as EventListener);
  }, initReadingFilters.toString());
  await page.locator('body').evaluate((body, html) => { body.innerHTML = html; }, shelf);
  await page.evaluate(() => document.dispatchEvent(new Event('astro:page-load')));
  await expect(visibleBooks).toHaveCount(3);
  await search.fill('architecture');
  await expect(visibleBooks).toHaveText(['Clean Architecture']);
});

test('scroll controls work after revisiting a post', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/posts');
  const post = page.locator('main a[href^="/posts/"]').first();
  const href = await post.getAttribute('href');
  expect(href).toBeTruthy();
  for (let visit = 0; visit < 2; visit++) {
    await page.locator(`main a[href="${href}"]`).first().click();
    await expect(page.locator('#reading-progress-bar')).toBeAttached();
    await expect(page.locator('#nav-loading-bar')).toHaveClass('nav-loading-bar');
    // Lazy images can change the page height after navigation.
    await expect.poll(async () => {
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
      return page.locator('#reading-progress-bar').evaluate((bar) => parseFloat((bar as HTMLElement).style.width));
    }).toBeCloseTo(100, 0);
    await expect(page.locator('#back-to-top')).toBeVisible();
    await expect(page.locator('#reading-progress-bar')).toHaveAttribute('style', /width: 100%/);
    await page.getByRole('button', { name: 'Back to top' }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator('#reading-progress-bar')).toHaveAttribute('style', /width: 0%/);
    await page.getByRole('link', { name: 'Back to all posts' }).click();
    await expect(page).toHaveURL(/\/posts\/?$/);
  }
});

test('the homepage terminal runs commands, keeps history and navigates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: /type a command/i });
  const history = page.locator('[data-terminal-history]');
  await input.fill('help');
  await input.press('Enter');
  await expect(history).toContainText('open a section');
  await input.fill('nonsense');
  await input.press('Enter');
  await expect(history).toContainText('command not found: nonsense');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('nonsense');
  await input.fill('c');
  await input.press('Tab');
  await expect(input).toHaveValue('cd ');
  await input.fill('cd blog');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/posts\/?$/);
  expect(errors).toEqual([]);
});

test('the homepage opens with a readable introduction and three selected articles', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  // The introduction is ordinary text beside the name, not terminal output.
  const lead = page.locator('.hero-lead');
  await expect(lead).toContainText('Engineering manager at Tradebyte');
  expect(await lead.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Bricolage');
  expect(await lead.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(20);
  const desk = page.getByRole('group', { name: 'Explore the desk' });
  const lamp = desk.getByRole('button', { name: 'Toggle day and night' });
  const scene = () => desk.evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(await scene()).toContain('/desk.webp');
  await lamp.click();
  expect(await scene()).toContain('/desk-day.webp');
  await expect(page.getByRole('link', { name: 'Reading list', exact: true })).toHaveAttribute('href', '/reading/');
  const monitor = desk.getByRole('button', { name: /open terminal/i });
  const terminal = page.getByRole('dialog', { name: 'Interactive terminal' });
  await expect(terminal).toBeHidden();
  await monitor.click();
  await expect(terminal).toBeVisible();
  expect((await terminal.boundingBox())!.height).toBeLessThan(320);
  const input = page.getByRole('textbox', { name: /type a command/i });
  await expect(input).toBeFocused();
  await input.fill('whoami');
  await input.press('Enter');
  await expect(page.locator('[data-terminal-history]')).toContainText('Engineering manager at Tradebyte');

  await page.keyboard.press('Escape');
  await expect(terminal).toBeHidden();
  await expect(monitor).toBeFocused();
  await monitor.click();
  await expect(terminal).toContainText('Engineering manager at Tradebyte');
  await terminal.getByRole('button', { name: 'Close terminal' }).click();
  await expect(terminal).toBeHidden();

  const writing = page.getByRole('region', { name: 'Selected writing' });
  const articles = writing.getByRole('article');
  await expect(articles).toHaveCount(3);
  const hrefs = new Set<string>();
  for (const article of await articles.all()) {
    const link = article.getByRole('heading', { level: 3 }).getByRole('link');
    const href = await link.getAttribute('href');
    expect(href).toMatch(/^\/posts\/\d{4}\/\d{2}\/[^/]+\/$/);
    hrefs.add(href!);
    expect((await page.request.get(href!)).status()).toBe(200);
    await expect(article.locator('.lead-sentence')).not.toBeEmpty();
    await expect.poll(() => article.locator('img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect(hrefs.size).toBe(3);
  // The newest posts follow without repeating a selected one.
  for (const href of await writing.locator('.latest-post').evaluateAll((links) => links.map((link) => link.getAttribute('href')!))) {
    expect(hrefs.has(href)).toBe(false);
  }
  // Projects reuse the screenshot cards; the shelf row holds at most five covers.
  const projects = page.getByRole('region', { name: 'Featured projects' });
  await expect(projects.locator('.project-card')).toHaveCount(3);
  await expect(projects.locator('.project-card img').first()).toBeVisible();
  expect(await page.getByRole('region', { name: 'On the shelf' }).locator('.shelf-item').count()).toBeLessThanOrEqual(5);
});

for (const width of [1280, 390]) {
  test(`the terminal replay does not move the homepage at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    // The first open replays the terminal intro line by line.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole('button', { name: 'Open terminal', exact: true }).click();
    const terminal = page.locator('[data-terminal]');
    await expect(terminal).toHaveAttribute('data-playing', 'true');
    const measure = () => page.evaluate(() => ({
      terminal: document.querySelector('[data-terminal]')!.getBoundingClientRect().height,
      below: document.querySelector('#writing-heading')!.getBoundingClientRect().top + window.scrollY,
    }));
    const during = await measure();
    await expect(terminal).not.toHaveAttribute('data-playing', /.*/, { timeout: 20_000 });
    expect(await measure()).toEqual(during);
  });
}

for (const width of [1280, 390]) {
  test(`the header shares one shell with wide and reading pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const edges = async (selector: string) => {
      const box = (await page.locator(selector).first().boundingBox())!;
      return { left: box.x, right: box.x + box.width };
    };
    await page.goto('/projects/');
    const header = await edges('.site-header');
    const wide = await edges('main[data-layout="wide"]');
    expect(Math.abs(header.left - wide.left)).toBeLessThan(1);
    expect(Math.abs(header.right - wide.right)).toBeLessThan(1);
    const wordmark = await edges('.wordmark');
    expect(Math.abs(wordmark.left - wide.left)).toBeLessThan(1);
    // The header does not move between wide pages and reading pages,
    // and none of them scrolls sideways.
    for (const path of ['/', '/posts/', '/about/', '/reviews/', '/archive/', '/imprint/', '/listening/', '/reading/']) {
      await page.goto(path);
      const other = await edges('.site-header');
      expect(Math.abs(other.left - header.left), path).toBeLessThan(1);
      expect(Math.abs(other.right - header.right), path).toBeLessThan(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    }
    const column = await edges('main');
    expect(column.left).toBeGreaterThanOrEqual(header.left - 0.5);
    expect(column.right).toBeLessThanOrEqual(header.right + 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('a post carries its summary, its neighbours and a way to follow along', async ({ page }) => {
  await page.goto('/posts/');
  // Start from the second-newest listed post, which has a neighbour on each side.
  const hrefs = await page.locator('main a[href^="/posts/2"]').evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')!))]);
  expect(hrefs.length).toBeGreaterThan(2);
  await page.goto(hrefs[1]);
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  const dek = page.locator('article .post-dek');
  await expect(dek).toBeVisible();
  expect((await dek.textContent())!.trim()).toBe(description);
  // Running text keeps one measure whatever its size; figures may run wider.
  const measures = await page.evaluate(() => ['.post-dek', '.prose > p', '.prose > h2'].map((selector) => getComputedStyle(document.querySelector(selector)!).maxWidth));
  expect(new Set(measures).size).toBe(1);
  expect(parseFloat(measures[0])).toBeGreaterThan(400);
  const pair = page.getByRole('navigation', { name: 'Older and newer posts' });
  await expect(pair.locator('a[rel="next"]')).toHaveAttribute('href', hrefs[0]);
  await expect(pair.locator('a[rel="prev"]')).toHaveAttribute('href', hrefs[2]);
  const ending = page.locator('.post-ending');
  await expect(ending.getByRole('link', { name: 'RSS' })).toHaveAttribute('href', '/rss.xml');
  await expect(ending.getByRole('link', { name: 'Bluesky' })).toHaveAttribute('href', 'https://bsky.app/profile/nheer.bsky.social');
  await expect(ending.getByRole('link', { name: 'Back to all posts' })).toHaveAttribute('href', '/posts/');
  // The newest post has nothing newer; the pair still leads back in time.
  await pair.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(new RegExp(`${hrefs[0]}$`));
  const newestPair = page.getByRole('navigation', { name: 'Older and newer posts' });
  await expect(newestPair.locator('a[rel="next"]')).toHaveCount(0);
  await expect(newestPair.locator('a[rel="prev"]')).toHaveAttribute('href', hrefs[1]);
});

test('a post without a description shows no dek', async ({ page }) => {
  // Find a built post whose source has no description; the layout must not invent one.
  const root = 'src/content/posts';
  const undescribed = new Set(readdirSync(root, { recursive: true }).map(String).filter((candidate) => {
    if (!/\.mdx?$/.test(candidate)) return false;
    const text = readFileSync(join(root, candidate), 'utf8');
    return !/^description:/m.test(text) && !/^draft: true$/m.test(text);
  }).map((candidate) => candidate.split('/').pop()!.replace(/\.mdx?$/, '').toLowerCase()));
  const builtPostsDir = existsSync('dist/client/posts') ? 'dist/client/posts' : 'dist/posts';
  const built = readdirSync(builtPostsDir, { recursive: true }).map(String)
    .filter((file) => file.endsWith('/index.html'))
    .find((file) => undescribed.has(file.split('/').at(-2)!.toLowerCase()));
  test.skip(!built, 'Every published post has a description');
  await page.goto(`/posts/${built!.replace(/index\.html$/, '')}`);
  await expect(page.locator('article h1')).toBeVisible();
  await expect(page.locator('article .post-dek')).toHaveCount(0);
  await expect(page.locator('.post-ending')).toBeVisible();
});

for (const width of [1280, 390]) {
  test(`the listening and reading charts use flat ink and keep their axes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/listening');
    const plot = page.locator('.chart-bars');
    await expect(plot).toBeVisible();
    const plotBox = (await plot.boundingBox())!;
    // Axis labels sit on their gridlines: the scale's top, its half and the baseline.
    const labels = page.locator('.chart-y-label');
    await expect(labels).toHaveCount(3);
    const centres = await labels.evaluateAll((nodes) => nodes.map((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      return box.top + box.height / 2;
    }));
    expect(Math.abs(centres[0] - plotBox.y)).toBeLessThan(2);
    expect(Math.abs(centres[1] - (plotBox.y + plotBox.height / 2))).toBeLessThan(2);
    expect(Math.abs(centres[2] - (plotBox.y + plotBox.height))).toBeLessThan(2);
    await expect(labels.last()).toHaveText('0');
    // Day labels stay inside the chart card, below the bars.
    const card = (await page.locator('.monthly-chart').boundingBox())!;
    const dayLabels = await page.locator('.chart-day-label').evaluateAll((nodes) => nodes.filter((node) => node.textContent!.trim()).map((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    }));
    expect(dayLabels.length).toBeGreaterThan(3);
    // Neighbouring labels never run into each other.
    for (let index = 1; index < dayLabels.length; index++) {
      expect(dayLabels[index].left).toBeGreaterThan(dayLabels[index - 1].right);
    }
    for (const box of dayLabels) {
      expect(box.top).toBeGreaterThanOrEqual(plotBox.y + plotBox.height);
      expect(box.bottom).toBeLessThanOrEqual(card.y + card.height);
      expect(box.left).toBeGreaterThanOrEqual(card.x);
      expect(box.right).toBeLessThanOrEqual(card.x + card.width);
    }
    const tokens = await page.evaluate(() => {
      const probe = document.createElement('i');
      document.body.append(probe);
      const resolve = (name: string) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
      const colours = { accent: resolve('--color-accent'), mark: resolve('--color-mark') };
      probe.remove();
      return colours;
    });
    const bars = await page.locator('.chart-bar').evaluateAll((nodes) => nodes.map((node) => ({
      today: node.parentElement!.classList.contains('today'),
      colour: getComputedStyle(node).backgroundColor,
      image: getComputedStyle(node).backgroundImage,
    })));
    for (const bar of bars) {
      expect(bar.image).toBe('none');
      expect(bar.colour).toBe(bar.today ? tokens.mark : tokens.accent);
    }

    await page.goto('/reading');
    const years = page.locator('.chart-bar-group');
    test.skip(await years.count() === 0, 'No reading data in this build');
    const yearBars = await years.evaluateAll((groups) => groups.map((group) => {
      const bar = group.querySelector('.chart-bar')!;
      return {
        current: group.getAttribute('data-current') === 'true',
        colour: getComputedStyle(bar).backgroundColor,
        image: getComputedStyle(bar).backgroundImage,
      };
    }));
    expect(yearBars.filter((bar) => bar.current).length).toBeLessThanOrEqual(1);
    for (const bar of yearBars) {
      expect(bar.image).toBe('none');
      expect(bar.colour).toBe(bar.current ? tokens.mark : tokens.accent);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('the homepage social links include Bluesky and each carries an icon', async ({ page }) => {
  await page.goto('/');
  const socials = page.getByRole('list', { name: 'Elsewhere' });
  const bluesky = socials.getByRole('link', { name: 'Bluesky' });
  await expect(bluesky).toHaveAttribute('href', 'https://bsky.app/profile/nheer.bsky.social');
  await expect(bluesky).toHaveAttribute('rel', /noopener/);
  for (const link of await socials.getByRole('link').all()) {
    await expect(link.locator('svg')).toHaveCount(1);
    await expect(link.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  }
});

test('the about page connect cards include Bluesky with an icon', async ({ page }) => {
  await page.goto('/about');
  const bluesky = page.locator('.connect-card', { hasText: 'Bluesky' });
  await expect(bluesky).toHaveAttribute('href', 'https://bsky.app/profile/nheer.bsky.social');
  await expect(bluesky.locator('svg')).toHaveCount(1);
});

test('draft reviews are absent from the production build', async ({ request }) => {
  const root = 'src/content/reviews';
  const drafts = readdirSync(root, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.md') && /^draft: true$/m.test(readFileSync(join(root, file), 'utf8')));
  expect(drafts.length).toBeGreaterThan(0);
  const builtReviewsDir = existsSync('dist/client/reviews') ? 'dist/client/reviews' : 'dist/reviews';
  for (const file of drafts) {
    const slug = file.replace(/\.md$/, '');
    expect(existsSync(join(builtReviewsDir, slug, 'index.html'))).toBe(false);
    const response = await request.get(`/reviews/${slug}/`);
    expect(response.status()).toBe(404);
  }
});

test('podcast snapshots are labeled and populated data has working categories', async ({ page, request }) => {
  const report = await (await request.get('/build-health.json')).json();
  // The page moved from /podcasts; the old address still lands on it.
  await page.goto('/podcasts');
  await expect(page).toHaveURL(/\/listening\/?$/);
  await expect(page.getByRole('heading', { name: 'Listening', exact: true })).toBeVisible();
  expect(['fixture', 'live']).toContain(report.source);
  await expect(page.locator('[data-podcast-freshness]')).toContainText('Last data update:');
  if (report.source === 'fixture') {
    await expect(page.getByText('Preview: sample data for automated tests.', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Currently Listening' })).toBeVisible();
  } else {
    const { assertLiveSnapshot } = await import('../src/utils/podcast-health.mjs');
    assertLiveSnapshot(report);
  }
  const category = page.locator('details.category-group').first();
  await expect(category).toHaveAttribute('open', '');
  await category.locator('summary').click();
  await expect(category).not.toHaveAttribute('open');
  await category.locator('summary').click();
  await expect(category).toHaveAttribute('open', '');
  await expect(category.locator('a').first()).toBeVisible();
});

test('published interactive articles appear in the blog, feed, and homepage', async ({ request }) => {
  const root = 'src/content/posts/2026';
  const articles = readdirSync(root).filter(file => {
    const content = readFileSync(join(root, file), 'utf8');
    return file.endsWith('.mdx') && /^draft: false$/m.test(content);
  });
  expect(articles.length).toBeGreaterThanOrEqual(6);
  expect((await request.get('/drafts/')).status()).toBe(404);
  const feed = await (await request.get('/rss.xml')).text();
  const index = await (await request.get('/posts/')).text();
  const home = await (await request.get('/')).text();
  const dated = articles.map(file => {
    const content = readFileSync(join(root, file), 'utf8');
    const date = content.match(/^date: "(\d{4})-(\d{2})/m)!;
    const slug = file.replace(/\.mdx$/, '');
    return {
      slug,
      url: `/posts/${date[1]}/${date[2]}/${slug}/`,
      date: new Date(content.match(/^date: "([^"]+)"/m)![1]).getTime(),
    };
  }).sort((a, b) => b.date - a.date);
  for (const { url } of dated) {
    const response = await request.get(url);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('<article');
    expect(index).toContain(url);
  }
  // rss.xml.ts keeps the 10 newest English posts; older 2026 articles drop off.
  for (const { slug } of dated.slice(0, 10)) {
    expect(feed).toContain(slug);
  }
  for (const { slug } of dated.slice(0, 3)) {
    expect(home).toContain(slug);
  }
});

for (const width of [390, 1280]) {
  test(`homepage and reading list fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Featured Projects' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Selected Writing' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`homepage-${width}.png`), fullPage: true });
    await page.getByRole('link', { name: 'See reading list' }).click();
    await expect(page).toHaveURL(/\/reading\/?$/);
    await expect(page.getByRole('heading', { name: 'Reading', exact: true })).toBeVisible();
    const cards = page.locator('[data-book-search-text]');
    if (await cards.count()) {
      await expect(page.getByRole('searchbox', { name: 'Search books' })).toBeVisible();
      await page.getByRole('searchbox', { name: 'Search books' }).fill('no-result-7cc465');
      await expect(page.getByRole('status')).toContainText('No books match');
      await expect(page.locator('[data-book-search-text]:visible')).toHaveCount(0);
      await page.getByRole('button', { name: 'Clear filters' }).click();
      await expect(cards.first()).toBeVisible();
      await expect(page.locator('[data-reading-list] img:not([loading="lazy"])')).toHaveCount(0);
      await page.getByRole('searchbox', { name: 'Search books' }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: test.info().outputPath(`reading-${width}.png`) });
    } else {
      // Both an empty shelf and unavailable account data omit the filters.
      await expect(page.getByRole('searchbox', { name: 'Search books' })).toHaveCount(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

// ---------------------------------------------------------------- projects

const projectFiles = readdirSync('src/content/projects').filter((file) => file.endsWith('.md') || file.endsWith('.mdx'));
const projectMeta = projectFiles.map((file) => {
  const text = readFileSync(join('src/content/projects', file), 'utf8');
  return {
    slug: file.replace(/\.mdx?$/, ''),
    title: text.match(/^title:\s*"?(.*?)"?\s*$/m)![1],
    repo: text.match(/^repo:\s*"?([\w.-]+\/[\w.-]+)"?/m)?.[1],
    category: text.match(/^category:\s*(\w+)/m)![1],
    private: /^visibility:\s*private/m.test(text),
    hideActivity: /^hideActivity:\s*true/m.test(text),
  };
});

test('every project has a page and the index lists it once per category', async ({ page }) => {
  await page.goto('/projects/');
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'All projects' })).toBeVisible();
  const cards = page.locator('.project-card');
  await expect(cards).toHaveCount(projectMeta.length);
  for (const project of projectMeta) {
    await expect(page.locator(`.project-card[data-project="${project.slug}"] a`)).toHaveAttribute('href', `/projects/${project.slug}/`);
    const response = await page.request.get(`/projects/${project.slug}/`);
    expect(response.status()).toBe(200);
  }
  await expect(page.locator('.figures')).toContainText(`${projectMeta.length}`);
});

test('category chips filter the list and every group is visible without JavaScript', async ({ page, browser }) => {
  const categories = [...new Set(projectMeta.map((project) => project.category))];
  await page.goto('/projects/');
  const chips = page.getByRole('group', { name: 'Filter by category' });
  await expect(chips).toBeVisible();
  const target = categories[categories.length - 1];
  await chips.locator(`button[data-filter="${target}"]`).click();
  await expect(chips.locator(`button[data-filter="${target}"]`)).toHaveAttribute('aria-pressed', 'true');
  for (const category of categories) {
    await expect(page.locator(`[data-category="${category}"]`)).toBeVisible({ visible: category === target });
  }
  await chips.locator('button[data-filter="all"]').click();
  await expect(page.locator('.project-card:visible')).toHaveCount(projectMeta.length);

  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto('/projects/');
  await expect(plain.locator('.project-card:visible')).toHaveCount(projectMeta.length);
  await expect(plain.getByRole('group', { name: 'Filter by category' })).toBeHidden();
  await context.close();
});

test('private projects never reveal their repository in the built site', async () => {
  // Private content files name no repository; the schema rejects one.
  for (const project of projectMeta.filter((entry) => entry.private)) expect(project.repo, project.slug).toBeUndefined();
  // The names themselves are known only where .projects-local.json maps the checkouts.
  const names = privateRepositoryNames();
  test.skip(!names.length, 'No private checkouts mapped in .projects-local.json');
  const files = readdirSync('dist', { recursive: true }).map(String).filter((file) => /\.(html|xml|json|txt|js|css|svg)$/.test(file));
  for (const file of files) {
    const text = readFileSync(join('dist', file), 'utf8').toLowerCase();
    for (const name of names) {
      expect(text.includes(name), `dist/${file} mentions a private repository`).toBe(false);
    }
  }
});

test('a project with hideActivity shows no dates of work', async ({ page }) => {
  const hidden = projectMeta.find((entry) => entry.hideActivity);
  test.skip(!hidden, 'No project hides its activity');
  await page.goto(`/projects/${hidden!.slug}/`);
  const facts = page.getByRole('complementary', { name: 'Project facts' });
  await expect(facts).toContainText('Started');
  await expect(facts.locator('dd').nth(1)).toHaveText(/^\s*\d{4}\s*$/);
  await expect(facts).not.toContainText('Last commit');
  await expect(facts).not.toContainText('Commits');
  await expect(page.locator('[data-activity]')).toHaveCount(0);
  await page.goto('/projects/');
  await expect(page.locator(`.project-card[data-project="${hidden!.slug}"] .meta-push`)).toHaveCount(0);
});

for (const width of [390, 1280]) {
  test(`a project page shows its facts and fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const project of [projectMeta.find((entry) => !entry.private), projectMeta.find((entry) => entry.private)]) {
      if (!project) continue;
      await page.goto(`/projects/${project.slug}/`);
      await expect(page.getByRole('heading', { level: 1, name: project.title })).toBeVisible();
      const facts = page.getByRole('complementary', { name: 'Project facts' });
      await expect(facts).toContainText('Status');
      await expect(facts).toContainText('Started');
      const source = page.getByRole('link', { name: 'Source on GitHub' });
      if (project.private) {
        await expect(source).toHaveCount(0);
        await expect(page.locator('.eyebrow')).toContainText('private');
      } else {
        await expect(source).toHaveAttribute('href', new RegExp(`github\\.com/${project.repo}$`, 'i'));
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.getByRole('link', { name: 'All projects' }).first().click();
      await expect(page).toHaveURL(/\/projects\/?$/);
    }
  });
}

test('related posts on project pages lead to real posts', async ({ page, request }) => {
  const withPosts = projectFiles.filter((file) => /^posts:\s*\n\s+-/m.test(readFileSync(join('src/content/projects', file), 'utf8')));
  test.skip(!withPosts.length, 'No project lists related posts');
  await page.goto(`/projects/${withPosts[0].replace(/\.mdx?$/, '')}/`);
  const links = page.locator('.related-posts a');
  expect(await links.count()).toBeGreaterThan(0);
  for (const href of await links.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')!))) {
    expect((await request.get(href)).status()).toBe(200);
  }
});

test('the sitemap lists the projects section and dates posts', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const projects = readdirSync('src/content/projects').filter((file) => /\.mdx?$/.test(file));
  expect(sitemap).toContain('<loc>https://nheer.com/projects/</loc>');
  for (const file of projects) {
    expect(sitemap).toContain(`<loc>https://nheer.com/projects/${file.replace(/\.mdx?$/, '')}/</loc>`);
  }
  expect(sitemap).toMatch(/<loc>https:\/\/nheer\.com\/posts\/\d{4}\/\d{2}\/[^<]+\/<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  expect(sitemap).not.toContain('/404');
});

test.describe('with a light system theme', () => {
  test.use({ colorScheme: 'light' });

  test('a first visit follows the system and a saved choice overrides it', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Switch to dark theme' }).first().click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test('posts are shared as articles with their date and structured data', async ({ page }) => {
  await page.goto('/posts/');
  await page.locator('main a[href^="/posts/20"]').first().click();
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute('content', /^\d{4}-\d{2}-\d{2}T/);
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}');
  expect(data['@type']).toBe('BlogPosting');
  expect(data.headline).toBeTruthy();
  expect(data.mainEntityOfPage).toBe(await page.locator('link[rel="canonical"]').getAttribute('href'));
  expect(data.dateModified).toBe(data.datePublished);
  await expect(page.locator('meta[property="article:author"]')).toHaveAttribute('content', 'https://nheer.com/about/');

  await page.goto('/about/');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  await expect(page.locator('link[rel="me"][href="https://bsky.app/profile/nheer.bsky.social"]')).toHaveCount(1);
});

test('the listening chart gives every day so far to screen readers', async ({ page }) => {
  await page.goto('/listening');
  const table = page.getByRole('table', { name: /Minutes listened per day in/ });
  test.skip(await table.count() === 0, 'No listening data in this build');
  const days = await page.locator('.chart-bar-wrapper:not(.future)').count();
  await expect(table.locator('tbody tr')).toHaveCount(days);
  await expect(table.locator('tbody tr').first().locator('td')).toHaveText(/^\d+$/);
});

test('desk radio waits for play, survives navigation and plays the whole playlist', async ({ page }) => {
  const requests = new Set<string>();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.endsWith('.mp3')) requests.add(path);
  });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Music player' });
  await button.click();
  const panel = page.getByRole('group', { name: 'Desk radio' });
  const audio = page.locator('#radio-panel audio');
  await expect(panel).toBeVisible();
  expect(requests.size).toBe(0);
  await panel.getByRole('button', { name: 'Play music' }).click();
  const progress = () => audio.evaluate((el: HTMLAudioElement) => el.currentTime);
  await expect.poll(progress).toBeGreaterThan(0.1);
  const position = await progress();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
  await page.locator('.site-header a[href="/posts/"]').click();
  await expect(page).toHaveURL(/\/posts\/$/);
  await expect.poll(progress).toBeGreaterThan(position);
  await button.click();
  await panel.getByRole('button', { name: 'Next track' }).click();
  await expect(panel.locator('[aria-current]')).toContainText('Paper Boats');
  await expect.poll(progress).toBeGreaterThan(0.1);
  await panel.getByRole('button', { name: /Last Tram/ }).click();
  await expect.poll(progress).toBeGreaterThan(0.1);
  expect(requests.size).toBe(3);
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.scrollTo({ top: 880, behavior: 'instant' }));
  const pause = page.getByRole('button', { name: 'Pause background music' });
  await expect(pause).toBeInViewport();
  await pause.click();
  expect(await audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
});

test('the blog links to illustrated posts with the same art in sharing metadata', async ({ page }) => {
  await page.goto('/posts/');
  await page.locator('.featured-post').click();
  const art = page.locator('article .post-art');
  await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const image = await art.getAttribute('src');
  const social = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(new URL(social!).pathname).toBe(image);
});

test('desk motion pauses, follows the lamp and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const desk = page.getByRole('group', { name: 'Explore the desk' });
  const canvas = desk.locator('canvas');
  const frame = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const play = desk.getByRole('button', { name: 'Play desk animation' });
  const pause = desk.getByRole('button', { name: 'Pause desk animation' });
  await expect(play).toBeVisible();
  expect(await canvas.evaluate((el: HTMLCanvasElement) => {
    const blank = document.createElement('canvas');
    blank.width = el.width;
    blank.height = el.height;
    return blank.toDataURL() === el.toDataURL();
  })).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(pause).toBeVisible();
  const start = await frame();
  await expect.poll(async () => (await frame()) !== start).toBe(true);
  await pause.click();
  const still = await frame();
  await page.waitForTimeout(300);
  expect(await frame() === still).toBe(true);
  await desk.getByRole('button', { name: 'Toggle day and night' }).click();
  await expect.poll(async () => (await frame()) !== still).toBe(true);
  await expect(play).toBeVisible();
  await page.reload();
  await expect(play).toBeVisible();
  await play.focus();
  await page.keyboard.press('Enter');
  await expect(pause).toBeVisible();
  await desk.getByRole('button', { name: 'Pet the cat' }).click();
  // Petting the cat draws its happy eyes over the painted ones.
  await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) =>
    el.getContext('2d')!.getImageData(575, 385, 1, 1).data[3]
  )).toBeGreaterThan(0);
});
