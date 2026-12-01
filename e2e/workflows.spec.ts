import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const seedAdminSession = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    localStorage.setItem('user', JSON.stringify({ name: 'Admin User', email: 'admin@example.com', role: 'admin' }));
    localStorage.setItem('isAuthenticated', 'true');
  });
};

test.describe('core workflows (demo data-service)', () => {
  test('students directory filters the list by search term', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/students');
    await expect(page.getByRole('table')).toBeVisible();

    await page.getByRole('textbox', { name: 'Search students' }).fill('Ali');
    // Only real data rows carry `.font-medium` name text (skeleton rows do not).
    await expect
      .poll(async () => {
        const names = await page.locator('tbody tr td:first-child .font-medium').allInnerTexts();
        return names.length > 0 && names.every((n) => n.toLowerCase().includes('ali'));
      })
      .toBe(true);
  });

  test('attendance register marks all present and saves', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/attendance');
    await expect(page.getByRole('heading', { name: 'Attendance Register' })).toBeVisible();

    await page.getByRole('button', { name: /Mark all present/i }).click();
    // Every student's Present control is pressed.
    const presentButtons = page.getByRole('button', { name: 'Present', exact: true });
    const n = await presentButtons.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      await expect(presentButtons.nth(i)).toHaveAttribute('aria-pressed', 'true');
    }

    await page.getByRole('button', { name: /Save attendance/i }).click();
    await expect(page.getByText(/Attendance saved/i).first()).toBeVisible();
  });

  test('teacher profile opens its assigned classes', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/teachers');
    await page.getByRole('button', { name: /View profile/i }).first().click();
    await expect(page.getByRole('heading', { level: 2, name: 'Assigned Classes' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Grade \d{2}-[A-Z]/ }).first()).toBeVisible();
  });

  test('sidebar navigates to notifications and back to dashboard', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dashboard');
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await nav.getByRole('link', { name: 'Notifications' }).click();
    await expect(page).toHaveURL(/\/notifications$/);
    await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible();
  });

  test('reports generates a class summary and exports a CSV with correct headers', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();

    await page.getByRole('button', { name: /generate/i }).click();
    await expect(page.getByRole('table')).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /csv/i }).click(),
    ]);
    const path = await download.path();
    const content = readFileSync(path, 'utf8');
    expect(content).toContain('Class,Students,Avg attendance,At risk');
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
  });

  test('subjects directory lists subjects', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/subjects');
    await expect(page.getByRole('heading', { name: 'Subjects' })).toBeVisible();
    await expect.poll(async () => page.locator('main h2').count()).toBeGreaterThan(0);
  });

  test('timetable shows the weekly schedule for a class', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/timetable');
    await expect(page.getByRole('heading', { name: 'Timetable' })).toBeVisible();
    await page.getByLabel('Layout').selectOption('list');
    await expect.poll(async () => page.getByRole('row').count()).toBeGreaterThan(1);
  });

  test('analytics renders derived KPIs and class performance', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible();
    await expect(page.getByText('Attendance rate').first()).toBeVisible();
    await expect.poll(async () => page.getByRole('progressbar').count()).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: /Class performance/ })).toBeVisible();
  });

  test('settings preferences persist across a reload', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

    const weekly = page.locator('#pref-weekly');
    await weekly.check();
    await page.getByRole('button', { name: /^save$/i }).click();

    await page.reload();
    await expect(page.locator('#pref-weekly')).toBeChecked();
  });

  test('alerts acknowledge/dismiss updates status', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/alerts');
    await expect(page.getByRole('heading', { name: 'Attendance Alerts' })).toBeVisible();
    const firstAck = page.getByRole('button', { name: /acknowledge/i }).first();
    await firstAck.click();
    // The corresponding alert now shows an "acknowledged" status chip.
    await expect(page.getByText('acknowledged').first()).toBeVisible();
  });

  test('users: role change updates the directory row', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/users');
    await expect(page.getByRole('heading', { name: /Users & Roles/i })).toBeVisible();

    // Edit the first teacher row (not the current session user).
    await page.getByRole('button', { name: /^Edit /i }).first().click();
    await page.getByLabel('Role', { exact: true }).selectOption('student');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText('student').first()).toBeVisible();
  });

  test('academics: term validation + valid add', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/academics');
    await expect(page.getByRole('heading', { name: 'Academic Administration' })).toBeVisible();

    // Invalid: empty name surfaces an inline validation error.
    await page.getByRole('button', { name: /add term/i }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Name is required' })).toBeVisible();

    // Valid add appears in the list.
    await page.getByLabel('Term name').fill('Term E2E');
    await page.getByLabel('Start date').fill('2030-01-01');
    await page.getByLabel('End date').fill('2030-04-30');
    await page.getByRole('button', { name: /add term/i }).click();
    await expect(page.getByText('Term E2E')).toBeVisible();
  });

  test('attendance correction records a new status + audit entry', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/attendance?class=class_10a');
    await expect(page.getByRole('heading', { name: 'Attendance Register' })).toBeVisible();

    await page.getByRole('button', { name: /^correct$/i }).first().click();
    await page.getByRole('combobox', { name: 'New status' }).selectOption('excused');
    await page.getByLabel('Reason').fill('E2E medical note');
    await page.getByRole('button', { name: /save correction/i }).click();

    await expect(page.getByRole('heading', { name: 'Recent corrections' })).toBeVisible();
    await expect(page.getByText(/E2E medical note/).first()).toBeVisible();
  });

  test('role-aware access: a student cannot open an admin route', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('user', JSON.stringify({ name: 'Student User', email: 'student@example.com', role: 'student' }));
      localStorage.setItem('isAuthenticated', 'true');
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/users');
    await expect(page.getByText('Access Denied')).toBeVisible();
  });

  test('role-aware navigation: a teacher sees academic routes but not admin-only routes', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('user', JSON.stringify({ name: 'Teacher User', email: 'teacher@example.com', role: 'teacher' }));
      localStorage.setItem('isAuthenticated', 'true');
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dashboard');

    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(nav.getByRole('link', { name: 'Attendance' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Reports' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Users' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Academics' })).toHaveCount(0);

    await nav.getByRole('link', { name: 'Attendance' }).click();
    await expect(page).toHaveURL(/\/attendance$/);
  });

  test('dashboard KPI total matches the students directory count', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/students');
    await expect(page.getByRole('heading', { name: 'Students', level: 1 })).toBeVisible();
    await expect.poll(async () => page.evaluate(() => /of \d+ students/.test(document.body.innerText))).toBe(true);
    const studentsTotal = await page.evaluate(() => {
      const m = document.body.innerText.match(/of (\d+) students/);
      return m ? m[1] : null;
    });

    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect.poll(async () => page.evaluate(() => /Enrolled across classes/.test(document.body.innerText))).toBe(true);
    const dashTotal = await page.evaluate(() => {
      const label = Array.from(document.querySelectorAll('p')).find((p) => (p.textContent || '').trim() === 'Total Students');
      const value = label && label.nextElementSibling ? label.nextElementSibling.textContent : '';
      const m = (value || '').match(/(\d[\d,]*)/);
      return m ? m[1] : null;
    });

    expect(studentsTotal).not.toBeNull();
    expect(dashTotal).not.toBeNull();
    expect((dashTotal as string).replace(/,/g, '')).toBe(studentsTotal);
  });

  test('subjects: create a subject (validated) and duplicate is rejected', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/subjects');
    await expect(page.getByRole('heading', { name: 'Subjects' })).toBeVisible();

    await page.getByRole('button', { name: /add subject/i }).click();
    await page.getByLabel('Name').fill('Physics');
    await page.getByLabel('Code').fill('PHY');
    await page.getByLabel('Class').selectOption({ index: 1 });
    await page.getByLabel('Teacher').selectOption({ index: 1 });
    await page.getByRole('button', { name: /^save$/i }).click();
    // Already seeded with a "Physics" subject -> duplicate rejected with an accessible error.
    await expect(page.getByRole('alert').filter({ hasText: /duplicate/i })).toBeVisible();
  });

  test('timetable: overlapping lesson is rejected, adjacent lesson is allowed', async ({ page }) => {
    await seedAdminSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/timetable?class=class_10a');
    await expect(page.getByRole('heading', { name: 'Timetable' })).toBeVisible();
    await page.getByLabel('Layout').selectOption('list');
    await expect.poll(async () => page.getByRole('row').count()).toBeGreaterThan(1);

    await page.getByRole('button', { name: /add lesson/i }).click();
    await page.getByLabel('Day').selectOption('Monday');
    await page.getByLabel('Start').fill('08:30');
    await page.getByLabel('End').fill('09:30');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText(/conflicts with another lesson/i)).toBeVisible();

    await page.getByLabel('Start').fill('09:00');
    await page.getByLabel('End').fill('10:00');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText(/conflicts with another lesson/i)).toHaveCount(0);
    await expect(page.getByRole('cell', { name: '10:00' }).first()).toBeVisible();
  });
});
