import { expect, test } from '@playwright/test';

const templates = [
  'assignment-dossier',
  'study-scrapbook',
  'swiss-casestudy',
  'academic-bento',
  'editorial-magazine',
  'academic-print-cv',
  'folio-flow',
  'studio-atelier',
  'contour-telemetry',
  'cyber-lanyard',
  'kinetic-gallery',
];

test('V1 templates retain Studio image and layout editing', async ({ page }) => {
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();

  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  const sectionNavigation = page.getByLabel('Bố cục Sections và Giao diện');
  const canvas = page.getByTestId('studio-editable-canvas');
  const editedRole = 'Studio layout proof role';
  const avatarFile = {
    name: 'studio-layout.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#dbeafe"/><circle cx="80" cy="80" r="52" fill="#1d4ed8"/></svg>',
    ),
  };

  for (const templateId of templates) {
    await selector.selectOption(templateId);
    const root = canvas.locator(`.theme-${templateId}`).first();
    await expect(root).toBeVisible();
    await sectionNavigation.getByText(/Bìa mở đầu \(Hero\)/).click();
    const editableRole = page
      .getByRole('complementary', { name: 'Bảng chỉnh sửa chi tiết Section' })
      .getByRole('textbox', { name: 'Chức danh / Ngành học' });
    await expect(editableRole).toBeVisible();
    const hero = root.locator('[data-section-type="hero"]').first();

    await editableRole.fill(editedRole);
    await expect(hero).toContainText(editedRole);

    await page
      .getByRole('checkbox', { name: 'Hiển thị ảnh ở trang đầu' })
      .check();
    await page
      .getByLabel('Tải ảnh Hero', { exact: false })
      .setInputFiles(avatarFile);
    const heroImage = hero.locator(
      'img[src^="data:image/svg+xml;base64,"]',
    );
    await expect(heroImage).toBeVisible();

    const splitLeft = page.getByRole('button', { name: 'Chia đôi (Ảnh trái)' });
    const splitRight = page.getByRole('button', { name: 'Chia đôi (Ảnh phải)' });
    await splitLeft.click();
    await expect(splitLeft).toHaveAttribute('aria-pressed', 'true');
    await splitRight.click();
    await expect(splitRight).toHaveAttribute('aria-pressed', 'true');
    await expect(hero).toContainText(editedRole);
  }

  await selector.selectOption('assignment-dossier');
  await sectionNavigation.getByText(/Bìa mở đầu \(Hero\)/).click();
  await page
    .getByRole('checkbox', { name: 'Hiển thị ảnh ở trang đầu' })
    .uncheck();
  await expect(
    canvas
      .locator('.theme-assignment-dossier [data-section-type="hero"]')
      .locator('img[src^="data:image/svg+xml;base64,"]'),
  ).toHaveCount(0);
});

test('V1 motion reveals content and honors reduced motion without moving focus', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('assignment-dossier');

  const root = page
    .getByTestId('studio-editable-canvas')
    .locator('.theme-assignment-dossier')
    .first();
  await expect(root).toBeVisible();
  const revealTargets = root.locator(
    '.reveal-on-scroll, .reveal-zoom, .reveal-slide-left, .reveal-slide-right',
  );
  const offscreenIndex = await revealTargets.evaluateAll((elements) =>
    elements.findIndex(
      (element) => element.getBoundingClientRect().top > window.innerHeight,
    ),
  );
  expect(offscreenIndex).toBeGreaterThanOrEqual(0);
  const offscreenReveal = revealTargets.nth(offscreenIndex);

  await expect
    .poll(() => offscreenReveal.evaluate((element) => getComputedStyle(element).opacity))
    .toBe('0');
  await offscreenReveal.scrollIntoViewIfNeeded();
  await expect
    .poll(() => offscreenReveal.evaluate((element) => getComputedStyle(element).opacity))
    .toBe('1');

  const layoutControl = page.getByRole('button', { name: 'Split Modern' });
  await layoutControl.focus();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(layoutControl).toBeFocused();

  const reducedMotionState = await root.evaluate((element) => {
    const revealOpacity = Array.from(
      element.querySelectorAll(
        '.reveal-on-scroll, .reveal-zoom, .reveal-slide-left, .reveal-slide-right',
      ),
    ).map((target) => getComputedStyle(target).opacity);
    const activeAnimations = Array.from(
      element.querySelectorAll(
        '.animate-fade-in-up, .animate-fade-in, .animate-float, .animate-glow, .sparkle-particles',
      ),
    ).filter((target) => getComputedStyle(target).animationName !== 'none');

    return { revealOpacity, activeAnimations: activeAnimations.length };
  });
  expect(reducedMotionState.revealOpacity.every((opacity) => opacity === '1')).toBe(
    true,
  );
  expect(reducedMotionState.activeAnimations).toBe(0);
});

test('Folio Flow applies Studio hero layouts and opens project details by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('folio-flow');
  await page
    .getByLabel('Bố cục Sections và Giao diện')
    .getByText(/Bìa mở đầu \(Hero\)/)
    .click();

  const root = page
    .getByTestId('studio-editable-canvas')
    .locator('.theme-folio-flow')
    .first();
  const hero = root.locator('[data-section-type="hero"]');
  const editor = page.getByRole('complementary', {
    name: 'Bảng chỉnh sửa chi tiết Section',
  });
  const avatarFile = {
    name: 'folio-flow-layout.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#dbeafe"/></svg>',
    ),
  };
  await page
    .getByRole('checkbox', { name: 'Hiển thị ảnh ở trang đầu' })
    .check();
  await page.getByLabel('Tải ảnh Hero', { exact: false }).setInputFiles(avatarFile);
  const heroImage = hero.locator('img[src^="data:image/svg+xml;base64,"]');
  await expect(heroImage).toBeVisible();
  await editor
    .getByRole('textbox', { name: 'Chức danh / Ngành học' })
    .fill('Nhà thiết kế trải nghiệm người dùng và chiến lược gia sản phẩm số');

  const imagePosition = async () =>
    hero.evaluate((element) => {
      const image = element.querySelector('img');
      const heading = element.querySelector('h1');
      if (!image || !heading) return null;
      const imageRect = image.getBoundingClientRect();
      const headingRect = heading.getBoundingClientRect();
      return {
        imageCenter: imageRect.left + imageRect.width / 2,
        headingCenter: headingRect.left + headingRect.width / 2,
      };
    });

  const imageLeft = page.getByRole('button', { name: 'Chia đôi (Ảnh trái)' });
  await imageLeft.click();
  await expect(imageLeft).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => {
      const position = await imagePosition();
      return position && position.imageCenter < position.headingCenter;
    })
    .toBe(true);

  const imageRight = page.getByRole('button', { name: 'Chia đôi (Ảnh phải)' });
  await imageRight.click();
  await expect(imageRight).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => {
      const position = await imagePosition();
      return position && position.imageCenter > position.headingCenter;
    })
    .toBe(true);
  await imageLeft.click();
  await expect(imageLeft).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => {
      const position = await imagePosition();
      return position && position.imageCenter < position.headingCenter;
    })
    .toBe(true);
  await expect(
    root.getByRole('progressbar', { name: 'Tiến độ chương mục' }),
  ).toBeVisible();

  const longRole = hero.getByText(
    'Nhà thiết kế trải nghiệm người dùng và chiến lược gia sản phẩm số',
  );
  await expect(longRole).toBeVisible();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [layout, heroBounds, roleBounds, heroGeometry] = await Promise.all([
      root.evaluate((element) => {
      const header = element.querySelector('header');
      const brand = header?.querySelector('.ff-serif');
      const counter = header?.querySelector('[aria-label="Vị trí chương hiện tại"]');
      const rhythm = header?.querySelector('button[aria-label*="nhịp điệu"]');
      const menu = header?.querySelector(
        'button[aria-label="Mở mục lục Portfolio"]',
      );
      if (!brand || !counter || !rhythm || !menu) return null;
      const right = (target: Element) => target.getBoundingClientRect().right;
      const left = (target: Element) => target.getBoundingClientRect().left;
      return {
        brandWidth: brand.getBoundingClientRect().width,
        brandBeforeCounter: right(brand) <= left(counter) + 1,
        counterBeforeControls: right(counter) <= left(rhythm) + 1,
        rhythmBeforeMenu: right(rhythm) <= left(menu) + 1,
      };
      }),
      hero.boundingBox(),
      longRole.boundingBox(),
      hero.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const heading = element.querySelector('h1');
        const image = element.querySelector('img');
        const headingBounds = heading?.getBoundingClientRect();
        const imageBounds = image?.getBoundingClientRect();
        return {
          contentFits: Array.from(element.querySelectorAll('h1, img')).every((target) => {
          const targetBounds = target.getBoundingClientRect();
          return (
            targetBounds.left >= bounds.left - 1 &&
            targetBounds.right <= bounds.right + 1
          );
          }),
          headingBeforeImage:
            !headingBounds || !imageBounds || headingBounds.bottom <= imageBounds.top,
        };
      }),
    ]);
    expect(layout, `header elements should fit at ${width}px`).not.toBeNull();
    expect(layout!.brandWidth, `brand visibility at ${width}px`).toBeGreaterThanOrEqual(48);
    expect(layout!.brandBeforeCounter, `brand at ${width}px`).toBe(true);
    expect(layout!.counterBeforeControls, `counter at ${width}px`).toBe(true);
    expect(layout!.rhythmBeforeMenu, `controls at ${width}px`).toBe(true);
    expect(heroBounds).not.toBeNull();
    expect(roleBounds).not.toBeNull();
    expect(
      roleBounds!.x + roleBounds!.width,
      `hero role should wrap within ${width}px`,
    ).toBeLessThanOrEqual(heroBounds!.x + heroBounds!.width + 1);
    expect(heroGeometry.contentFits, `hero content should fit at ${width}px`).toBe(true);
    if (width === 375) {
      expect(heroGeometry.headingBeforeImage).toBe(true);
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  const hideAvatar = page.getByRole('checkbox', {
    name: 'Hiển thị ảnh ở trang đầu',
  });
  await hideAvatar.uncheck();
  await expect(heroImage).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 812 });

  const [heroBounds, roleBounds] = await Promise.all([
    hero.boundingBox(),
    longRole.boundingBox(),
  ]);
  expect(heroBounds).not.toBeNull();
  expect(roleBounds).not.toBeNull();
  expect(roleBounds!.x + roleBounds!.width).toBeLessThanOrEqual(
    heroBounds!.x + heroBounds!.width + 1,
  );

  const menuButton = page.getByRole('button', {
    name: 'Mở mục lục Portfolio',
  });
  const menuBounds = await menuButton.boundingBox();
  expect(menuBounds?.height).toBeGreaterThanOrEqual(44);
  await menuButton.click();
  await expect(
    page.getByRole('dialog', { name: 'Mục lục Portfolio' }),
  ).toBeVisible();
  await menuButton.click();

  const project = root.locator('[data-project-card]').first();
  await expect(project).toBeVisible();
  const projectTitle = await project.locator('h3').innerText();
  await expect(project).toHaveAccessibleName(`Mở chi tiết dự án: ${projectTitle}`);
  await expect(project).toHaveAttribute('aria-haspopup', 'dialog');
  await project.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: projectTitle })).toBeVisible();
});
