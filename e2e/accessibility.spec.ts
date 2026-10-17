import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const seedAdminSession = async (
  page: import('@playwright/test').Page,
  theme?: 'light' | 'dark' | 'system',
) => {
  await page.addInitScript((t) => {
    localStorage.setItem('user', JSON.stringify({ name: 'Admin User', email: 'admin@example.com', role: 'admin' }));
    localStorage.setItem('isAuthenticated', 'true');
    if (t) localStorage.setItem('theme', t);
  }, theme);
};

interface AxeViolation {
  id: string;
  impact?: string | null;
  help: string;
  nodes: Array<{ target: string[] }>;
}

const byImpact = (violations: AxeViolation[], impact: 'critical' | 'serious') =>
  violations
    .filter((v) => v.impact === impact)
    .map((v) => ({ rule: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')) }));

// Scan the page, persist the critical/serious violations for evidence, and return them.
// Scan the page, persist critical/serious violations for evidence, and return them.
// Scans run at reduced motion + a settle delay; `color-contrast` IS enforced.
const scan = async (page: import('@playwright/test').Page, tag: string) => {
  // Let mount-time async data render and staggered opacity/color transitions finish so
  // contrast is measured on final colors (not mid-fade blends).
  await page.waitForTimeout(1200);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const theme = await page.evaluate(() => ({
    cls: document.documentElement.className,
    bodyBg: getComputedStyle(document.body).backgroundColor,
  }));
  try {
    mkdirSync('test-results', { recursive: true });
    writeFileSync(
      `test-results/axe-${tag}.json`,
      JSON.stringify(
        {
          theme,
          violations: violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.map((n) => {
              const cc = (n.any || []).find((c) => c.id === 'color-contrast' && (c as { data?: unknown }).data);
              const d = (cc as { data?: { contrastRatio?: number; fontSize?: number; fontWeight?: number; fgColor?: number[]; bgColor?: number[] } } | undefined)?.data;
              return {
                target: n.target.join(' '),
                ratio: d?.contrastRatio,
                pt: d?.fontSize,
                fw: d?.fontWeight,
                fg: d?.fgColor,
                bg: d?.bgColor,
              };
            }),
          })),
        },
        null,
        2,
      ),
    );
  } catch {
    /* ignore write errors */
  }
  const critical = byImpact(violations, 'critical');
  const serious = byImpact(violations, 'serious');
  const contrastNodes = violations.filter((v) => v.id === 'color-contrast').reduce((n, v) => n + v.nodes.length, 0);
  console.log(`[axe:${tag}] critical=${critical.length} serious=${serious.length} color-contrast=${contrastNodes} total=${violations.length}`);
  return { critical, serious };
};

const APP_ROUTES = ['/students', '/classes', '/alerts', '/settings', '/profile', '/teachers', '/attendance', '/notifications', '/analytics', '/reports', '/subjects', '/timetable', '/users', '/academics'];

test.describe('runtime accessibility (axe-core)', () => {
  // Scan at reduced motion: identical to the recommended "prefers-reduced-motion" study.
  // entry-transition animations (framer opacity/color) must not be measured mid-fade,
  // otherwise text is captured at partial opacity and reads as near-invisible (false positives).
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('login page has no critical or serious violations', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
    const { critical, serious } = await scan(page, 'login');
    expect(critical, 'CRITICAL on /login').toEqual([]);
    expect(serious, 'SERIOUS on /login').toEqual([]);
  });

  test('dashboard has no critical or serious violations', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await seedAdminSession(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('progressbar', { name: 'Attendance' }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    const { critical, serious } = await scan(page, 'dashboard');
    expect(critical, 'CRITICAL on /dashboard').toEqual([]);
    expect(serious, 'SERIOUS on /dashboard').toEqual([]);
  });

  for (const route of APP_ROUTES) {
    test(`${route} has no critical or serious violations`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await seedAdminSession(page);
      await page.goto(route);
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
      const { critical, serious } = await scan(page, route.replace(/\//g, '') || 'root');
      expect(critical, `CRITICAL on ${route}`).toEqual([]);
      expect(serious, `SERIOUS on ${route}`).toEqual([]);
    });
  }

  test('dashboard in dark mode has no critical or serious violations', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await seedAdminSession(page, 'dark');
    await page.goto('/dashboard');
    await expect(page.getByRole('progressbar', { name: 'Attendance' }).first()).toBeVisible();
    await expect(page.locator('html.dark')).toHaveCount(1);
    const { critical, serious } = await scan(page, 'dashboard-dark');
    expect(critical, 'CRITICAL on dark dashboard').toEqual([]);
    expect(serious, 'SERIOUS on dark dashboard').toEqual([]);
  });

  test('open notifications menu has no critical or serious violations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedAdminSession(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    // Let the dashboard content render/settle so KPI + activity behind the menu are not scanned mid-fade.
    await expect(page.getByRole('progressbar', { name: 'Attendance' }).first()).toBeVisible();
    await page.getByRole('button', { name: /Notifications/i }).click();
    await expect(page.locator('.w-80').first()).toBeVisible();
    const { critical, serious } = await scan(page, 'notifications-open');
    expect(critical, 'CRITICAL with notifications open').toEqual([]);
    expect(serious, 'SERIOUS with notifications open').toEqual([]);
  });
});
