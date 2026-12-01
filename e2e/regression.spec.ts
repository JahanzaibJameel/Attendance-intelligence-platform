import { test, expect } from '@playwright/test';

const criticalPages = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Students', path: '/students' },
  { name: 'Analytics', path: '/analytics' },
  { name: 'Classes', path: '/classes' },
  { name: 'Alerts', path: '/alerts' },
  { name: 'Reports', path: '/reports' },
  { name: 'Settings', path: '/settings' },
  { name: 'Profile', path: '/profile' },
];

const viewports = {
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 800 },
} as const;

const loginAndNavigate = async (page: import('@playwright/test').Page, path: string) => {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.fill('#email', 'admin@example.com');
  await page.fill('#password', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/dashboard', { timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 10000 });
  await page.waitForTimeout(1000);
  if (path !== '/dashboard') {
    await page.goto(path);
    await page.waitForLoadState('networkidle', { timeout: 10000 });
    await page.waitForTimeout(500);
  }
};

test.describe('Responsive regression audit', () => {
  for (const [vpName, vp] of Object.entries(viewports)) {
    for (const pageInfo of criticalPages) {
      test(`${vpName} (${vp.width}x${vp.height}) - ${pageInfo.name} page: no horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await loginAndNavigate(page, pageInfo.path);

        const hasHorizontalScroll = await page.evaluate(() => {
          return document.body.scrollWidth > window.innerWidth + 1;
        });
        expect(hasHorizontalScroll).toBe(false);
      });

      test(`${vpName} (${vp.width}x${vp.height}) - ${pageInfo.name} page: header and main visible`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await loginAndNavigate(page, pageInfo.path);

        await expect(page.getByRole('banner')).toBeVisible();
        await expect(page.getByRole('main')).toBeVisible();
      });
    }
  }

  test.describe('Dark mode', () => {
    for (const [vpName, vp] of Object.entries(viewports)) {
      test(`${vpName} - dark theme renders without overflow`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await loginAndNavigate(page, '/dashboard');

        const themeToggle = page.locator('button[aria-label*="theme"], button[aria-label*="Theme"], button[title*="theme"], button[title*="Theme"]');
        if (await themeToggle.count() > 0) {
          await themeToggle.click();
          await page.waitForTimeout(1000);
        }

        const hasHorizontalScroll = await page.evaluate(() => {
          return document.body.scrollWidth > window.innerWidth + 1;
        });
        expect(hasHorizontalScroll).toBe(false);
      });
    }
  });

  test.describe('Navigation drawer on mobile', () => {
    test('sidebar opens on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await loginAndNavigate(page, '/dashboard');

      const menuButton = page.locator('button[aria-label*="menu"], button[aria-label*="Menu"], button[aria-label*="navigation"]');
      await expect(menuButton).toBeVisible();

      await menuButton.click();
      await page.waitForTimeout(500);

      const overlay = page.locator('.fixed.inset-0');
      await expect(overlay).toBeVisible();
    });

    test('menu button hidden on desktop', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await loginAndNavigate(page, '/dashboard');

      const menuButton = page.locator('button[aria-label*="menu"], button[aria-label*="Menu"], button[aria-label*="navigation"]');
      const isVisible = await menuButton.isVisible();
      expect(isVisible).toBe(false);
    });
  });

  test.describe('Tables on mobile', () => {
    test('Students page displays mobile cards on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await loginAndNavigate(page, '/students');

      await expect(page.getByRole('table')).toBeHidden();
      await expect(page.getByRole('checkbox', { name: /^Select / }).first()).toBeVisible();
    });

    test('Risk alerts table scrollable on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await loginAndNavigate(page, '/dashboard');

      const tableContainer = page.locator('.overflow-x-auto');
      if (await tableContainer.count() > 0) {
        await expect(tableContainer.first()).toBeVisible();
      }
    });
  });

  test.describe('Forms on mobile', () => {
    test('Login form usable on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/login');
      await page.waitForLoadState('networkidle');

      await expect(page.locator('#email')).toBeVisible();
      await expect(page.locator('#password')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('Profile form fields visible on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await loginAndNavigate(page, '/profile');

      await page.click('text=Edit profile');
      await page.waitForTimeout(500);

      const inputs = page.locator('input');
      expect(await inputs.count()).toBeGreaterThan(0);
    });
  });

  test.describe('Search and filter on mobile', () => {
    for (const pageInfo of criticalPages) {
      test(`${pageInfo.name} - inputs fit within viewport`, async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await loginAndNavigate(page, pageInfo.path);

        const inputs = page.locator('input[type="search"], input[type="text"], select');
        const count = await inputs.count();
        if (count > 0) {
          for (let i = 0; i < count; i++) {
            const box = await inputs.nth(i).boundingBox();
            if (box) {
              expect(box.x + box.width).toBeLessThanOrEqual(400);
            }
          }
        }
      });
    }
  });

  test.describe('HeatMap in dark mode', () => {
    test('HeatMap renders in dark theme', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await loginAndNavigate(page, '/analytics');

      const themeToggle = page.locator('button[aria-label*="theme"], button[aria-label*="Theme"], button[title*="theme"], button[title*="Theme"]');
      if (await themeToggle.count() > 0) {
        await themeToggle.click();
        await page.waitForTimeout(1000);
      }

      const heatMap = page.locator('text=Weekly Attendance Pattern');
      if (await heatMap.count() > 0) {
        await expect(heatMap).toBeVisible();
        await expect(page.locator('text=Less')).toBeVisible();
        await expect(page.locator('text=More')).toBeVisible();
      }
    });
  });
});
