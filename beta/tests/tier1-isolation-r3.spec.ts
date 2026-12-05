import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { PortfolioDocumentSchema } from '@/schema/portfolio.schema';
import {
  fromLegacyPortfolioDocument,
  toLegacyPortfolioDocument,
} from '@beta/core/docx-adapter';
import {
  BETA_ACTIVE_DRAFT_KEY,
  BETA_DB_NAME,
  BETA_DB_VERSION,
  BETA_SELECTED_TEMPLATE_KEY,
  BETA_STORE_NAME,
} from '@beta/core/storage';
import { BETA_SELECTORS } from './fixtures/beta-selectors';
import {
  assertBetaStorageIsolated,
  assertNoHorizontalOverflow,
  attachErrorListeners,
  clearBetaStorage,
  installR3WriteGuard,
} from './fixtures/r3-isolation';
import { BETA_ALL_ARCHETYPE_IDS } from './fixtures/sample-docs';
import {
  assertZipContainsMotionAndR1,
  inspectBetaZipBuffer,
  mountOfflineBetaZip,
  runBetaExportViaTsx,
} from './fixtures/zip-inspector';

test.describe('@beta-e2e @tier1 @m1-ready Tier 1 — Isolation & R3 Preservation', () => {
  test.beforeEach(async ({ page }) => {
    await installR3WriteGuard(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('T1-ISO-01: /beta* routes persist solely in portfolio_v2_beta_* without touching main app IDB/localStorage', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('beta-gallery-main')).toBeVisible();

    const secondCard = page
      .locator('[data-template-id="study-scrapbook"]')
      .first();
    await expect(secondCard).toBeVisible();
    await secondCard.getByRole('button').first().click();

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('beta-studio-main')).toBeVisible();

    const saveBtn = page
      .getByTestId(BETA_SELECTORS.studio.saveDraft)
      .or(page.getByRole('button', { name: /^Lưu nháp/ }));
    await saveBtn.first().click();

    const savedStatus = page
      .locator(
        `[data-testid="${BETA_SELECTORS.studio.autosaveStatus}"][data-status="saved"]`,
      )
      .or(page.getByRole('button', { name: /^Lưu nháp \(saved\)/ }));
    await expect(savedStatus.first()).toBeVisible();

    await expect
      .poll(async () => {
        const snapshot = await assertBetaStorageIsolated(page);
        return snapshot.betaDatabases.length;
      })
      .toBe(1);

    const isolated = await assertBetaStorageIsolated(page);
    expect(isolated.betaDatabases).toEqual([BETA_DB_NAME]);
    expect(isolated.betaLocalStorageKeys).toContain(BETA_ACTIVE_DRAFT_KEY);
    expect(isolated.betaLocalStorageKeys).toContain(BETA_SELECTED_TEMPLATE_KEY);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-ISO-02: Draft save, reload recovery, rename, and delete cycle persists across page.reload() in portfolio_v2_beta_drafts_db', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('beta-studio-main')).toBeVisible();

    const saveBtn = page
      .getByTestId(BETA_SELECTORS.studio.saveDraft)
      .or(page.getByRole('button', { name: /^Lưu nháp/ }));
    await saveBtn.first().click();

    const savedStatus = page
      .locator(
        `[data-testid="${BETA_SELECTORS.studio.autosaveStatus}"][data-status="saved"]`,
      )
      .or(page.getByRole('button', { name: /^Lưu nháp \(saved\)/ }));
    await expect(savedStatus.first()).toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(
          (activeKey) => window.localStorage.getItem(activeKey),
          BETA_ACTIVE_DRAFT_KEY,
        ),
      )
      .not.toBeNull();

    const savedId = await page.evaluate(
      (activeKey) => window.localStorage.getItem(activeKey)!,
      BETA_ACTIVE_DRAFT_KEY,
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('beta-studio-main')).toBeVisible();

    const afterReload = await page.evaluate(
      async ({ dbName, dbVersion, storeName, id, activeKey }) => {
        const activeId = window.localStorage.getItem(activeKey);
        const record = await new Promise<{ id: string; name: string } | null>(
          (resolve, reject) => {
            const req = indexedDB.open(dbName, dbVersion);
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction(storeName, 'readonly');
              const getReq = tx.objectStore(storeName).get(id);
              getReq.onsuccess = () => {
                db.close();
                resolve(
                  (getReq.result as { id: string; name: string } | undefined) ??
                    null,
                );
              };
              getReq.onerror = () => {
                db.close();
                reject(getReq.error);
              };
            };
            req.onerror = () => reject(req.error);
          },
        );
        return { activeId, record };
      },
      {
        dbName: BETA_DB_NAME,
        dbVersion: BETA_DB_VERSION,
        storeName: BETA_STORE_NAME,
        id: savedId,
        activeKey: BETA_ACTIVE_DRAFT_KEY,
      },
    );

    expect(afterReload.activeId).toBe(savedId);
    expect(afterReload.record?.id).toBe(savedId);

    await page.evaluate(
      async ({ dbName, dbVersion, storeName, id }) => {
        await new Promise<void>((resolve, reject) => {
          const req = indexedDB.open(dbName, dbVersion);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const getReq = store.get(id);
            getReq.onsuccess = () => {
              const current = getReq.result as Record<string, unknown>;
              store.put({ ...current, name: 'Bản nháp v2 Đã đổi tên' });
            };
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onerror = () => {
              db.close();
              reject(tx.error);
            };
          };
          req.onerror = () => reject(req.error);
        });
      },
      {
        dbName: BETA_DB_NAME,
        dbVersion: BETA_DB_VERSION,
        storeName: BETA_STORE_NAME,
        id: savedId,
      },
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    const renamed = await page.evaluate(
      async ({ dbName, dbVersion, storeName, id }) => {
        return new Promise<string | null>((resolve) => {
          const req = indexedDB.open(dbName, dbVersion);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(storeName, 'readonly');
            const getReq = tx.objectStore(storeName).get(id);
            getReq.onsuccess = () => {
              db.close();
              resolve((getReq.result as { name?: string } | undefined)?.name ?? null);
            };
          };
        });
      },
      {
        dbName: BETA_DB_NAME,
        dbVersion: BETA_DB_VERSION,
        storeName: BETA_STORE_NAME,
        id: savedId,
      },
    );
    expect(renamed).toBe('Bản nháp v2 Đã đổi tên');

    await page.evaluate(
      async ({ dbName, dbVersion, storeName, id, activeKey }) => {
        window.localStorage.removeItem(activeKey);
        await new Promise<void>((resolve) => {
          const req = indexedDB.open(dbName, dbVersion);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).delete(id);
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
          };
        });
      },
      {
        dbName: BETA_DB_NAME,
        dbVersion: BETA_DB_VERSION,
        storeName: BETA_STORE_NAME,
        id: savedId,
        activeKey: BETA_ACTIVE_DRAFT_KEY,
      },
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    const deletedRecord = await page.evaluate(
      async ({ dbName, dbVersion, storeName, id }) => {
        return new Promise<unknown>((resolve) => {
          const req = indexedDB.open(dbName, dbVersion);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(storeName, 'readonly');
            const getReq = tx.objectStore(storeName).get(id);
            getReq.onsuccess = () => {
              db.close();
              resolve(getReq.result ?? null);
            };
          };
        });
      },
      {
        dbName: BETA_DB_NAME,
        dbVersion: BETA_DB_VERSION,
        storeName: BETA_STORE_NAME,
        id: savedId,
      },
    );

    expect(deletedRecord).toBeNull();
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-ISO-03: Main app routes /, /studio, and /portfolio-mau-hoan-chinh remain HTTP 200 with intact landmarks while /beta* is active', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('beta-gallery-main')).toBeVisible();
    expect(BETA_ALL_ARCHETYPE_IDS).toHaveLength(25);

    const homeRes = await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(homeRes?.status()).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
    await assertNoHorizontalOverflow(page);

    const studioRes = await page.goto('/studio', {
      waitUntil: 'domcontentloaded',
    });
    expect(studioRes?.status()).toBe(200);
    await expect(
      page.getByRole('combobox', { name: 'Chọn bộ Template' }),
    ).toBeVisible();

    const publicRes = await page.goto('/portfolio-mau-hoan-chinh', {
      waitUntil: 'domcontentloaded',
    });
    expect(publicRes?.status()).toBe(200);
    await expect(page.locator('#hero')).toBeVisible();
    await expect(page.locator('#about')).toBeVisible();
    await expect(page.locator('#projects')).toBeVisible();
    await expect(page.locator('#contact')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-ISO-04: Exporting ZIP in /beta/studio runs 100% client-side with zero mutating /api/* calls and valid offline manifest', async ({
    page,
  }) => {
    const tracker = await installR3WriteGuard(page);
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('beta-studio-main')).toBeVisible();

    const exportBtn = page.getByTestId(BETA_SELECTORS.studio.exportZip);
    await expect(exportBtn).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await exportBtn.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.zip$/i);

    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const zipBuffer = Buffer.concat(chunks);

    const inspected = await inspectBetaZipBuffer(zipBuffer);
    expect(inspected.manifest.format).toBe('ai-portfolio-factory');
    expect(inspected.manifest.version).toBe(1);
    expect(inspected.projectPages['projects/project-1.html']).toBeTruthy();
    expect(inspected.indexHtml).toContain('data-beta-archetype=');

    tracker.assertZeroUnstubbedWrites();

    const offlineState = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('#hero')).toBeVisible();
    await expect(page.locator('#projects')).toBeVisible();
    assertZipContainsMotionAndR1(inspected, {
      base: inspected.manifest.document,
      betaArchetype: 'assignment-dossier',
      motion: {
        revealStyle: 'blur-fade',
        staggerMs: 70,
        transitionPreset: 'smooth-scroll',
        cardElevation: true,
        enableReplay: true,
        enableHswControls: true,
      },
      updatedAt: inspected.manifest.exportedAt,
    });

    expect(offlineState.consoleErrors).toEqual([]);
    expect(offlineState.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-ISO-05: fromLegacyPortfolioDocument & toLegacyPortfolioDocument round-trip read-only data/portfolios/portfolio-mau-hoan-chinh.json with zero schema loss', async () => {
    const fixturePath = path.join(
      process.cwd(),
      'data/portfolios/portfolio-mau-hoan-chinh.json',
    );
    const rawJson = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    const legacyDoc = PortfolioDocumentSchema.parse(rawJson);

    const betaDoc = fromLegacyPortfolioDocument(legacyDoc, {
      betaArchetype: 'assignment-dossier',
    });
    expect(betaDoc.betaArchetype).toBe('assignment-dossier');
    expect(betaDoc.base.slug).toBe(legacyDoc.slug);
    expect(betaDoc.base.sections.length).toBe(legacyDoc.sections.length);

    const roundTripped = toLegacyPortfolioDocument(betaDoc);
    expect(roundTripped.slug).toBe(legacyDoc.slug);
    expect(roundTripped.sections.length).toBe(legacyDoc.sections.length);
    expect(roundTripped.seo.title).toBe(legacyDoc.seo.title);

    const { inlineHtml } = await runBetaExportViaTsx(betaDoc);
    expect(inlineHtml).toContain('data-beta-archetype="assignment-dossier"');
    expect(inlineHtml).toContain(legacyDoc.seo.title);
    expect(inlineHtml).toContain('data-testid="rubric-course-footer"');
  });
});
