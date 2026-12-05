import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { expect, test } from '@playwright/test';
import { PortfolioDocumentSchema } from '@/schema/portfolio.schema';

const dedicatedTemplates = [
  'folio-flow',
  'studio-atelier',
  'contour-telemetry',
  'cyber-lanyard',
  'kinetic-gallery',
];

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

test('Studio switches between every upgraded portfolio template', async ({
  page,
}) => {
  await page.goto('/studio?new=1');

  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#hero').first()).toBeVisible();
  for (const templateId of templates) {
    await selector.selectOption(templateId);
    await expect(preview.locator(`.theme-${templateId}`).first()).toBeVisible();
  }

  await page.getByRole('button', { name: 'Xem kích thước Mobile' }).click();
  for (const templateId of templates) {
    await selector.selectOption(templateId);
    await expect(preview.locator(`.theme-${templateId}`).first()).toBeVisible();
    const widths = await preview.locator('html').evaluate((element) => ({
      client: element.clientWidth,
      scroll: element.scrollWidth,
    }));
    expect(widths.scroll, `${templateId} should fit the mobile preview`).toBeLessThanOrEqual(
      widths.client,
    );
  }
});

test('reduced motion leaves all template content visible and stops motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/studio?new=1');

  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#hero').first()).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();
  const canvas = page.getByTestId('studio-editable-canvas');

  for (const templateId of templates) {
    await selector.selectOption(templateId);
    const root = canvas.locator(`.theme-${templateId}`).first();
    await expect(root).toBeVisible({ timeout: 15000 });

    const motionState = await root.evaluate((element) => {
      const motionProbe = document.createElement('div');
      motionProbe.className = 'animate-float';
      motionProbe.style.position = 'fixed';
      element.append(motionProbe);
      const { animationName, transitionDuration } =
        getComputedStyle(motionProbe);
      motionProbe.remove();

      const revealTargets = Array.from(
        element.querySelectorAll(
          '.reveal-on-scroll, .reveal-zoom, .reveal-slide-left, .reveal-slide-right',
        ),
      );
      const animatedElements = Array.from(
        element.querySelectorAll(
          '.animate-fade-in-up, .animate-fade-in, .animate-float, .animate-glow, .sparkle-particles, .ff-spin, .ff-marquee, .sa-twinkle, .ct-pulse-dot, .cl-cursor, .cl-pulse-dot',
        ),
      );
      const parallaxLayers = Array.from(
        element.querySelectorAll('.portfolio-parallax-layer'),
      );
      const heroHeading = element.querySelector(
        '[data-section-type="hero"] h1, #hero h1',
      );

      return {
        probe: { animationName, transitionDuration },
        heroHeadingOpacity: heroHeading
          ? getComputedStyle(heroHeading).opacity
          : null,
        revealTargets: revealTargets.map(
          (target) => getComputedStyle(target).opacity,
        ),
        activeAnimations: animatedElements.filter(
          (target) => getComputedStyle(target).animationName !== 'none',
        ).length,
        parallaxTransforms: parallaxLayers.map(
          (layer) => getComputedStyle(layer).transform,
        ),
      };
    });

    expect(motionState.probe).toEqual({
      animationName: 'none',
      transitionDuration: '0s',
    });
    expect(motionState.heroHeadingOpacity).toBe('1');
    if (motionState.revealTargets.length > 0) {
      expect(
        motionState.revealTargets.every((opacity) => opacity === '1'),
        `${templateId} reveal content should be visible before scrolling`,
      ).toBe(true);
    }
    expect(
      motionState.activeAnimations,
      `${templateId} should not run decorative animations`,
    ).toBe(0);
    expect(
      motionState.parallaxTransforms.every((transform) => transform === 'none'),
      `${templateId} should not transform parallax layers`,
    ).toBe(true);
  }
});

test('parallax stops and resumes when reduced motion changes while mounted', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/studio?new=1');

  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#hero').first()).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Xem toàn cảnh Portfolio' }).click();

  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  const canvas = page.getByTestId('studio-editable-canvas');
  await selector.selectOption('assignment-dossier');
  const root = canvas.locator('.theme-assignment-dossier').first();
  await expect(root).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Hiệu ứng' }).click();

  const parallaxToggle = page.getByRole('checkbox', {
    name: /Thị sai chiều sâu \(Parallax\)/,
  });
  await parallaxToggle.check();
  await expect(root).toHaveAttribute('data-effect-parallax', 'enabled');

  const scrollPortfolio = async (scrollTop: number) => {
    await page.evaluate((top) => {
      const root = document.querySelector<HTMLElement>(
        '[data-testid="studio-editable-canvas"] .theme-assignment-dossier',
      );
      const main = root?.closest('main');
      if (main && main.scrollHeight > main.clientHeight) {
        main.scrollTop = top;
      } else {
        window.scrollTo(0, top);
      }
    }, scrollTop);
  };
  const readOffset = () =>
    root.evaluate((element) =>
      element.style.getPropertyValue('--portfolio-parallax-offset'),
    );

  await scrollPortfolio(300);
  await expect.poll(readOffset).not.toBe('0px');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      ),
    )
    .toBe(true);
  await expect.poll(readOffset).toBe('');
  await scrollPortfolio(400);
  await expect.poll(readOffset).toBe('');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      ),
    )
    .toBe(false);
  await expect.poll(readOffset).not.toBe('');
  const resumedOffset = await readOffset();
  await scrollPortfolio(500);
  await expect.poll(readOffset).not.toBe(resumedOffset);
});

test('all upgraded templates fit phone, tablet, and desktop previews', async ({
  page,
}) => {
  const viewports = [
    { width: 375, height: 812, mode: 'mobile' as const },
    { width: 768, height: 1024, mode: 'tablet' as const },
    { width: 1024, height: 768, mode: 'desktop' as const },
    { width: 1440, height: 900, mode: 'desktop' as const },
  ];

  await page.goto('/studio?new=1');
  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  const preview = page.frameLocator('iframe');

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page
      .getByRole('button', {
        name: `Xem kích thước ${viewport.mode === 'mobile' ? 'Mobile' : viewport.mode === 'tablet' ? 'Tablet' : 'Desktop'}`,
      })
      .click();

    await page
      .getByTestId('studio-preview-frame')
      .evaluate((container, viewportSize) => {
        const iframe = container.querySelector('iframe');
        container.style.width = `${viewportSize.width}px`;
        container.style.height = `${viewportSize.height}px`;
        if (iframe) {
          iframe.style.width = `${viewportSize.width}px`;
          iframe.style.height = `${viewportSize.height}px`;
          iframe.style.transform = 'none';
        }
      }, viewport);

    await expect
      .poll(
        () =>
          preview.locator('html').evaluate((element) => element.clientWidth),
        { message: `preview should render at ${viewport.width}px inner CSS width` },
      )
      .toBe(viewport.width);

    for (const templateId of templates) {
      await selector.selectOption(templateId);
      await expect(preview.locator(`.theme-${templateId}`).first()).toBeVisible();
      await expect(preview.locator('html').first()).toBeVisible();
      await expect(preview.locator('#hero').first()).toBeVisible();

      const widths = await preview.locator('html').evaluate((element) => ({
        client: element.clientWidth,
        scroll: element.scrollWidth,
      }));
      expect(
        widths.scroll,
        `${templateId} should fit the ${viewport.width}px preview`,
      ).toBeLessThanOrEqual(widths.client);
    }
  }
});

test('dedicated templates work with touch viewports and keep their controls operable', async ({
  page,
}) => {
  await page.goto('/studio?new=1');
  const selector = page.getByRole('combobox', { name: 'Ch\u1ecdn b\u1ed9 Template' });
  const preview = page.frameLocator('iframe');

  for (const width of [375, 768, 1024, 1440]) {
    const height = width === 375 ? 812 : width === 768 ? 1024 : width === 1024 ? 900 : 1000;
    await page.setViewportSize({ width, height });
    await page.getByTestId('studio-preview-frame').evaluate((container, size) => {
      const iframe = container.querySelector('iframe');
      container.style.width = `${size}px`;
      if (iframe) {
        iframe.style.width = `${size}px`;
        iframe.style.transform = 'none';
      }
    }, width);
    await expect
      .poll(() => preview.locator('html').evaluate((element) => element.clientWidth))
      .toBe(width);

    for (const templateId of dedicatedTemplates) {
      await selector.selectOption(templateId);
      const root = preview.locator(`.theme-${templateId}`).first();
      await expect(root).toBeVisible();

      const layout = await root.evaluate((element) => ({
        clientWidth: element.ownerDocument.documentElement.clientWidth,
        scrollWidth: element.ownerDocument.documentElement.scrollWidth,
      }));
      expect(layout.scrollWidth, `${templateId} should not overflow at ${width}px`).toBeLessThanOrEqual(layout.clientWidth);
      await preview.locator('html').evaluate(() => window.scrollTo(0, 0));

      if (width === 375 || width === 1440) {
        const clippedContent = await root.evaluate((element) => {
          const viewportWidth = element.ownerDocument.documentElement.clientWidth;
          const headings = Array.from(element.querySelectorAll('h1, h2, h3, h4'))
            .filter((heading) => {
              const rect = heading.getBoundingClientRect();
              const style = getComputedStyle(heading);
              return rect.width > 0 && style.display !== 'none' && style.visibility !== 'hidden' && (
                rect.left < -1 || rect.right > viewportWidth + 1
              );
            })
            .map((heading) => heading.textContent?.trim() ?? 'unnamed heading');
          const media = Array.from(element.querySelectorAll('img, video'))
            .filter((item) => {
              const rect = item.getBoundingClientRect();
              const style = getComputedStyle(item);
              return rect.width > 0 && style.display !== 'none' && style.visibility !== 'hidden' &&
                (rect.left < -1 || rect.right > viewportWidth + 1);
            })
            .map((item) => item.getAttribute('alt') || item.tagName.toLowerCase());
          return { headings, media };
        });
        expect(clippedContent.headings, `${templateId} headings should fit at ${width}px`).toEqual([]);
        expect(clippedContent.media, `${templateId} media should fit at ${width}px`).toEqual([]);
      }

      const navigationCollisions = await root.locator('header nav:visible').evaluateAll((navs) =>
        navs.flatMap((nav) => {
          const navRect = nav.getBoundingClientRect();
          return Array.from(nav.parentElement?.children ?? [])
            .filter((sibling) => sibling !== nav && getComputedStyle(sibling).display !== 'none')
            .filter((sibling) => {
              const rect = sibling.getBoundingClientRect();
              return rect.width > 0 && rect.left < navRect.right - 1 && rect.right > navRect.left + 1;
            })
            .map((sibling) => `${nav.getAttribute('aria-label')} overlaps ${sibling.tagName}.${(sibling as HTMLElement).className}`);
        }),
      );
      expect(navigationCollisions, `${templateId} navigation should not overlap header controls at ${width}px`).toEqual([]);

      const clippedNavigationLinks = await root.locator('header nav:visible').evaluateAll((navs) =>
        navs.flatMap((nav) => {
          const navRect = nav.getBoundingClientRect();
          return Array.from(nav.querySelectorAll('a[href^="#"]'))
            .filter((link) => {
              const rect = link.getBoundingClientRect();
              return rect.width > 0 && (rect.left < navRect.left - 1 || rect.right > navRect.right + 1);
            })
            .map((link) => link.textContent?.trim() ?? 'unnamed navigation link');
        }),
      );
      expect(clippedNavigationLinks, `${templateId} navigation links should fit or use its touch menu at ${width}px`).toEqual([]);

      const projects = root.locator('#projects, [data-section-type="projects"]').first();
      const visibleNavLinks = root.locator('nav a[href^="#"]:visible');
      const navigateToProjects = async (link: ReturnType<typeof root.locator>) => {
        await expect(link, `${templateId} should expose keyboard navigation to projects at ${width}px`).toBeVisible();
        await link.focus();
        await expect(link).toBeFocused();
        await link.press('Enter');
        await expect.poll(() =>
          projects.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return rect.top < window.innerHeight && rect.bottom > 0;
          }),
        ).toBe(true);
      };

      if (await visibleNavLinks.count() === 0) {
        const menuToggle = root.locator('button[aria-expanded]:visible').first();
        await expect(menuToggle, `${templateId} should expose a touch navigation control at ${width}px`).toBeVisible();
        await menuToggle.focus();
        await menuToggle.press('Enter');
        await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
        const menuProjectsLink = root.locator('header a[href="#projects"]:visible').last();
        await expect(menuProjectsLink, `${templateId} should reveal a projects link in its touch menu at ${width}px`).toBeVisible();
        await navigateToProjects(menuProjectsLink);
        await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
      } else {
        await navigateToProjects(root.locator('nav a[href="#projects"]:visible').first());
      }

      const projectCard = projects.locator('[data-project-card="true"]').first();
      await expect(projectCard, `${templateId} should expose a project card`).toBeVisible();
      const projectControl = (await projectCard.getAttribute('tabindex')) === '0'
        ? projectCard
        : projectCard.locator('button').first();
      const projectTitle = (await projectCard.locator('h3').first().textContent())?.trim() ?? '';
      await expect(projectControl, `${templateId} should expose a keyboard-operable project control`).toBeVisible();
      await projectControl.focus();
      await expect(projectControl).toBeFocused();
      await projectControl.press('Enter');
      const projectDialog = preview.getByRole('dialog', { name: projectTitle });
      await expect(projectDialog, `${templateId} should open its project details with Enter`).toBeVisible();
    }
  }
});

test('Contour Telemetry shows its aura by default and respects reduced motion', async ({
  page,
}) => {
  await page.goto('/studio?new=1');
  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#hero').first()).toBeVisible();
  await page
    .getByRole('combobox', { name: 'Chọn bộ Template' })
    .selectOption('contour-telemetry');

  await expect(preview.locator('.theme-contour-telemetry').first()).toBeVisible();
  const aura = preview.getByTestId('contour-hero-aura');
  const orbit = preview.getByTestId('contour-hero-orbit');
  const hideAura = preview.getByRole('button', { name: 'HIDE AURA' });
  await expect(hideAura).toHaveAttribute('aria-pressed', 'true');
  await expect(aura).toHaveClass(/opacity-100/);
  await expect(aura).toHaveCSS('animation-name', 'ctAuraBreathe');
  await expect(orbit).toBeVisible();
  await expect(orbit).toHaveCSS('animation-name', 'ctAuraOrbit');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(aura).toHaveCSS('animation-name', 'none');
  await expect(orbit).toHaveCSS('animation-name', 'none');

  await hideAura.click();
  await expect(
    preview.getByRole('button', { name: 'SHOW AURA' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(aura).toHaveClass(/opacity-0/);
});

test('academic templates apply their own visual treatment', async ({ page }) => {
  await page.goto('/studio?new=1');
  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#hero').first()).toBeVisible();

  await selector.selectOption('assignment-dossier');
  const dossier = preview.locator('.theme-assignment-dossier').first();
  await expect(dossier).toBeVisible();
  await expect(dossier).toHaveCSS('background-size', '36px 36px, 36px 36px');

  await selector.selectOption('study-scrapbook');
  const scrapbook = preview.locator('.theme-study-scrapbook').first();
  await expect(scrapbook).toBeVisible();
  expect(
    await scrapbook.evaluate((element) => getComputedStyle(element).backgroundSize),
  ).toBe('22px 22px');
  await expect(
    preview.locator('.theme-study-scrapbook [data-section-type="hero"] img').first(),
  ).toHaveCSS('border-top-width', '8px');

  await selector.selectOption('swiss-casestudy');
  const swissHeading = preview.locator('.theme-swiss-casestudy [data-section-type="hero"] h1').first();
  await expect(swissHeading).toHaveCSS('text-transform', 'uppercase');

  await selector.selectOption('academic-bento');
  const bento = preview.locator('.theme-academic-bento').first();
  await expect(bento).toBeVisible();
  await expect(
    preview.locator('.theme-academic-bento [data-section-type="hero"] .surface-block').first(),
  ).toHaveCSS('border-radius', '24px');

  await selector.selectOption('editorial-magazine');
  const magazineHeading = preview.locator('.theme-editorial-magazine [data-section-type="hero"] h1').first();
  expect(
    parseFloat(await magazineHeading.evaluate((element) => getComputedStyle(element).fontSize)),
  ).toBeGreaterThan(48);

  await selector.selectOption('academic-print-cv');
  const printHeading = preview.locator('.theme-academic-print-cv [data-section-type="hero"] h1').first();
  await expect(printHeading).toHaveCSS('text-transform', 'uppercase');
  await page.emulateMedia({ media: 'print' });
  await expect(preview.locator('.theme-academic-print-cv').first()).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );
  await page.emulateMedia({ media: 'screen' });
});

test('academic templates keep hero content readable without layout collisions', async ({
  page,
}) => {
  const academicTemplates = [
    'assignment-dossier',
    'study-scrapbook',
    'swiss-casestudy',
    'academic-bento',
    'editorial-magazine',
    'academic-print-cv',
  ];
  const longVietnameseName =
    'Nguyễn Thị Minh Châu — Nhà nghiên cứu giáo dục số và thiết kế trải nghiệm học tập';
  const longVietnameseBio =
    'Tôi nghiên cứu cách công nghệ hỗ trợ việc học có ý nghĩa, thiết kế trải nghiệm dễ tiếp cận và chuyển hóa dữ liệu thành những phương pháp giảng dạy thực tế, tôn trọng sự khác biệt của mỗi người học.';

  await page.goto('/studio?new=1');
  const selector = page.getByRole('combobox', { name: 'Chọn bộ Template' });
  await page
    .getByRole('button', { name: 'Xem toàn cảnh Portfolio' })
    .click();
  const editableCanvas = page.getByTestId('studio-editable-canvas');
  await expect(editableCanvas).toBeVisible();
  for (const templateId of academicTemplates) {
    await selector.selectOption(templateId);
    await expect(
      editableCanvas.locator(`.theme-${templateId}`).first(),
    ).toBeVisible();

    const hero = editableCanvas.locator(
      `.theme-${templateId} [data-section-type="hero"]`,
    );
    const heading = hero.locator('h1').first();
    const editableName = hero
      .locator('h1[contenteditable="true"], h1 [contenteditable="true"]')
      .first();
    await expect(editableName).toBeVisible();
    await editableName.fill(longVietnameseName);
    await editableName.press('Tab');
    await expect(heading).toContainText(longVietnameseName);
    const biography = hero.getByRole('textbox', {
      name:
        templateId === 'academic-print-cv'
          ? 'Giới thiệu nghiên cứu sinh'
          : 'Mô tả bản thân',
    });
    await biography.fill(longVietnameseBio);
    await biography.press('Tab');
    await expect(hero).toContainText(longVietnameseBio);

    const aboutLink = editableCanvas.locator('a[href="#about"]').first();
    await aboutLink.focus();
    await aboutLink.press('Enter');
    await expect(
      editableCanvas.locator(
        `.theme-${templateId} [data-section-type="about"].ring-2`,
      ),
    ).toBeVisible();
    await expect(
      editableCanvas.locator(
        `.theme-${templateId} [data-section-type="about"] [contenteditable="true"]`,
      ).first(),
    ).toBeVisible();
  }
  await page.getByRole('button', { name: 'Theo thiết bị' }).click();

  const preview = page.frameLocator('iframe');
  await expect(preview.locator('#hero').first()).toBeVisible();

  for (const width of [375, 1440]) {
    const height = width === 375 ? 812 : 900;
    await page.setViewportSize({ width, height });
    await page
      .getByRole('button', { name: width === 375 ? /Mobile/ : /Desktop/ })
      .click();
    await page.getByTestId('studio-preview-frame').evaluate(
      (container, viewportSize) => {
        const iframe = container.querySelector('iframe');
        container.style.width = `${viewportSize.width}px`;
        container.style.height = `${viewportSize.height}px`;
        if (iframe) {
          iframe.style.width = `${viewportSize.width}px`;
          iframe.style.height = `${viewportSize.height}px`;
          iframe.style.transform = 'none';
        }
      },
      { width, height },
    );
    await expect
      .poll(() =>
        preview.locator('html').evaluate((element) => element.clientWidth),
      )
      .toBe(width);

    for (const templateId of academicTemplates) {
      await selector.selectOption(templateId);
      await expect(preview.locator(`.theme-${templateId}`).first()).toBeVisible();
      await preview.locator('html').evaluate((element) => {
        element.scrollTop = 0;
      });

      const hero = preview.locator(
        `.theme-${templateId} [data-section-type="hero"]`,
      );
      const heading = hero.locator('h1').first();
      await expect(heading).toContainText(longVietnameseName);
      await expect(heading).toBeVisible();
      const headingBounds = await heading.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return {
          top: rect.top,
          bottom: rect.bottom,
          viewportHeight: element.ownerDocument.documentElement.clientHeight,
        };
      });
      expect(
        headingBounds.top,
        `${templateId} heading should enter the ${width}px first screen`,
      ).toBeLessThan(headingBounds.viewportHeight);
      expect(
        headingBounds.bottom,
        `${templateId} heading should intersect the ${width}px first screen`,
      ).toBeGreaterThan(0);
      if (templateId === 'swiss-casestudy') {
        expect(await heading.evaluate((element) => getComputedStyle(element).textAlign)).not.toBe(
          'center',
        );
      }

      const headingLayout = await heading.evaluate((element) => ({
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }));
      expect(
        headingLayout.scrollWidth,
        `${templateId} heading should not clip at ${width}px`,
      ).toBeLessThanOrEqual(headingLayout.clientWidth);
      if (templateId === 'academic-print-cv' && width === 1440) {
        const headerBadgeOverlap = await hero.evaluate((section) => {
          const headerBadge = section.querySelector(
            '[data-academic-monograph-header] span.rounded',
          );
          const portfolioBadge = section.querySelector(
            '#hero > .pointer-events-none > div',
          );
          if (!headerBadge || !portfolioBadge) return false;
          const headerBounds = headerBadge.getBoundingClientRect();
          const portfolioBounds = portfolioBadge.getBoundingClientRect();
          return (
            headerBounds.left < portfolioBounds.right &&
            headerBounds.right > portfolioBounds.left &&
            headerBounds.top < portfolioBounds.bottom &&
            headerBounds.bottom > portfolioBounds.top
          );
        });
        expect(headerBadgeOverlap, 'print CV header labels should not overlap').toBe(
          false,
        );
      }

      const avatar = hero.locator('img').first();
      await expect(avatar).toBeVisible();
      await expect
        .poll(() =>
          avatar.evaluate((image) =>
            image instanceof HTMLImageElement ? image.naturalWidth : 0,
          ),
        )
        .toBeGreaterThan(0);
      const avatarBounds = await avatar.evaluate((image) => {
        const rect = image.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          viewportWidth: image.ownerDocument.documentElement.clientWidth,
        };
      });
      expect(
        avatarBounds.left,
        `${templateId} avatar should not be clipped off the left edge at ${width}px`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        avatarBounds.right,
        `${templateId} avatar should not be clipped off the right edge at ${width}px`,
      ).toBeLessThanOrEqual(avatarBounds.viewportWidth);
      const overlapsAvatar = await heading.evaluate((element) => {
        const headingRect = element.getBoundingClientRect();
        return Array.from(
          element.closest('[data-section-type="hero"]')!.querySelectorAll('img'),
        ).some((image) => {
          const imageRect = image.getBoundingClientRect();
          return (
            headingRect.left < imageRect.right &&
            headingRect.right > imageRect.left &&
            headingRect.top < imageRect.bottom &&
            headingRect.bottom > imageRect.top
          );
        });
      });
      expect(overlapsAvatar, `${templateId} heading overlaps its avatar`).toBe(
        false,
      );
    }
  }

  const themePanel = page.getByRole('complementary', {
    name: /Bố cục Sections và Giao diện/,
  });
  const palettes = [
    {
      background: '#fff3e6',
      text: '#24201e',
      expectedBackground: 'rgb(255, 243, 230)',
      expectedText: 'rgb(36, 32, 30)',
    },
    {
      background: '#111827',
      text: '#f5f3ed',
      expectedBackground: 'rgb(17, 24, 39)',
      expectedText: 'rgb(245, 243, 237)',
    },
  ];

  for (const palette of palettes) {
    for (const templateId of academicTemplates) {
      await selector.selectOption(templateId);
      await themePanel.getByLabel('Màu nền').fill(palette.background);
      await themePanel.getByLabel('Màu chữ').fill(palette.text);
      const themedRoot = preview.locator(`.theme-${templateId}`).first();
      await expect(themedRoot).toHaveCSS(
        'background-color',
        palette.expectedBackground,
      );
      await expect(themedRoot).toHaveCSS('color', palette.expectedText);
    }
  }

  await page
    .getByRole('button', { name: 'Xem toàn cảnh Portfolio' })
    .click();
  await selector.selectOption('assignment-dossier');
  const heroLink = editableCanvas.locator('a[href="#hero"]').first();
  await heroLink.focus();
  await heroLink.press('Enter');
  const heroAvatarToggle = page.getByRole('checkbox', {
    name: 'Hiển thị ảnh ở trang đầu',
  });
  await expect(heroAvatarToggle).toBeVisible();
  await heroAvatarToggle.uncheck();
  const dossierHero = editableCanvas.locator(
    '.theme-assignment-dossier [data-section-type="hero"]',
  );
  await expect(dossierHero.locator('img')).toHaveCount(0);
  const noAvatarHeadingWidth = await dossierHero
    .locator('h1')
    .first()
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(noAvatarHeadingWidth).toBeGreaterThan(300);

  const projectsLink = editableCanvas.locator('a[href="#projects"]').first();
  await projectsLink.focus();
  await projectsLink.press('Enter');
  const imageManager = page.getByTestId('project-image-manager').first();
  await expect(imageManager).toBeVisible();
  const projectId = await imageManager.getAttribute('data-project-id');
  if (!projectId) throw new Error('The active project image manager has no ID');
  const removeMedia = imageManager.getByRole('button', {
    name: 'Gỡ tất cả ảnh khỏi bài tập',
  });
  if (await removeMedia.isEnabled()) await removeMedia.click();
  await expect(imageManager).toContainText('0 ảnh đang gắn');

  const projectCard = editableCanvas.getByTestId(
    `canvas-project-card-${projectId}`,
  );
  await expect(projectCard).toBeVisible();
  await expect(
    projectCard.locator('[data-project-content="media"]'),
  ).toHaveCount(0);
  const detailsWidth = await projectCard
    .locator('[data-project-content="details"]')
    .evaluate((details) => ({
      width: details.getBoundingClientRect().width,
      cardWidth: details
        .closest('[data-project-card]')!
        .getBoundingClientRect().width,
    }));
  expect(detailsWidth.width).toBeGreaterThan(detailsWidth.cardWidth * 0.75);
});

test('portfolio exports omit AI inventories and intro videos but retain notes', async ({
  request,
}) => {
  const document = PortfolioDocumentSchema.parse(
    JSON.parse(
      fs.readFileSync(
        path.join(
          process.cwd(),
          'src',
          'data',
          'presets',
          'portfolio-mau-hoan-chinh.json',
        ),
        'utf8',
      ),
    ),
  );
  const privateIntroVideoUrl = 'https://private-intro-video.example/hidden';
  const visibleSkillCategoryMarker = 'Visible skill category marker';
  const hiddenSkillCategoryMarker = 'Hidden AI tools category marker';
  const hiddenSkillMarker = 'Hidden AI skill marker';
  const testDocument = PortfolioDocumentSchema.parse({
    ...document,
    profileOwner: document.profileOwner
      ? { ...document.profileOwner, introVideoUrl: privateIntroVideoUrl }
      : document.profileOwner,
    sections: document.sections.map((section) => {
      if (section.type === 'skills') {
        return {
          ...section,
          categories: [
            {
              name: hiddenSkillCategoryMarker,
              isVisible: false,
              skills: [{ name: hiddenSkillMarker, level: 100 }],
            },
            ...section.categories.map((category, index) =>
              index === 0
                ? { ...category, name: visibleSkillCategoryMarker }
                : category,
            ),
          ],
        };
      }
      if (section.type === 'about') {
        return { ...section, introVideoUrl: privateIntroVideoUrl };
      }
      if (section.type === 'contact') {
        return {
          ...section,
          aiToolsDeclaration: [
            {
              toolName: 'Private AI declaration marker',
              purpose: 'This must not appear in the portfolio',
              academicIntegrityDeclaration: 'Private declaration',
            },
          ],
          conclusion: {
            ...section.conclusion,
            title: section.conclusion?.title ?? 'Conclusion',
            eyebrow: section.conclusion?.eyebrow ?? 'Reflect & Grow',
            layout: section.conclusion?.layout ?? 'three-cards',
            cards: section.conclusion?.cards ?? [],
            projectLinksTitle:
              section.conclusion?.projectLinksTitle ?? 'Project links',
            projectLinks: section.conclusion?.projectLinks ?? [],
            aiToolsTitle: 'Private AI inventory marker',
            aiTools: [
              {
                id: 'private-ai-tool',
                title: 'Private AI tool marker',
                text: 'Private AI tool details',
              },
            ],
            closingNote: 'Closing note preserved',
          },
        };
      }
      return section;
    }),
  });

  for (const templateId of templates) {
    const response = await request.post('/api/export', {
      data: {
        document: { ...testDocument, templateId },
        format: 'zip',
      },
    });
    expect(response.ok(), `${templateId} export should succeed`).toBe(true);

    const archive = await JSZip.loadAsync(await response.body());
    const index = await archive.file('index.html')?.async('string');
    if (!index) throw new Error(`${templateId} export is missing index.html`);

    expect(index).not.toContain('Private AI declaration marker');
    expect(index).not.toContain('Private AI inventory marker');
    expect(index).not.toContain('Private AI tool marker');
    expect(index).not.toContain(privateIntroVideoUrl);
    expect(index).not.toContain(hiddenSkillMarker);
    expect(index).toContain(visibleSkillCategoryMarker);
    expect(index).not.toContain(hiddenSkillCategoryMarker);
    expect(index).toContain('Closing note preserved');
  }
});
