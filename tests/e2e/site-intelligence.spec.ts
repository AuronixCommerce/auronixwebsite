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
  await expect(page.getByRole('heading', { name: 'How can I help you today?' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Explore Auronix/ })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your message' })).toBeVisible();
});
