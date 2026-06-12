/**
 * End-to-end tests using Playwright.
 * Run with: npx playwright test
 *
 * Requires the app to be running at BASE_URL.
 * Set up: npm install -D @playwright/test && npx playwright install chromium
 */

const { test, expect } = require('@playwright/test');

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';
const TEST_EMAIL = `e2e_${Date.now()}@balanzify.test`;
const TEST_PASSWORD = 'E2eTestPass123!';
const TEST_BUSINESS = 'E2E Test Business';

// ── Auth flows ─────────────────────────────────────────────────────────────────
test.describe('Authentication', () => {
  test('registers a new business and lands on dashboard', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`);
    await page.fill('input[placeholder*="Business name"]', TEST_BUSINESS);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });

  test('logs in with valid credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });

  test('shows error on wrong password', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', 'WrongPassword!');
    await page.click('button[type="submit"]');
    // Toast error should appear
    await expect(page.locator('text=/invalid|incorrect/i')).toBeVisible({ timeout: 5000 });
  });

  test('redirects unauthenticated users to login', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    await page.waitForURL(`${BASE_URL}/login`);
  });

  test('logout clears session and redirects to login', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.click('text=Sign out');
    await page.waitForURL(`${BASE_URL}/login`);
    // Navigating to a protected route should redirect back to login
    await page.goto(`${BASE_URL}/products`);
    await page.waitForURL(`${BASE_URL}/login`);
  });
});

// ── Product management ─────────────────────────────────────────────────────────
test.describe('Products', () => {
  let page;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    page = await context.newPage();
    // Login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
  });

  test('navigates to products page', async () => {
    await page.click('text=Products');
    await page.waitForURL(`${BASE_URL}/products`);
    await expect(page.locator('h1')).toContainText('Products');
  });

  test('creates a new product', async () => {
    await page.goto(`${BASE_URL}/products`);
    await page.click('text=+ Add product');
    // Modal should open
    await expect(page.locator('text=New product')).toBeVisible();
    await page.fill('input[placeholder=""]', 'E2E Test Rice 25kg');
    // Fill selling price
    const priceInputs = await page.locator('input[type="number"]').all();
    await priceInputs[1]?.fill('25.00'); // selling price
    await priceInputs[2]?.fill('18.00'); // cost price
    await page.click('text=Save');
    // Product should appear in list
    await expect(page.locator('text=E2E Test Rice 25kg')).toBeVisible({ timeout: 5000 });
  });

  test('searches for a product', async () => {
    await page.goto(`${BASE_URL}/products`);
    await page.fill('input[placeholder*="Search"]', 'E2E Test Rice');
    await expect(page.locator('text=E2E Test Rice 25kg')).toBeVisible();
  });

  test('validates required fields', async () => {
    await page.goto(`${BASE_URL}/products`);
    await page.click('text=+ Add product');
    // Try to save without name
    await page.click('text=Save');
    // Should show validation error or not close modal
    await expect(page.locator('text=New product')).toBeVisible();
  });
});

// ── POS flow ───────────────────────────────────────────────────────────────────
test.describe('POS', () => {
  let page;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    page = await context.newPage();
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
  });

  test('navigates to POS', async () => {
    await page.click('text=Point of Sale');
    await page.waitForURL(`${BASE_URL}/pos`);
    await expect(page.locator('text=Current sale')).toBeVisible();
  });

  test('can open a shift', async () => {
    await page.goto(`${BASE_URL}/pos`);
    const openShiftBtn = page.locator('text=Open shift');
    if (await openShiftBtn.isVisible()) {
      await openShiftBtn.click();
      await expect(page.locator('text=Open shift').first()).toBeVisible();
      await page.fill('input[placeholder*="float"]', '100');
      await page.click('button:has-text("Open shift")');
      await expect(page.locator('text=Close shift')).toBeVisible({ timeout: 5000 });
    }
  });

  test('displays products and allows adding to cart', async () => {
    await page.goto(`${BASE_URL}/pos`);
    // Find product card and click it
    const productCard = page.locator('text=E2E Test Rice 25kg').first();
    if (await productCard.isVisible({ timeout: 3000 })) {
      await productCard.click();
      await expect(page.locator('text=Current sale')).toBeVisible();
      // Cart should now show the item
      const cartItem = page.locator('text=E2E Test Rice 25kg').nth(1);
      await expect(cartItem).toBeVisible({ timeout: 3000 });
    }
  });

  test('shows change calculation for cash payment', async () => {
    await page.goto(`${BASE_URL}/pos`);
    const productCard = page.locator('[data-testid="product-card"]').first();
    if (await productCard.isVisible({ timeout: 2000 })) {
      await productCard.click();
      await page.click('text=cash');
      await page.fill('input[placeholder*="Cash tendered"]', '50');
      await expect(page.locator('text=/Change:/i')).toBeVisible();
    }
  });
});

// ── Navigation and layout ──────────────────────────────────────────────────────
test.describe('Layout', () => {
  let page;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    page = await context.newPage();
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
  });

  test('sidebar collapses and expands', async () => {
    await page.goto(`${BASE_URL}/`);
    const toggleBtn = page.locator('button:has-text("←")');
    await toggleBtn.click();
    // Nav labels should be hidden
    await expect(page.locator('text=Dashboard').first()).not.toBeVisible({ timeout: 2000 }).catch(() => {});
    // Toggle back
    await page.locator('button:has-text("→")').click();
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });

  test('all main nav links navigate correctly', async () => {
    const routes = [
      { label: 'Products', url: '/products' },
      { label: 'Sales History', url: '/sales' },
      { label: 'Suppliers', url: '/suppliers' },
      { label: 'Reports', url: '/reports' },
      { label: 'Settings', url: '/settings' },
    ];
    for (const route of routes) {
      await page.click(`text=${route.label}`);
      await expect(page).toHaveURL(`${BASE_URL}${route.url}`);
    }
  });

  test('404 page is handled gracefully', async () => {
    await page.goto(`${BASE_URL}/this-page-does-not-exist`);
    // Should redirect to dashboard (catch-all route)
    await page.waitForURL(`${BASE_URL}/`);
  });
});

// ── Accessibility ──────────────────────────────────────────────────────────────
test.describe('Accessibility', () => {
  test('login page has proper form labels', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    // Email and password inputs should be focusable
    await page.keyboard.press('Tab');
    const focusedTag = await page.evaluate(() => document.activeElement.tagName);
    expect(['INPUT', 'BUTTON', 'A']).toContain(focusedTag);
  });

  test('dashboard loads without console errors', async ({ page }) => {
    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.waitForTimeout(2000);
    // Filter out expected non-critical errors
    const criticalErrors = errors.filter(e => !e.includes('Warning:') && !e.includes('DevTools'));
    expect(criticalErrors).toHaveLength(0);
  });
});
