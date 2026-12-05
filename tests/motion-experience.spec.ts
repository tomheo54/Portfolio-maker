import { expect, test } from '@playwright/test';

test('Factory and login surfaces respect reduced motion without delaying content', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const factoryHeading = page.getByRole('heading', { level: 1 });
  await expect(factoryHeading).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Bắt đầu tạo Portfolio/ }),
  ).toBeVisible();

  const factoryEntry = page.getByTestId('factory-entry-motion');
  await expect(factoryEntry).toBeVisible();
  await expect
    .poll(() =>
      factoryEntry.evaluate((element) => {
        const style = getComputedStyle(element);
        return { opacity: style.opacity, transform: style.transform };
      }),
    )
    .toEqual({ opacity: '1', transform: 'none' });

  await page.goto('/login');
  const loginCard = page.getByTestId('login-entry-motion');
  const password = page.locator('input[type="password"]');
  await expect(loginCard).toBeVisible();
  await expect(password).toBeFocused();
  await expect
    .poll(() =>
      loginCard.evaluate((element) => {
        const style = getComputedStyle(element);
        return { opacity: style.opacity, transform: style.transform };
      }),
    )
    .toEqual({ opacity: '1', transform: 'none' });
});

test('Batch processing and retry statuses remain readable with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.route('**/api/docx-ingest**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        extractions: [
          {
            detectedAssignments: [{ index: 0, rawHeading: 'Bài 1' }],
            extractedImages: [],
          },
        ],
      }),
    });
  });
  let batchAttempts = 0;
  await page.route('**/api/batch', async (route) => {
    batchAttempts += 1;
    await new Promise((resolve) => setTimeout(resolve, 200));
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Temporary generation failure.' }),
    });
  });

  await page.goto('/batch');
  await page.getByLabel('Thêm nhiều file .docx').setInputFiles({
    name: 'retryable.docx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: Buffer.from('mock DOCX'),
  });

  await expect(page.getByText('1 bài (toàn bộ file)')).toBeVisible();
  await page.getByLabel('Chế độ xử lý hình ảnh').selectOption('docx-extract');
  await page.getByRole('button', { name: 'Chạy sản xuất hàng loạt' }).click();

  const status = page.getByTestId('batch-status-motion');
  await expect(status).toHaveText('Lỗi');
  await expect(
    page.getByText('Temporary generation failure.', { exact: true }),
  ).toBeVisible();
  const retry = page.getByRole('button', { name: 'Chạy lại', exact: true });
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(status).toHaveText('Đang xử lý');
  await expect(status).toHaveText('Lỗi');
  await expect(retry).toBeVisible();
  await expect
    .poll(() =>
      status.evaluate((element) => {
        const style = getComputedStyle(element);
        return { opacity: style.opacity, transform: style.transform };
      }),
    )
    .toEqual({ opacity: '1', transform: 'none' });
  expect(batchAttempts).toBe(2);
});

test('Studio draft dialog keeps keyboard focus predictable when opened and closed', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/studio', { waitUntil: 'networkidle' });

  const trigger = page.getByRole('button', { name: 'Bản nháp' });
  await trigger.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', {
    name: 'Dự án đang làm trên máy này',
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Đóng' })).toBeFocused();
  const motionPanel = page.getByTestId('studio-dialog-motion');
  await expect
    .poll(() =>
      motionPanel.evaluate((element) => {
        const style = getComputedStyle(element);
        return { opacity: style.opacity, transform: style.transform };
      }),
    )
    .toEqual({ opacity: '1', transform: 'none' });

  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('React project details respect reduced motion without changing portfolio content', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/studio?new=1');

  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#projects').first()).toBeVisible({
    timeout: 15_000,
  });
  const openDetails = preview
    .getByRole('button', { name: 'Xem chi tiết bài làm' })
    .first();
  await expect(openDetails).toBeVisible();
  await openDetails.focus();
  await page.keyboard.press('Enter');

  const dialog = preview.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Giải pháp');

  const motionSurface = preview.getByTestId('project-detail-motion');
  await expect(motionSurface).toBeVisible();
  await expect
    .poll(() =>
      motionSurface.evaluate((element) => {
        const style = getComputedStyle(element);
        return { opacity: style.opacity, transform: style.transform };
      }),
    )
    .toEqual({ opacity: '1', transform: 'none' });
});
