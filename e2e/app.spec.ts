import { test, expect } from '@playwright/test';

// The app uses demo, localStorage-backed auth. Seed a session deterministically
// instead of driving the login form (out of scope for these smoke tests).
const seedAdminSession = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    localStorage.setItem('user', JSON.stringify({ name: 'Admin User', email: 'admin@example.com', role: 'admin' }));
    localStorage.setItem('isAuthenticated', 'true');
  });
};

test.describe('authenticated app shell', () => {
  test('direct navigation to a protected route renders the shell and sidebar', async ({ page }) => {
    await     seedAdminSession(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Theme toggle/i })).toBeVisible();
    // Attendance is conveyed via an accessible progressbar (value, not color alone).
    await expect(page.getByRole('progressbar', { name: 'Attendance' }).first()).toBeVisible();
  });

  test('mobile navigation opens the off-canvas drawer and navigates to a section', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedAdminSession(page);
    await page.goto('/dashboard');

    const drawer = page.getByRole('navigation', { name: 'Main navigation' });

    // Drawer starts closed (translated off-canvas: negative x).
    const closedBox = await drawer.boundingBox();
    expect(closedBox?.x ?? 0).toBeLessThan(0);

    await page.getByRole('button', { name: 'Toggle navigation menu' }).click();

    // Drawer slides on-screen (x reaches ~0).
    await expect
      .poll(async () => (await drawer.boundingBox())?.x ?? -999)
      .toBeGreaterThanOrEqual(-2);

    await drawer.getByRole('link', { name: /Alerts/ }).click();
    await expect(page).toHaveURL(/\/alerts$/);
  });
});
