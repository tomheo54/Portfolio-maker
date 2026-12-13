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

test('Studio Atelier navigation scrolls in the preview and the Kamon keeps moving', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('studio-atelier');
  await page
    .getByRole('button', { name: 'Quay lại xem trước theo thiết bị' })
    .click();

  const preview = page.frameLocator('iframe').first();
  await expect(preview.locator('.theme-studio-atelier')).toBeVisible();
  const skillsLink = preview.getByRole('link', { name: 'Kỹ năng', exact: true });
  await skillsLink.click();

  const skills = preview.locator('#skills');
  await expect
    .poll(() => skills.evaluate((element) => element.getBoundingClientRect().top))
    .toBeLessThan(300);

  const kamon = preview.getByTestId('atelier-kamon-mark');
  await kamon.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect(kamon).toBeVisible();
  await page.waitForTimeout(900);

  const firstTransform = await kamon.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  await page.waitForTimeout(600);
  const secondTransform = await kamon.evaluate(
    (element) => getComputedStyle(element).transform,
  );

  expect(secondTransform).not.toBe(firstTransform);
});

test('Studio Atelier keeps the Kamon still with reduced motion enabled', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('studio-atelier');
  await page
    .getByRole('button', { name: 'Quay lại xem trước theo thiết bị' })
    .click();

  const preview = page.frameLocator('iframe').first();
  await expect(preview.locator('.theme-studio-atelier')).toBeVisible();
  const kamon = preview.getByTestId('atelier-kamon-mark');
  await kamon.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect(kamon).toBeVisible();

  const firstTransform = await kamon.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  await page.waitForTimeout(500);
  expect(
    await kamon.evaluate((element) => getComputedStyle(element).transform),
  ).toBe(firstTransform);
});

test('FolioFlow public rendering hydrates its inline styles without text mismatches', async ({
  page,
}) => {
  const hydrationErrors: string[] = [];
  const isHydrationError = (message: string) =>
    /hydration|text content did not match|does not match server-rendered html/i.test(
      message,
    );

  page.on('console', (message) => {
    if (isHydrationError(message.text())) hydrationErrors.push(message.text());
  });
  page.on('pageerror', (error) => {
    if (isHydrationError(error.message)) hydrationErrors.push(error.message);
  });

  await page.goto('/portfolio-mau-hoan-chinh');
  await expect(page.locator('.theme-folio-flow')).toBeVisible();
  await page.waitForTimeout(500);

  expect(hydrationErrors).toEqual([]);
});

test('FolioFlow removes the Canva contact link and reveals a full-screen cobalt conclusion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/portfolio-mau-hoan-chinh');

  const contact = page.locator('#contact');
  await expect(contact).toBeVisible();
  await expect(page.getByRole('link', { name: /Canva Portfolio/i })).toHaveCount(0);

  const contactStyle = await contact.evaluate((element) => {
    const style = getComputedStyle(element);
    const layout = element.querySelector<HTMLElement>('.ff-contact-layout');
    const button = element.querySelector<HTMLElement>('.ff-contact-cta');
    const layoutRect = layout?.getBoundingClientRect();
    const buttonRect = button?.getBoundingClientRect();
    return {
      background: style.backgroundColor,
      position: style.position,
      minHeight: style.minHeight,
      buttonCentered: Boolean(
        layoutRect && buttonRect &&
        Math.abs(buttonRect.left + buttonRect.width / 2 - (layoutRect.left + layoutRect.width / 2)) < 2,
      ),
    };
  });
  expect(contactStyle.background).toBe('rgb(0, 66, 175)');
  expect(contactStyle.position).toBe('sticky');
  expect(contactStyle.minHeight.endsWith('px')).toBe(true);
  expect(Number.parseFloat(contactStyle.minHeight)).toBeGreaterThanOrEqual(900);
  expect(contactStyle.buttonCentered).toBe(true);
  await expect(page.locator('.ff-conclusion-heading h2')).toHaveText('Conclusion');
  await expect(page.locator('.ff-contact-reflection')).toHaveCount(3);
  await expect(page.locator('.ff-conclusion-panel h3')).toHaveText('Tổng hợp đường dẫn bài tập');
  await expect(page.locator('.ff-conclusion-link')).toHaveCount(6);

  await page.locator('#about').evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(page.getByTestId('ff-persistent-chrome')).toHaveCSS('color', 'rgb(0, 66, 175)');
  await expect(page.getByTestId('ff-persistent-chrome')).toHaveAttribute('data-ff-surface', 'cream');
  await expect(page.getByTestId('ff-bottom-ticker')).toHaveCSS('background-color', 'rgb(254, 241, 208)');

  await contact.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(page.getByTestId('ff-persistent-chrome')).toHaveCSS('color', 'rgb(254, 241, 208)');
  await expect(page.getByTestId('ff-persistent-chrome')).toHaveAttribute('data-ff-surface', 'cobalt');
  await expect(page.getByTestId('ff-bottom-ticker')).toHaveCSS('background-color', 'rgb(0, 66, 175)');
});

test('FolioFlow keeps media and detail actions in project spreads, not the archive', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/portfolio-mau-hoan-chinh');

  const archive = page.locator('#tun');
  await expect(archive.locator('[data-project-card]')).toHaveCount(6);
  await expect(archive.locator('[data-project-card] img')).toHaveCount(0);
  await expect(archive.getByText('MỞ CHI TIẾT')).toHaveCount(0);
  await expect(archive.locator('[data-project-card][role="button"]')).toHaveCount(0);
  await expect(page.locator('#project-01 .ff-project-media')).toBeVisible();
  await expect(page.locator('#project-01 .ff-project-open')).toBeVisible();
});

test('FolioFlow hides the generic public section navigation', async ({ page }) => {
  await page.goto('/portfolio-mau-hoan-chinh');
  await expect(page.locator('.theme-folio-flow')).toBeVisible();
  await expect(
    page.getByTestId('public-portfolio-section-navigation'),
  ).toBeHidden();
});

test('FolioFlow uses independent fixed-corner chrome with section links only in the drawer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('folio-flow');
  await page
    .getByRole('button', { name: 'Quay lại xem trước theo thiết bị' })
    .click();

  const preview = page.frameLocator('iframe').first();
  await expect(preview.locator('.theme-folio-flow')).toBeAttached();
  const header = preview.getByTestId('ff-persistent-chrome');
  const topRightControls = header.getByTestId('ff-top-right-controls');
  await expect(header.getByRole('navigation')).toHaveCount(0);
  await expect(topRightControls.locator(':scope > button')).toHaveCount(3);
  await expect(
    topRightControls.getByRole('button', { name: 'Tắt nhịp điệu' }),
  ).toBeVisible();
  await expect(topRightControls.getByRole('button', { name: 'Lời nhắn' })).toBeVisible();
  await expect(topRightControls.getByRole('button', { name: 'Mục lục' })).toBeVisible();
  await expect(
    preview.getByTestId('public-portfolio-section-navigation'),
  ).toBeHidden();
  await expect(header.getByTestId('ff-persistent-project-counter')).toHaveText(
    '01 / 06',
  );
  await expect(header.getByTestId('ff-bpm-bars').locator('.ff-beat')).toHaveCount(4);
  await expect(header.getByTestId('ff-bottom-ticker')).toBeVisible();
  await expect(header).toHaveAttribute('data-ff-motion-started', 'true');

  const chrome = await header.evaluate((element) => {
    const read = (selector: string) => {
      const target = element.querySelector(selector);
      if (!target) return null;
      const bounds = target.getBoundingClientRect();
      const style = getComputedStyle(target);
      return {
        position: style.position,
        pointerEvents: style.pointerEvents,
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
      };
    };
    const headerStyle = getComputedStyle(element);
    const ticker = element.querySelector('[data-testid="ff-bottom-ticker"]');
    return {
      background: headerStyle.backgroundColor,
      borderWidth: headerStyle.borderWidth,
      monogram: read('[data-testid="ff-monogram"]'),
      controls: read('[data-testid="ff-top-right-controls"]'),
      counter: read('[data-testid="ff-persistent-project-counter"]'),
      bpm: read('[data-testid="ff-bpm-bars"]'),
      ticker: read('[data-testid="ff-bottom-ticker"]'),
      pills: Array.from(
        element.querySelectorAll<HTMLElement>('[data-testid="ff-top-right-controls"] > button'),
      ).map((button) => {
        const style = getComputedStyle(button);
        return {
          height: style.height,
          borderWidth: style.borderWidth,
          borderStyle: style.borderStyle,
          borderRadius: style.borderTopLeftRadius,
          backgroundColor: style.backgroundColor,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          letterSpacing: style.letterSpacing,
          paddingLeft: style.paddingLeft,
        };
      }),
      tickerMotionState: ticker?.querySelector('[data-testid="ff-marquee-track"]')?.getAttribute('data-motion-state'),
      tickerLoopGroups: ticker?.querySelector('[data-testid="ff-marquee-track"]')?.getAttribute('data-loop-groups'),
    };
  });
  expect(chrome.background).toBe('rgba(0, 0, 0, 0)');
  expect(chrome.borderWidth).toBe('0px');
  expect(chrome.monogram?.position).toBe('fixed');
  expect(chrome.monogram?.pointerEvents).toBe('auto');
  await expect(header.getByTestId('ff-monogram')).toHaveText(/^[A-ZÀ-Ỹ]{2,3}$/i);
  expect(chrome.controls?.position).toBe('fixed');
  expect(chrome.controls?.pointerEvents).toBe('none');
  expect(chrome.controls?.width).toBe(392);
  expect(chrome.controls?.height).toBe(34);
  expect(await topRightControls.getByTestId('ff-rhythm-toggle').evaluate((button) => getComputedStyle(button).pointerEvents)).toBe('auto');
  expect(chrome.pills).toHaveLength(3);
  for (const pill of chrome.pills) {
    expect(pill.height).toBe('34px');
    expect(pill.borderWidth).toBe('1px');
    expect(pill.borderStyle).toBe('solid');
    expect(pill.borderRadius).toBe('9999px');
    expect(pill.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(Number.parseFloat(pill.fontSize)).toBeCloseTo(11.2, 1);
    expect(pill.fontWeight).toBe('600');
    expect(Number.parseFloat(pill.letterSpacing)).toBeCloseTo(2.016, 2);
    expect(Number.parseFloat(pill.paddingLeft)).toBeCloseTo(17.6, 1);
  }
  expect(chrome.counter?.position).toBe('fixed');
  expect(chrome.bpm?.position).toBe('fixed');
  expect(chrome.ticker?.position).toBe('fixed');
  expect(chrome.tickerMotionState).toBe('running');
  expect(chrome.tickerLoopGroups).toBe('3');
  const tickerTextCenterOffset = await header
    .getByTestId('ff-bottom-ticker')
    .evaluate((ticker) => {
      const tickerBounds = ticker.getBoundingClientRect();
      const text = ticker.querySelector('.ff-ticker-content > span');
      if (!text) return Number.POSITIVE_INFINITY;
      const textBounds = text.getBoundingClientRect();
      return Math.abs(
        textBounds.top +
          textBounds.height / 2 -
          (tickerBounds.top + tickerBounds.height / 2),
      );
    });
  expect(tickerTextCenterOffset).toBeLessThan(1);
  const tickerTrack = header.getByTestId('ff-marquee-track');
  await expect(tickerTrack.locator('.ff-ticker-content')).toHaveCount(3);
  const tickerStartX = await tickerTrack.evaluate(
    (track) => track.getBoundingClientRect().x,
  );
  await page.waitForTimeout(300);
  const tickerEndX = await tickerTrack.evaluate(
    (track) => track.getBoundingClientRect().x,
  );
  expect(Math.abs(tickerEndX - tickerStartX)).toBeGreaterThan(1);
  expect(await tickerTrack.evaluate((track) => {
    const group = track.querySelector<HTMLElement>('.ff-ticker-content');
    const bounds = group?.getBoundingClientRect();
    return {
      trackWidth: track.getBoundingClientRect().width,
      trackScrollWidth: track.scrollWidth,
      groupWidth: bounds?.width ?? 0,
      groupLeft: bounds?.left ?? 999,
      animation: group ? getComputedStyle(group).animationName : 'none',
    };
  })).toMatchObject({
    groupWidth: expect.any(Number),
    groupLeft: expect.any(Number),
    animation: 'none',
  });
  await expect(header.getByTestId('ff-custom-scrollbar')).toHaveAttribute('data-ff-surface', 'cobalt');
  await expect(header.getByTestId('ff-custom-scrollbar-thumb')).toBeVisible();
  await expect(header.getByRole('progressbar')).toHaveCount(0);

  await topRightControls.getByRole('button', { name: 'Mục lục' }).click();
  const drawer = header.getByRole('dialog', { name: 'Mục lục Portfolio' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('link', { name: /Mở đầu/i })).toBeVisible();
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
  await expect(root.getByTestId('ff-persistent-project-counter')).toBeVisible();

  const longRole = hero.getByText(
    'Nhà thiết kế trải nghiệm người dùng và chiến lược gia sản phẩm số',
  );
  await expect(longRole).toBeVisible();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [layout, heroBounds, roleBounds, heroGeometry] = await Promise.all([
      root.evaluate((element) => {
      const header = element.querySelector('header');
      const brand = header?.querySelector('[data-testid="ff-monogram"]');
      const controls = header?.querySelector('[data-testid="ff-top-right-controls"]');
      const rhythm = header?.querySelector('[data-testid="ff-rhythm-toggle"]');
      const menu = header?.querySelector(
        '[data-testid="ff-toc-toggle"]',
      );
      if (!brand || !controls || !rhythm || !menu) return null;
      const right = (target: Element) => target.getBoundingClientRect().right;
      const left = (target: Element) => target.getBoundingClientRect().left;
      const controlsBounds = controls.getBoundingClientRect();
      return {
        brandWidth: brand.getBoundingClientRect().width,
        brandInsideViewport:
          brand.getBoundingClientRect().left >= 0 &&
          right(brand) <= window.innerWidth,
        controlsInsideViewport:
          controlsBounds.left >= 0 && controlsBounds.right <= window.innerWidth,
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
    expect(layout!.brandWidth, `brand visibility at ${width}px`).toBeGreaterThanOrEqual(20);
    expect(layout!.brandInsideViewport, `brand at ${width}px`).toBe(true);
    expect(layout!.controlsInsideViewport, `controls at ${width}px`).toBe(true);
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
    name: 'Mục lục',
  });
  const menuBounds = await menuButton.boundingBox();
  expect(menuBounds?.height).toBe(34);
  await page.getByRole('button', { name: 'Mục lục' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Mục lục Portfolio' }),
  ).toBeVisible();
  await menuButton.click();

  const projectTitle = await root.locator('#project-01 h2').innerText();
  const projectDetailButton = root.locator('#project-01 .ff-project-open');
  await expect(projectDetailButton).toBeVisible();
  await projectDetailButton.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: projectTitle })).toBeVisible();
});

test('FolioFlow supports click-to-edit and keeps drawer navigation aligned in Studio', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('folio-flow');

  const root = page
    .getByTestId('studio-editable-canvas')
    .locator('.theme-folio-flow')
    .first();
  const heading = root.locator('#hero .ff-hero-title');
  const originalHeading = await heading.textContent();
  await expect(heading).toHaveAttribute('contenteditable', 'true');
  await heading.fill('Hồ sơ học tập và sáng tạo');
  await heading.press('Tab');
  await expect(heading).toHaveText('Hồ sơ học tập và sáng tạo');
  await page.getByRole('button', { name: 'Hoàn tác (Undo)' }).click();
  await expect(heading).toHaveText(originalHeading ?? '');

  const header = root.locator('header[data-testid="ff-persistent-chrome"]');
  await header.getByRole('button', { name: 'Mục lục' }).click();
  const drawer = header.getByRole('dialog', { name: 'Mục lục Portfolio' });
  await drawer.locator('a[href="#contact"]').click();
  await expect(drawer).toBeHidden();

  await expect
    .poll(() => root.locator('#contact').evaluate((element) => {
      const container = element.closest('main.overflow-y-auto');
      if (!container) return Number.POSITIVE_INFINITY;
      return element.getBoundingClientRect().top - container.getBoundingClientRect().top;
    }))
    .toBeLessThan(160);
  await expect(root.locator('#contact')).toHaveCSS('background-color', 'rgb(0, 66, 175)');
});

test('Folio Flow fullscreen project detail uses a balanced editorial split', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/portfolio-mau-hoan-chinh');

  const projectDetailButton = page.locator('#project-01 .ff-project-open');
  await expect(projectDetailButton).toBeVisible();
  await projectDetailButton.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole('button', { name: 'Mở rộng toàn màn hình' })
    .click();

  const split = await dialog.evaluate((element) => {
    const content = element.querySelector<HTMLElement>('[data-detail-layout]');
    const visual = content?.firstElementChild as HTMLElement | null;
    const summary = content?.lastElementChild as HTMLElement | null;
    if (!visual || !summary) return null;

    const visualBounds = visual.getBoundingClientRect();
    const summaryBounds = summary.getBoundingClientRect();
    return {
      visualWidth: visualBounds.width,
      summaryWidth: summaryBounds.width,
      visualHeight: visualBounds.height,
      dialogWidth: element.getBoundingClientRect().width,
    };
  });

  expect(split).not.toBeNull();
  expect(split!.dialogWidth).toBe(1440);
  expect(split!.visualWidth).toBeLessThan(split!.summaryWidth * 0.82);
  expect(split!.visualWidth).toBeGreaterThan(split!.dialogWidth * 0.32);
});

test('Folio Flow keeps its reference-scale editorial composition with the sample portfolio', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('folio-flow');

  const root = page
    .getByTestId('studio-editable-canvas')
    .locator('.theme-folio-flow')
    .first();
  await expect(root).toBeVisible();
  await expect(root.getByRole('heading', { name: 'Digital Portfolio' })).toBeVisible();
  await expect(root).toContainText('01. Thao tác cơ bản với tệp tin và thư mục');
  await expect(root).toContainText('06. Sử dụng AI có trách nhiệm trong học tập & nghiên cứu');
  await expect(root).toContainText('nguyenvana@example.com');

  const desktopSignature = await root.evaluate((element) => {
    const hero = element.querySelector<HTMLElement>('#hero');
    const about = element.querySelector<HTMLElement>('#about');
    const heading = hero?.querySelector('h1');
    const firstProject = element.querySelector<HTMLElement>('[data-project-card]');
    if (!hero || !about || !heading || !firstProject) return null;

    return {
      heroHeight: hero.getBoundingClientRect().height,
      headingFontSize: Number.parseFloat(getComputedStyle(heading).fontSize),
      headingFits: heading.scrollWidth <= hero.clientWidth,
      headingFontFamily: getComputedStyle(heading).fontFamily,
      cobalt: getComputedStyle(element).backgroundColor,
      cream: getComputedStyle(about).backgroundColor,
      projectHeight: firstProject.offsetHeight,
      projectRadius: Number.parseFloat(getComputedStyle(firstProject).borderTopLeftRadius),
    };
  });

  expect(desktopSignature).not.toBeNull();
  expect(desktopSignature!.heroHeight).toBeGreaterThanOrEqual(1000);
  expect(desktopSignature!.headingFontSize).toBeGreaterThanOrEqual(80);
  expect(desktopSignature!.headingFits).toBe(true);
  expect(desktopSignature!.headingFontFamily).toContain('Cormorant Garamond');
  expect(desktopSignature!.cobalt).toBe('rgb(0, 66, 175)');
  expect(desktopSignature!.cream).toBe('rgb(254, 241, 208)');
  expect(desktopSignature!.projectHeight).toBeGreaterThanOrEqual(300);
  expect(desktopSignature!.projectRadius).toBeGreaterThanOrEqual(24);

  const archive = root.locator('#tun');
  await expect(archive).toHaveAttribute('data-mode', 'scroll');
  await expect(archive.locator('[data-project-card]')).toHaveCount(6);
  for (let projectIndex = 1; projectIndex <= 6; projectIndex += 1) {
    await expect(root.locator(`#project-${String(projectIndex).padStart(2, '0')}`)).toBeAttached();
  }
  await expect(root.locator('#contact .ff-contact-cta')).toBeVisible();
  await expect(root.locator('#contact footer')).toContainText('nguyenvana@example.com');

  const stageGeometry = await archive.evaluate((element) => {
    const sticky = element.querySelector<HTMLElement>('.ff-tun-sticky');
    const firstCard = element.querySelector<HTMLElement>('[data-project-card]');
    if (!sticky || !firstCard) return null;
    return {
      trackHeight: element.getBoundingClientRect().height,
      stickyPosition: getComputedStyle(sticky).position,
      stickyHeight: sticky.getBoundingClientRect().height,
      cardWidth: firstCard.offsetWidth,
      cardHeight: firstCard.offsetHeight,
    };
  });
  expect(stageGeometry).not.toBeNull();
  expect(stageGeometry!.trackHeight).toBeGreaterThanOrEqual(7200);
  expect(stageGeometry!.stickyPosition).toBe('sticky');
  expect(stageGeometry!.stickyHeight).toBe(900);
  expect(stageGeometry!.cardWidth).toBeCloseTo(704, 0);
  expect(stageGeometry!.cardHeight).toBeCloseTo(350, 0);

  const trackTop = await archive.evaluate((element) => {
    const scrollContainer = element.closest('main.overflow-y-auto');
    if (!scrollContainer) return 0;
    return (
      element.getBoundingClientRect().top -
      scrollContainer.getBoundingClientRect().top +
      scrollContainer.scrollTop
    );
  });
  const trackHeight = stageGeometry!.trackHeight;
  const scrollContainer = page.locator('main.overflow-y-auto');
  await scrollContainer.evaluate(
    (element, { top, height, progress }) =>
      element.scrollTo({
        top: top + (height - element.clientHeight) * progress,
      }),
    { top: trackTop, height: trackHeight, progress: 0.4 },
  );
  await expect(archive).toHaveAttribute('data-active-project', '03');
  await expect(root.getByTestId('ff-persistent-project-counter')).toHaveText(
    '03 / 06',
  );

  await scrollContainer.evaluate(
    (element, { top, height, progress }) =>
      element.scrollTo({
        top: top + (height - element.clientHeight) * progress,
      }),
    { top: trackTop, height: trackHeight, progress: 0.98 },
  );
  await expect(archive.locator('.ff-tun-process')).toHaveAttribute(
    'data-process-step',
    'Scale',
  );
  await expect(root.getByTestId('ff-persistent-project-counter')).toHaveText(
    '06 / 06',
  );
  const processPalette = await archive.locator('.ff-tun-sticky').evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, color: style.color };
  });
  expect(processPalette).toEqual({
    background: 'rgb(254, 241, 208)',
    color: 'rgb(0, 66, 175)',
  });
  await page
    .getByRole('button', { name: 'Tắt nhịp điệu' })
    .click();
  await expect(archive).toHaveAttribute('data-mode', 'static');
});

test('FolioFlow scroll stage falls back to a compact non-sticky mobile layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('folio-flow');

  const root = page
    .getByTestId('studio-editable-canvas')
    .locator('.theme-folio-flow')
    .first();
  const archive = root.locator('#tun');

  await expect(root.locator('#project-01')).toBeAttached();
  await expect(archive).toHaveAttribute('data-mode', 'static');
  await expect(archive.locator('[data-project-card]')).toHaveCount(6);
  const dimensions = await root.evaluate((element) => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
    trackHeight: element.querySelector('#tun')?.getBoundingClientRect().height ?? 0,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
  expect(dimensions.trackHeight).toBeLessThan(6000);
});

test('FolioFlow public preview keeps the archive stage pinned while scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/studio?new=1');
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('folio-flow');
  await page
    .getByRole('button', { name: 'Quay lại xem trước theo thiết bị' })
    .click();

  const preview = page.frameLocator('iframe').first();
  const template = preview.locator('.theme-folio-flow');
  await expect(template).toBeAttached();

  const archive = preview.locator('#tun');
  const trackTop = await archive.evaluate(
    (element) => element.getBoundingClientRect().top + window.scrollY,
  );
  await archive.evaluate((element, top) => {
    window.scrollTo(0, top + 400);
  }, trackTop);

  await expect
    .poll(() =>
      preview
        .locator('.ff-tun-sticky')
        .evaluate((element) => Math.round(element.getBoundingClientRect().top)),
    )
    .toBe(0);

  const firstProject = preview.locator('#project-01');
  const projectTop = await firstProject.evaluate(
    (element) => element.getBoundingClientRect().top + window.scrollY,
  );
  await firstProject.evaluate((element, top) => window.scrollTo(0, top), projectTop);
  const projectMedia = await firstProject.locator('.ff-project-media').evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height };
  });
  expect(projectMedia.width).toBeCloseTo(660, 0);
  expect(projectMedia.height).toBeCloseTo(495, 0);

  await page.getByRole('button', { name: 'Xem kích thước Mobile' }).click();
  const mobilePreview = page.frameLocator('iframe').first();
  const mobileTemplate = mobilePreview.locator('.theme-folio-flow');
  await expect(mobileTemplate).toBeAttached();
  await expect(mobilePreview.locator('#tun')).toHaveAttribute('data-mode', 'static');
  const mobileDimensions = await mobileTemplate.evaluate((element) => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
  }));
  expect(mobileDimensions).toEqual({
    width: 390,
    scrollWidth: 390,
    viewportWidth: 390,
    viewportHeight: 844,
  });
});
