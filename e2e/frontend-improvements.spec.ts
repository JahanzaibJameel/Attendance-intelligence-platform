import { test, expect } from '@playwright/test';

const seedAdminSession = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    localStorage.setItem('user', JSON.stringify({ name: 'Admin User', email: 'admin@example.com', role: 'admin' }));
    localStorage.setItem('isAuthenticated', 'true');
  });
};

test.describe('frontend improvements', () => {
  test('class search and CRUD work through accessible dialogs', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/classes');
    await page.getByRole('button', { name: 'Add class' }).click();
    let dialog = page.getByRole('dialog');
    await dialog.getByLabel('Grade').fill('13');
    await dialog.getByLabel('Section').fill('G');
    await dialog.getByRole('button', { name: 'Save class' }).click();
    await expect(page.getByRole('heading', { name: 'Grade 13-G' })).toBeVisible();

    await page.getByRole('button', { name: 'Edit Grade 13-G' }).click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel('Grade').fill('14');
    await dialog.getByRole('button', { name: 'Save class' }).click();
    await expect(page.getByRole('heading', { name: 'Grade 14-G' })).toBeVisible();

    await page.getByRole('button', { name: 'Delete Grade 14-G' }).click();
    await page.getByRole('button', { name: 'Delete class' }).click();
    await expect(page.getByRole('heading', { name: 'Grade 14-G' })).toHaveCount(0);
  });

  test('student edit and bulk status actions update the directory', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/students');
    await page.getByRole('button', { name: 'Edit Ali Khan' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Ali Khan Updated');
    await page.getByRole('button', { name: 'Save student' }).click();
    const row = page.getByRole('row').filter({ hasText: 'Ali Khan Updated' });
    await expect(row).toBeVisible();
    await row.getByRole('checkbox', { name: 'Select Ali Khan Updated' }).check();
    await page.getByRole('button', { name: 'Suspend' }).click();
    await expect(row.getByText('suspended', { exact: true })).toBeVisible();
  });

  test('analytics class and trend drill-down open student records', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/analytics');
    await page.getByRole('row', { name: /10-A/ }).click();
    await expect(page.getByRole('dialog', { name: /10-A drill-down/ })).toBeVisible();
    await expect(page.getByText('Ali Khan').first()).toBeVisible();
    await page.getByRole('button', { name: 'Close analytics details' }).click();

    await page.getByRole('button', { name: /Attendance on \d{4}-\d{2}-\d{2}/ }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('dashboard risk details open an accessible dialog and student profile', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    const viewDetails = page.getByRole('button', { name: 'View Details' }).first();
    await viewDetails.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Risk score')).toBeVisible();
    await page.getByRole('button', { name: 'Open student profile' }).click();
    await expect(page).toHaveURL(/\/students\/student_/);
  });

  test('student CRUD survives reload through IndexedDB', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/students');
    await page.getByRole('button', { name: 'Edit Ali Khan' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Ali Khan Persisted');
    await page.getByRole('button', { name: 'Save student' }).click();
    await expect(page.getByText('Ali Khan Persisted', { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByText('Ali Khan Persisted', { exact: true }).first()).toBeVisible();
  });

  test('report paging excludes the header and invokes browser print for PDF', async ({ page }) => {
    await seedAdminSession(page);
    await page.addInitScript(() => {
      window.print = () => localStorage.setItem('test-print-called', 'yes');
    });
    await page.goto('/reports');
    await page.getByLabel('Report type').selectOption('studentHistory');
    await page.getByRole('button', { name: 'Generate' }).click();
    await expect(page.getByText('Page 1 / 2')).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText('Page 2 / 2')).toBeVisible();
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(4);
    await page.getByRole('button', { name: 'Print / Save PDF' }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('test-print-called'))).toBe('yes');
  });

  test('saved report configurations persist and can be reapplied', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/reports');
    await page.getByLabel('Report type').selectOption('daily');
    await page.getByLabel('Saved configuration name').fill('Daily attendance profile');
    await page.getByRole('button', { name: 'Save configuration' }).click();
    await expect(page.getByText('Daily attendance profile')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Daily attendance profile Daily attendance' })).toBeVisible();
    await page.getByRole('button', { name: 'Daily attendance profile Daily attendance' }).click();
    await expect(page.getByLabel('Report type')).toHaveValue('daily');
  });

  test('interventions persist locally and offline status is announced', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/interventions');
    await page.getByLabel('Follow-up note').fill('Call family to discuss attendance plan.');
    await page.getByRole('button', { name: 'Add follow-up' }).click();
    await expect(page.getByText('Call family to discuss attendance plan.')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Call family to discuss attendance plan.')).toBeVisible();

    await page.context().setOffline(true);
    await expect(page.getByRole('status').getByText(/You are offline/i)).toBeVisible();
    await page.context().setOffline(false);
  });

  test('intervention Kanban status changes persist after reload', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/interventions');
    await page.getByLabel('Follow-up note').fill('Kanban accessibility follow-up');
    await page.getByRole('button', { name: 'Add follow-up' }).click();
    await expect(page.getByText('Kanban accessibility follow-up')).toBeVisible();

    const status = page.getByRole('combobox', { name: /Kanban accessibility follow-up|intervention/ }).last();
    await status.selectOption('resolved');
    await expect(page.getByRole('region', { name: 'Resolved interventions' }).getByText('Kanban accessibility follow-up')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('region', { name: 'Resolved interventions' }).getByText('Kanban accessibility follow-up')).toBeVisible();
  });

  test('timetable switches to the week grid and opens lesson editing', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/timetable?class=class_10a');
    await page.getByLabel('Layout').selectOption('week');
    await expect(page.getByText('Mon', { exact: true })).toBeVisible();
    const lesson = page.getByRole('button', { name: /Edit .* on / }).first();
    await lesson.click();
    await expect(page.getByRole('heading', { name: 'Edit lesson' })).toBeVisible();
  });

  test('notification and alert states survive reload', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/notifications');
    await page.getByRole('button', { name: 'Mark all read' }).click();
    await expect(page.getByText('All caught up')).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByText('All caught up')).toBeVisible();

    await page.goto('/alerts');
    const acknowledge = page.getByRole('button', { name: /acknowledge/i }).first();
    await acknowledge.click();
    await expect(page.getByText('acknowledged').first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByText('acknowledged').first()).toBeVisible();
  });

  test('profile avatar persists locally and can be removed', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/profile');
    await page.locator('#profile-avatar-input').setInputFiles({
      name: 'avatar.png',
      mimeType: 'image/png',
      buffer: Buffer.from('89504e470d0a1a0a', 'hex'),
    });
    await expect(page.getByRole('img', { name: /avatar/i })).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByRole('img', { name: /avatar/i })).toBeVisible();
    await page.getByRole('button', { name: 'Remove avatar' }).click();
    await expect(page.getByRole('img', { name: /avatar/i })).toHaveCount(0);
  });

  test('notification preferences mute attendance alerts and reports', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/settings');
    await page.locator('#pref-attendance').uncheck();
    await page.locator('#pref-weekly').uncheck();
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await page.goto('/notifications');
    await expect(page.getByText('Low attendance alert')).toHaveCount(0);
    await expect(page.getByText('Weekly report ready')).toHaveCount(0);
  });

  test('date format preference changes academic date rendering', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/settings');
    await expect(page.locator('#set-lang option')).toHaveText(['English']);
    await page.locator('#set-date').selectOption('DD/MM/YYYY');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.goto('/academics');
    await expect(page.getByText(/15\/01\/2024 → 30\/04\/2024/)).toBeVisible();
  });

  test('controlled demo reset restores original student records', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/students');
    await page.getByRole('button', { name: 'Edit Ali Khan' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Ali Khan Reset Test');
    await page.getByRole('button', { name: 'Save student' }).click();
    await expect(page.getByText('Ali Khan Reset Test', { exact: true }).first()).toBeVisible();

    await page.goto('/settings');
    await page.getByRole('button', { name: 'Reset demo data' }).click();
    await expect(page.getByRole('dialog', { name: 'Reset demo data?' })).toBeVisible();
    await page.getByRole('dialog', { name: 'Reset demo data?' }).getByRole('button', { name: 'Reset demo data' }).click();

    await page.waitForURL(/\/settings$/, { timeout: 10000 });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    await page.goto('/students');
    await expect(page.getByText('Ali Khan', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Ali Khan Reset Test', { exact: true })).toHaveCount(0);
  });

  test('IndexedDB initializes with seeded demo collections', async ({ page }) => {
    await seedAdminSession(page);
    await page.goto('/dashboard');
    await page.waitForFunction(async () => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('attendance-intelligence-demo');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const seeded = await new Promise<boolean>((resolve, reject) => {
        const transaction = database.transaction(['meta', 'students'], 'readonly');
        const metaRequest = transaction.objectStore('meta').get('seed');
        const studentRequest = transaction.objectStore('students').count();
        transaction.oncomplete = () => resolve(Boolean(metaRequest.result) && studentRequest.result === 24);
        metaRequest.onerror = () => reject(metaRequest.error);
        studentRequest.onerror = () => reject(studentRequest.error);
      });
      database.close();
      return seeded;
    }, undefined, { timeout: 10000 });
    await page.waitForTimeout(1500);

    const result = await page.evaluate(async () => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('attendance-intelligence-demo');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      const counts = await new Promise<Record<string, number>>((resolve, reject) => {
        const storeNames = [
          'students',
          'teachers',
          'classes',
          'subjects',
          'attendance',
          'timetable',
          'alerts',
          'interventions',
          'notifications',
          'users',
          'academics',
          'auditHistory',
          'meta',
        ];
        const transaction = database.transaction(storeNames, 'readonly');
        const output: Record<string, number> = {};
        let remaining = storeNames.length;
        for (const storeName of storeNames) {
          const request = transaction.objectStore(storeName).count();
          request.onsuccess = () => {
            output[storeName] = request.result;
            remaining -= 1;
            if (remaining === 0) resolve(output);
          };
          request.onerror = () => reject(request.error);
        }
      });

      return counts;
    });

    expect(result.students).toBe(24);
    expect(result.teachers).toBe(6);
    expect(result.classes).toBe(6);
    expect(result.subjects).toBe(6);
    expect(result.notifications).toBe(4);
    expect(result.users).toBe(8);
    expect(result.academics).toBe(6);
    expect(result.meta).toBe(1);
  });
});
