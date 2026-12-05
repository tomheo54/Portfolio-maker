import fs from "fs";
import path from "path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type {
  PortfolioDocument,
  PortfolioSection,
} from "@/schema/portfolio.schema";
import { THEME_PRESETS } from "@/schema/theme.schema";

const NEW_AND_STANDALONE_TEMPLATES = [
  "contour-telemetry",
  "cyber-lanyard",
  "kinetic-gallery",
  "folio-flow",
  "studio-atelier",
] as const;

const REPRESENTATIVE_V1_TEMPLATES = [
  "bento-grid",
  "framer-minimal",
  "tech-developer",
  "growth-marketer",
  "medical-ruby",
] as const;

const ALL_ACCEPTANCE_TEMPLATES = [
  ...NEW_AND_STANDALONE_TEMPLATES,
  ...REPRESENTATIVE_V1_TEMPLATES,
  "canva-editorial",
] as const;

const EXPECTED_SECTION_TYPES = [
  "hero",
  "about",
  "skills",
  "experience",
  "education",
  "projects",
  "contact",
] as const;

const TEMPLATE_VARIANT_MAP: Record<
  string,
  { hero: string; about: string; projects: string }
> = {
  "canva-editorial": {
    hero: "canva-cover",
    about: "story-card",
    projects: "canva-slide-showcase",
  },
  "bento-grid": {
    hero: "bento-intro",
    about: "bento-facts",
    projects: "bento-projects",
  },
  "framer-minimal": {
    hero: "minimal-center",
    about: "two-column-bio",
    projects: "grid",
  },
  "tech-developer": {
    hero: "split-left",
    about: "profile-dashboard",
    projects: "grid",
  },
  "growth-marketer": {
    hero: "editorial-magazine",
    about: "profile-dashboard",
    projects: "case-study-cards",
  },
  "medical-ruby": {
    hero: "medical-arch",
    about: "medical-license",
    projects: "medical-spread",
  },
  "folio-flow": {
    hero: "editorial-asymmetric",
    about: "two-column-bio",
    projects: "staggered-cards",
  },
  "studio-atelier": {
    hero: "editorial-magazine",
    about: "spotlight",
    projects: "case-study-cards",
  },
  "contour-telemetry": {
    hero: "bento-intro",
    about: "bento-facts",
    projects: "case-study-cards",
  },
  "cyber-lanyard": {
    hero: "split-modern",
    about: "profile-dashboard",
    projects: "grid",
  },
  "kinetic-gallery": {
    hero: "editorial-asymmetric",
    about: "editorial-poster",
    projects: "staggered-cards",
  },
};

function loadRichBaseDocument(): Record<string, unknown> {
  const presetPath = path.join(
    process.cwd(),
    "src/data/presets/portfolio-mau-hoan-chinh.json",
  );
  const baseDoc = JSON.parse(
    fs.readFileSync(presetPath, "utf8"),
  ) as PortfolioDocument;

  const hasExperience = baseDoc.sections.some((s) => s.type === "experience");
  const sections: PortfolioSection[] = baseDoc.sections.flatMap(
    (section): PortfolioSection[] => {
      if (section.type === "about") {
        const enrichedAbout: PortfolioSection = {
          ...section,
          learningGoals:
            section.learningGoals ||
            "Làm chủ tư duy quản trị dữ liệu số, kỹ thuật Prompt Engineering và ứng dụng AI có trách nhiệm.",
          portfolioObjective:
            section.portfolioObjective ||
            "Hệ thống hóa 6 sản phẩm thực hành trọng tâm gắn với chuẩn đầu ra học phần INF2501.",
        };
        return [enrichedAbout];
      }

      if (section.type === "skills" && !hasExperience) {
        return [
          section,
          {
            type: "experience",
            variant: "vertical-timeline",
            title: "Experience • Kinh nghiệm thực hành",
            items: [
              {
                id: "exp-1",
                role: "Trợ lý dự án Học liệu số & AI",
                organization: "CLB Công nghệ Giáo dục",
                period: "2025 - 2026",
                description:
                  "Thiết kế quy trình học liệu số, chuẩn hóa prompt kiểm chứng nguồn học thuật và dựng infographic đa phương tiện.",
                achievements: [
                  "Xây dựng bộ tiêu chí kiểm chứng đầu ra AI đối chiếu giáo trình",
                  "Điều phối nhóm 5 thành viên qua Trello và Google Workspace",
                ],
              },
            ],
          },
        ];
      }

      return [section];
    },
  );

  return {
    ...baseDoc,
    sections,
  };
}

function buildDocumentForTemplate(
  baseDoc: Record<string, unknown>,
  templateId: string,
  slug: string,
): Record<string, unknown> {
  const matchedPreset = THEME_PRESETS.find(
    (preset) => (preset.templateId as string) === templateId,
  );
  const defaults =
    TEMPLATE_VARIANT_MAP[templateId] ?? TEMPLATE_VARIANT_MAP["canva-editorial"];
  const baseSections = (baseDoc.sections as Array<Record<string, unknown>>).map(
    (sec) => {
      if (sec.type === "hero") return { ...sec, variant: defaults.hero };
      if (sec.type === "about") return { ...sec, variant: defaults.about };
      if (sec.type === "projects") return { ...sec, variant: defaults.projects };
      return sec;
    },
  );

  return {
    ...baseDoc,
    id: slug,
    slug,
    templateId,
    theme: matchedPreset ? { ...matchedPreset.theme } : baseDoc.theme,
    sections: baseSections,
  };
}

async function seedDraftsInIndexedDb(
  page: Page,
  documents: Array<Record<string, unknown>>,
) {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(async (docs) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("portfolio-studio-drafts", 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("drafts")) {
          db.createObjectStore("drafts");
        }
        if (!db.objectStoreNames.contains("drafts_v2")) {
          db.createObjectStore("drafts_v2", { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    const tx = database.transaction("drafts_v2", "readwrite");
    const store = tx.objectStore("drafts_v2");
    for (const doc of docs) {
      const slug = String(doc.slug);
      store.put({
        formatVersion: 1,
        id: slug,
        name: `Acceptance ${slug}`,
        status: "draft",
        document: doc,
        history: [],
        future: [],
        updatedAt: new Date().toISOString(),
      });
    }

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    database.close();
  }, documents);
}

function attachRuntimeErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  return { consoleErrors, pageErrors };
}

async function scrollThroughEntirePage(page: Page) {
  await page.evaluate(async () => {
    const doc = document.documentElement;
    const step = Math.max(250, Math.floor(window.innerHeight * 0.75));
    const maxY = Math.max(doc.scrollHeight, document.body.scrollHeight);
    for (let y = 0; y <= maxY; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    }
    window.scrollTo(0, maxY);
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
  });
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const dims = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(
    dims.scrollWidth,
    `${label}: horizontal overflow detected (scrollWidth=${dims.scrollWidth}, clientWidth=${dims.clientWidth})`,
  ).toBeLessThanOrEqual(dims.clientWidth);
}

async function assertAllSectionsOpaque(page: Page, label: string) {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const sections = Array.from(
            document.querySelectorAll<HTMLElement>("[data-section-type]"),
          );
          if (sections.length === 0) return { count: 0, minOpacity: 0 };
          const opacities = sections.map((el) =>
            Number.parseFloat(getComputedStyle(el).opacity || "1"),
          );
          return {
            count: sections.length,
            minOpacity: Math.min(...opacities),
          };
        }),
      {
        message: `${label}: expected all [data-section-type] sections to reach opacity >= 0.99`,
        timeout: 8_000,
      },
    )
    .toMatchObject({
      minOpacity: expect.any(Number),
    });

  const result = await page.evaluate(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-section-type]"),
    );
    return sections.map((el) => ({
      type: el.dataset.sectionType,
      opacity: Number.parseFloat(getComputedStyle(el).opacity || "1"),
    }));
  });
  expect(result.length, `${label}: missing [data-section-type]`).toBeGreaterThan(0);
  for (const sec of result) {
    expect(
      sec.opacity,
      `${label}: section "${sec.type}" opacity ${sec.opacity} < 0.99`,
    ).toBeGreaterThanOrEqual(0.99);
  }
}

async function assertNoBrokenVisibleImages(page: Page, label: string) {
  const broken = await page.evaluate(() =>
    Array.from(document.querySelectorAll("img"))
      .filter((img) => {
        const style = getComputedStyle(img);
        return style.display !== "none" && style.visibility !== "hidden";
      })
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute("src") || "(no src)"),
  );
  expect(broken, `${label}: broken images found`).toEqual([]);
}

async function openAndCloseAssignmentModal(page: Page, card: Locator) {
  await card.scrollIntoViewIfNeeded();
  const detailTrigger = card
    .getByRole("button", { name: /chi tiết|xem dự án|mở|open/i })
    .first();
  if ((await detailTrigger.count()) > 0 && (await detailTrigger.isVisible())) {
    await detailTrigger.click();
  } else {
    await card.click();
  }

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Thao tác cơ bản với tệp tin và thư mục");

  const closeBtn = dialog.getByRole("button", {
    name: "Đóng cửa sổ chi tiết",
  });
  await closeBtn.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test.describe("Portfolio V2 Templates Acceptance Suite", () => {
  test("Studio (/studio) selector includes and switches all new/upgraded templates with preview section selection", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);

    await page.goto("/studio?new=1", { waitUntil: "networkidle" });

    const templateSelect = page.getByRole("combobox", {
      name: "Chọn bộ Template",
    });
    await expect(templateSelect).toBeVisible();

    const optionValues = await templateSelect
      .locator("option")
      .evaluateAll((opts) =>
        opts.map((opt) => (opt as HTMLOptionElement).value),
      );
    for (const templateId of ALL_ACCEPTANCE_TEMPLATES) {
      expect(
        optionValues,
        `Studio template selector should include "${templateId}"`,
      ).toContain(templateId);
    }

    const sidebar = page.locator(
      'aside[aria-label="Bố cục Sections và Giao diện"]',
    );
    const preview = page.frameLocator('iframe[title^="Xem trước Portfolio"]');

    for (const templateId of NEW_AND_STANDALONE_TEMPLATES) {
      await templateSelect.selectOption(templateId);
      await expect(templateSelect).toHaveValue(templateId);

      await expect(
        preview.locator('[data-section-type="hero"]').first(),
      ).toBeVisible({ timeout: 15_000 });
      await expect(
        preview.locator('[data-section-type="projects"]').first(),
      ).toBeAttached();
      await expect(
        preview.locator('[data-project-card="true"]').first(),
      ).toBeAttached();
      await expect(preview.locator("#conclusion")).toHaveCount(1);

      // Reset selection to Hero in sidebar, then click Projects inside preview iframe
      await sidebar.getByText("Bìa mở đầu (Hero)").click();
      await expect(
        sidebar.locator("div.border-amber-600").filter({ hasText: "Bìa mở đầu (Hero)" }),
      ).toHaveCount(1);

      const previewProjects = preview
        .locator('[data-section-type="projects"]')
        .first();
      await previewProjects.scrollIntoViewIfNeeded();
      await previewProjects.click({ position: { x: 24, y: 24 } });
      await expect(
        sidebar
          .locator("div.border-amber-600")
          .filter({ hasText: "Bài tập & Dự án" }),
      ).toHaveCount(1);

      const previewAbout = preview
        .locator('[data-section-type="about"]')
        .first();
      await previewAbout.scrollIntoViewIfNeeded();
      await previewAbout.click({ position: { x: 24, y: 24 } });
      await expect(
        sidebar
          .locator("div.border-amber-600")
          .filter({ hasText: "Giới thiệu (About)" }),
      ).toHaveCount(1);
    }

    // Verify full-page editable canvas section selection as well
    await page.getByRole("button", { name: "Xem toàn cảnh Portfolio" }).click();
    const editableCanvas = page.getByTestId("studio-editable-canvas");
    await expect(editableCanvas).toBeVisible();
    await editableCanvas
      .locator('[data-section-type="contact"]')
      .first()
      .scrollIntoViewIfNeeded();
    await editableCanvas
      .locator('[data-section-type="contact"]')
      .first()
      .click({ position: { x: 24, y: 24 } });
    await expect(
      sidebar
        .locator("div.border-amber-600")
        .filter({ hasText: "Liên hệ (Contact)" }),
    ).toHaveCount(1);

    await page
      .getByRole("button", { name: "Quay lại xem trước theo thiết bị" })
      .click();
    await expect(
      page.locator('iframe[title^="Xem trước Portfolio"]'),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("All 11 target templates render cleanly at 1440x900 and 375x812 with zero overflow, opaque sections, #conclusion anchor, and working detail modal", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const baseDoc = loadRichBaseDocument();
    const seededDocs = ALL_ACCEPTANCE_TEMPLATES.map((templateId) =>
      buildDocumentForTemplate(baseDoc, templateId, `v2-e2e-${templateId}`),
    );
    await seedDraftsInIndexedDb(page, seededDocs);

    for (const templateId of ALL_ACCEPTANCE_TEMPLATES) {
      const slug = `v2-e2e-${templateId}`;

      for (const viewport of [
        { width: 1440, height: 900, name: "desktop-1440" },
        { width: 375, height: 812, name: "mobile-375" },
      ]) {
        const label = `${templateId} @ ${viewport.name}`;
        const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto(`/${slug}`, { waitUntil: "networkidle" });

        await expect(
          page.locator('[data-section-type="hero"]').first(),
          `${label}: hero section should render`,
        ).toBeVisible();

        await assertNoHorizontalOverflow(page, `${label} (initial)`);
        await scrollThroughEntirePage(page);
        await assertNoHorizontalOverflow(page, `${label} (after scroll)`);

        for (const sectionType of EXPECTED_SECTION_TYPES) {
          await expect(
            page.locator(`[data-section-type="${sectionType}"]`).first(),
            `${label}: missing [data-section-type="${sectionType}"]`,
          ).toBeAttached();
        }

        await expect(
          page.locator("#conclusion"),
          `${label}: #conclusion anchor must exist when contact section is present`,
        ).toHaveCount(1);

        const projectCards = page.locator('[data-project-card="true"]');
        await expect(
          projectCards,
          `${label}: expected 6 project cards`,
        ).toHaveCount(6);

        await assertAllSectionsOpaque(page, label);
        await assertNoBrokenVisibleImages(page, label);

        if (viewport.width === 1440) {
          await openAndCloseAssignmentModal(page, projectCards.first());
        }

        expect(consoleErrors, `${label}: console.error`).toEqual([]);
        expect(pageErrors, `${label}: uncaught pageerror`).toEqual([]);
      }
    }
  });

  test("Interactive controls work on FolioFlow, StudioAtelier, ContourTelemetry, CyberLanyard, and KineticGallery", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const baseDoc = loadRichBaseDocument();
    const seededDocs = NEW_AND_STANDALONE_TEMPLATES.map((templateId) =>
      buildDocumentForTemplate(baseDoc, templateId, `v2-ix-${templateId}`),
    );
    await seedDraftsInIndexedDb(page, seededDocs);

    // 1. FolioFlow: Mục lục drawer + motion toggle
    {
      const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/v2-ix-folio-flow", { waitUntil: "networkidle" });

      const tocButton = page
        .locator('button:not([aria-label*="mục lục điều hướng"])')
        .filter({ hasText: /mục lục/i })
        .first();
      await expect(tocButton).toBeVisible();
      await tocButton.click();

      const drawerNav = page
        .getByRole("dialog")
        .or(page.locator("aside, nav").filter({ hasText: /giới thiệu/i }))
        .last();
      await expect(drawerNav).toBeVisible();

      const closeDrawerBtn = page
        .getByRole("button", { name: /đóng|close|mục lục/i })
        .first();
      await closeDrawerBtn.click();

      const motionToggle = page
        .getByRole("button", {
          name: /motion|chuyển động|tạm dừng|tiếp tục|pause|play/i,
        })
        .first();
      if ((await motionToggle.count()) > 0) {
        const beforePressed = await motionToggle.getAttribute("aria-pressed");
        const beforeText = (await motionToggle.innerText()).trim();
        await motionToggle.click();
        const afterPressed = await motionToggle.getAttribute("aria-pressed");
        const afterText = (await motionToggle.innerText()).trim();
        expect(
          afterPressed !== beforePressed || afterText !== beforeText,
          "FolioFlow motion toggle should update aria-pressed or label",
        ).toBe(true);
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    }

    // 2. StudioAtelier: Category filter (desktop) & mobile menu (375px)
    {
      const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/v2-ix-studio-atelier", { waitUntil: "networkidle" });

      const projectsSec = page.locator('[data-section-type="projects"]').first();
      await projectsSec.scrollIntoViewIfNeeded();
      await expect(projectsSec.locator('[data-project-card="true"]')).toHaveCount(
        6,
      );

      const allFilterBtn = projectsSec.getByRole("button", {
        name: /^tất cả$/i,
      });
      const categoryFilterBtn = projectsSec.getByRole("button", {
        name: /quản trị dữ liệu số/i,
      });
      await expect(allFilterBtn).toBeVisible();
      await expect(categoryFilterBtn).toBeVisible();

      await categoryFilterBtn.click();
      await expect(projectsSec.locator('[data-project-card="true"]')).toHaveCount(
        1,
      );

      await allFilterBtn.click();
      await expect(projectsSec.locator('[data-project-card="true"]')).toHaveCount(
        6,
      );

      await page.setViewportSize({ width: 375, height: 812 });
      const mobileMenuToggle = page
        .locator("header button[aria-expanded]")
        .first();
      await expect(mobileMenuToggle).toBeVisible();
      await expect(mobileMenuToggle).toHaveAttribute("aria-expanded", "false");
      await mobileMenuToggle.click();
      await expect(mobileMenuToggle).toHaveAttribute("aria-expanded", "true");
      await assertNoHorizontalOverflow(page, "studio-atelier mobile menu open");
      await mobileMenuToggle.click();
      await expect(mobileMenuToggle).toHaveAttribute("aria-expanded", "false");

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    }

    // 3. ContourTelemetry: Aura toggle
    {
      const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/v2-ix-contour-telemetry", {
        waitUntil: "networkidle",
      });

      const auraToggle = page
        .getByRole("button", { name: /aura/i })
        .first();
      await expect(auraToggle).toBeVisible();
      const beforePressed = await auraToggle.getAttribute("aria-pressed");
      const beforeText = (await auraToggle.innerText()).trim();
      await auraToggle.click();
      const afterPressed = await auraToggle.getAttribute("aria-pressed");
      const afterText = (await auraToggle.innerText()).trim();
      expect(
        afterPressed !== beforePressed || afterText !== beforeText,
        "ContourTelemetry Aura toggle should update state on click",
      ).toBe(true);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    }

    // 4. CyberLanyard: Lanyard flip + capability selector (01/02/03)
    {
      const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/v2-ix-cyber-lanyard", { waitUntil: "networkidle" });

      const heroSec = page.locator('[data-section-type="hero"]').first();
      const flipBtn = heroSec
        .getByRole("button", { name: /lật|flip|mặt|pass|thẻ/i })
        .first();
      await expect(flipBtn).toBeVisible();
      const beforePressed = await flipBtn.getAttribute("aria-pressed");
      const beforeText = (await flipBtn.innerText()).trim();
      await flipBtn.click();
      const afterPressed = await flipBtn.getAttribute("aria-pressed");
      const afterText = (await flipBtn.innerText()).trim();
      expect(
        afterPressed !== beforePressed || afterText !== beforeText,
        "CyberLanyard flip button should toggle pass face",
      ).toBe(true);

      const aboutSec = page.locator('[data-section-type="about"]').first();
      await aboutSec.scrollIntoViewIfNeeded();
      const cap02Btn = aboutSec.getByRole("button", { name: /02/ }).first();
      await expect(cap02Btn).toBeVisible();
      await cap02Btn.click();
      await expect(cap02Btn).toHaveAttribute("aria-pressed", "true");

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    }

    // 5. KineticGallery: Exhibition Grid / Catalog Index toggle
    {
      const { consoleErrors, pageErrors } = attachRuntimeErrorCollectors(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/v2-ix-kinetic-gallery", { waitUntil: "networkidle" });

      const projectsSec = page.locator('[data-section-type="projects"]').first();
      await projectsSec.scrollIntoViewIfNeeded();

      const gridBtn = projectsSec.getByRole("button", {
        name: /exhibition grid/i,
      });
      const catalogBtn = projectsSec.getByRole("button", {
        name: /catalog index/i,
      });
      await expect(gridBtn).toBeVisible();
      await expect(catalogBtn).toBeVisible();

      await catalogBtn.click();
      await expect(catalogBtn).toHaveAttribute("aria-pressed", "true");
      await expect(projectsSec.locator('[data-project-card="true"]')).toHaveCount(
        6,
      );

      await gridBtn.click();
      await expect(gridBtn).toHaveAttribute("aria-pressed", "true");
      await expect(projectsSec.locator('[data-project-card="true"]')).toHaveCount(
        6,
      );

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    }
  });
});
