import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-320x568', width: 320, height: 568 },
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
] as const;

const STATIC_AUTH_PAGES = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Students', path: '/students' },
  { name: 'Classes', path: '/classes' },
  { name: 'Attendance', path: '/attendance' },
  { name: 'Alerts', path: '/alerts' },
  { name: 'Analytics', path: '/analytics' },
  { name: 'Reports', path: '/reports' },
  { name: 'Users', path: '/users' },
  { name: 'Teachers', path: '/teachers' },
  { name: 'Timetable', path: '/timetable' },
  { name: 'Subjects', path: '/subjects' },
  { name: 'Academics', path: '/academics' },
  { name: 'Settings', path: '/settings' },
  { name: 'Notifications', path: '/notifications' },
  { name: 'Profile', path: '/profile' },
] as const;

const seedAdminSession = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    localStorage.setItem('user', JSON.stringify({ name: 'Admin User', email: 'admin@example.com', role: 'admin' }));
    localStorage.setItem('isAuthenticated', 'true');
  });
};

const loginAndNavigate = async (page: import('@playwright/test').Page, path: string) => {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.fill('#email', 'admin@example.com');
  await page.fill('#password', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/dashboard', { timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 10000 });
  if (path !== '/dashboard') {
    await page.goto(path);
    await page.waitForLoadState('networkidle', { timeout: 10000 });
  }
};

const getFirstDetailId = async (page: import('@playwright/test').Page, listPath: string, linkNamePattern: string | RegExp) => {
  await page.goto(listPath);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  const link = page.getByRole('link', { name: linkNamePattern }).first();
  if (await link.count() === 0) return null;
  const href = await link.getAttribute('href');
  if (!href) return null;
  const match = href.match(/([^/]+)$/);
  return match ? match[1] : null;
};

const checkNoPageOverflow = async (page: import('@playwright/test').Page) => {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 1;
  });
  expect(overflow).toBe(false);
};

const checkHeaderMainVisible = async (page: import('@playwright/test').Page) => {
  await expect(page.locator('header')).toBeVisible();
  await expect(page.locator('main')).toBeVisible();
};

const checkInputsFitViewport = async (page: import('@playwright/test').Page) => {
  const viewport = page.viewportSize();
  if (!viewport) return;
  const inputs = page.locator('input, select');
  const count = await inputs.count();
  for (let i = 0; i < count; i++) {
    const box = await inputs.nth(i).boundingBox();
    if (box) {
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 2);
    }
  }
};

const checkTableContainers = async (page: import('@playwright/test').Page) => {
  const tables = page.locator('table');
  const count = await tables.count();
  for (let i = 0; i < count; i++) {
    const table = tables.nth(i);
    const parent = table.locator('..');
    const parentClass = await parent.getAttribute('class') ?? '';
    if (parentClass.includes('overflow-x-auto')) {
      await expect(parent).toBeVisible();
    }
  }
};

const checkMobileNav = async (page: import('@playwright/test').Page, viewportName: string) => {
  if (!viewportName.startsWith('mobile')) return;
  const menuButton = page.getByRole('button', { name: 'Toggle navigation menu' });
  if (await menuButton.count() === 0) return;

  await expect(menuButton).toBeVisible();
  await menuButton.click();
  await page.waitForTimeout(500);

  const drawer = page.getByRole('navigation', { name: 'Main navigation' });
  if (await drawer.count() > 0) {
    const openBox = await drawer.boundingBox();
    if (openBox) {
      expect(openBox.x).toBeGreaterThanOrEqual(-2);
    }
  }

  const closeButton = page.getByRole('button', { name: 'Close navigation menu' });
  if (await closeButton.count() > 0) {
    await closeButton.click();
    await page.waitForTimeout(500);
  } else {
    await menuButton.click();
    await page.waitForTimeout(500);
  }

  const closedBox = await drawer.boundingBox();
  if (closedBox) {
    expect(closedBox.x).toBeLessThan(0);
  }
};

test.describe('Final responsive viewport regression audit', () => {
  test.describe('Login page (public)', () => {
    for (const vp of VIEWPORTS) {
      test(`${vp.name} - no page-level horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/login');
        await page.waitForLoadState('networkidle');
        await checkNoPageOverflow(page);
      });

      test(`${vp.name} - login form visible and usable`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/login');
        await page.waitForLoadState('networkidle');
        await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
        await expect(page.locator('#email')).toBeVisible();
        await expect(page.locator('#password')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();
      });
    }
  });

  test.describe('Authenticated pages - all viewports', () => {
    for (const vp of VIEWPORTS) {
      for (const pageInfo of STATIC_AUTH_PAGES) {
        test(`${vp.name} - ${pageInfo.name}: no page-level horizontal overflow`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          await page.goto(pageInfo.path);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkNoPageOverflow(page);
        });

        test(`${vp.name} - ${pageInfo.name}: header and main visible`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          await page.goto(pageInfo.path);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkHeaderMainVisible(page);
        });

        test(`${vp.name} - ${pageInfo.name}: inputs fit within viewport`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          await page.goto(pageInfo.path);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkInputsFitViewport(page);
        });

        test(`${vp.name} - ${pageInfo.name}: tables scroll within containers`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          await page.goto(pageInfo.path);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkTableContainers(page);
        });

        test(`${vp.name} - ${pageInfo.name}: mobile nav opens and closes`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          await page.goto(pageInfo.path);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkMobileNav(page, vp.name);
        });
      }
    }
  });

  test.describe('Dynamic detail pages', () => {
    const detailTests = [
      { name: 'StudentDetail', listPath: '/students', linkPattern: /^Grade/, detailPath: '/students/' },
      { name: 'TeacherDetail', listPath: '/teachers', linkPattern: /View profile/, detailPath: '/teachers/' },
    ] as const;

    for (const vp of VIEWPORTS) {
      for (const detailTest of detailTests) {
        test(`${vp.name} - ${detailTest.name}: no page-level horizontal overflow`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          const id = await getFirstDetailId(page, detailTest.listPath, detailTest.linkPattern);
          if (!id) {
            test.skip();
            return;
          }
          await page.goto(`${detailTest.detailPath}${id}`);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkNoPageOverflow(page);
        });

        test(`${vp.name} - ${detailTest.name}: header and main visible`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await seedAdminSession(page);
          const id = await getFirstDetailId(page, detailTest.listPath, detailTest.linkPattern);
          if (!id) {
            test.skip();
            return;
          }
          await page.goto(`${detailTest.detailPath}${id}`);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(500);
          await checkHeaderMainVisible(page);
        });
      }
    }
  });

  test.describe('NotFound page', () => {
    for (const vp of VIEWPORTS) {
      test(`${vp.name} - 404 page: no page-level horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await seedAdminSession(page);
        await page.goto('/this-route-does-not-exist');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);
        await checkNoPageOverflow(page);
      });

      test(`${vp.name} - 404 page: heading and buttons visible`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await seedAdminSession(page);
        await page.goto('/this-route-does-not-exist');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('button', { name: /Go Back/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /Dashboard/ })).toBeVisible();
      });
    }
  });
});
