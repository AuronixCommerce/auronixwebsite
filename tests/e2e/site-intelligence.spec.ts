import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('auronix-cookie-consent-v1', JSON.stringify({ essential: true, preferences: false, analytics: false, marketing: false, version: 1, updatedAt: Date.now() })));
});

test('homepage assistant streams a response with references and no history storage', async ({ page }) => {
  let requestBody: Record<string, any> | undefined;
  await page.route('**/api/aio/chat', async route => {
    requestBody = route.request().postDataJSON();
    const events = [
      { type: 'message_start', requestId: 'page-test-request' },
      { type: 'status', label: 'Checking Auronix information' },
      { type: 'token', token: 'Auronix supports wholesale sourcing and marketplace operations.' },
      { type: 'source', source: { id: 'public-home', title: 'Auronix home', sourceType: 'website', route: '/', excerpt: 'Public business information.' } },
      { type: 'message_complete', requestId: 'page-test-request', answerSource: 'auronix' },
    ];
    await route.fulfill({ status: 200, contentType: 'text/event-stream', body: events.map(event => 'data: ' + JSON.stringify(event) + '\n\n').join('') });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const assistant = page.getByRole('region', { name: 'AIO assistant for Home' });
  await expect(assistant).toBeVisible();
  await assistant.getByRole('button', { name: /Summarize/ }).click();
  await expect(assistant.getByText('Auronix supports wholesale sourcing and marketplace operations.')).toBeVisible();
  await expect(assistant.getByRole('link', { name: /Auronix home/ })).toBeVisible();
  expect(requestBody?.pathname).toBe('/');
  expect(requestBody?.preferences?.saveHistory).toBe(false);
  expect(requestBody?.preferences?.shareDiagnostics).toBe(false);
});

test('public supplier page opens contextual actions and account page has no inline assistant', async ({ page }) => {
  await page.goto('/supplier', { waitUntil: 'domcontentloaded' });
  const assistant = page.getByRole('region', { name: 'AIO assistant for Supplier partnership' });
  await expect(assistant).toBeVisible();
  await assistant.getByRole('button', { name: 'Open page assistant' }).click();
  await expect(assistant.getByRole('button', { name: /Guide me/ })).toBeVisible();
  await page.goto('/seller/login', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-site-intelligence]')).toHaveCount(0);
});

test('chat welcome has useful actions and original composer', async ({ page }) => {
  await page.goto('/aio/chat', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'What does Auronix Commerce do?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'How can I become a supplier?' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your message' })).toBeVisible();
});

for (const width of [390, 768, 1280]) {
  test(`homepage AI follows the original content rails at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const assistant = page.locator('.ai-site-shell');
    await expect(assistant).toBeVisible();
    const [a, hero] = await Promise.all([assistant.boundingBox(), page.locator('.ax-hero-grid').boundingBox()]);
    expect(a).not.toBeNull();
    expect(hero).not.toBeNull();
    expect(Math.abs(a!.x - hero!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(a!.width - hero!.width)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}
