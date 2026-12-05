import { expect, test } from '@playwright/test';
import { createSampleBetaDoc } from './fixtures/sample-docs';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { assertNoHorizontalOverflow } from './fixtures/r3-isolation';
import {
  mountOfflineBetaZip,
  runBetaExportViaTsx,
} from './fixtures/zip-inspector';

test.describe('@beta-e2e @tier5 standalone export parity', () => {
  test('ZIP reflects TOC, theme, section appearance, and edited About/Skills/Projects content', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({
      slug: 'beta-export-parity',
      betaArchetype: 'assignment-dossier',
    });
    doc.base.theme.primaryColor = '#2563eb';
    doc.base.theme.headingFont = 'Lora';
    doc.base.theme.backgroundColor = '#fef3c7';
    doc.base.theme.backgroundIllustration = {
      mode: 'preset',
      presetId: 'geometric-dots',
      opacity: 0.25,
      blur: 4,
      position: 'top-right',
    };
    doc.base.theme.tableOfContents = {
      placement: 'floating',
      side: 'right',
      style: 'outline',
    };

    const about = doc.base.sections.find((section) => section.type === 'about');
    const skills = doc.base.sections.find((section) => section.type === 'skills');
    const projects = doc.base.sections.find(
      (section) => section.type === 'projects',
    );
    const contact = doc.base.sections.find(
      (section) => section.type === 'contact',
    );
    if (
      about?.type !== 'about' ||
      skills?.type !== 'skills' ||
      projects?.type !== 'projects' ||
      contact?.type !== 'contact'
    ) {
      throw new Error('Sample document is missing About, Skills, or Projects');
    }

    about.title =
      'About exported inline with a label long enough to wrap on mobile screens';
    about.biography = 'Biography exported inline';
    about.tags = ['About export tag'];
    about.variant = 'bento-facts';
    about.cardFrame = 'glass';
    about.motif = 'geometric-dots';
    about.backgroundColor = '#eff6ff';
    about.headingColor = '#1d4ed8';
    about.headingFont = 'Lora';
    skills.title = 'Skills exported inline';
    skills.categories[0] = {
      name: 'Skills export category',
      skills: [{ name: 'Skills export item', level: 100 }],
    };
    const project = projects.projects[0];
    if (!project) throw new Error('Sample document has no project');
    project.title = 'Project exported inline';
    project.summary = 'Project summary exported inline';
    project.tags = ['Project export tag'];
    contact.conclusion = {
      ...DEFAULT_CONCLUSION_CONFIG,
      aiToolsTitle: 'AI tool declaration',
      aiTools: [
        {
          id: 'hidden-export-ai-tool',
          title: 'Private export AI tool',
          text: 'Private export disclosure',
        },
      ],
      closingNote: '',
    };

    const { inspected } = await runBetaExportViaTsx(doc);
    expect(inspected.stylesCss).toContain('--primary: #2563eb;');
    expect(inspected.stylesCss).toContain('--bg: #fef3c7;');
    expect(inspected.stylesCss).toContain('--font-heading: "Lora", Georgia, serif;');
    expect(inspected.indexHtml).toContain(
      'class="beta-export-toc beta-export-toc--floating',
    );
    expect(inspected.indexHtml).toContain('data-placement="floating"');
    expect(inspected.indexHtml).toContain('data-side="right"');
    expect(inspected.indexHtml).toContain('data-background-position="top-right"');
    expect(inspected.indexHtml).toContain('data-background-blur="4"');
    expect(inspected.indexHtml).toContain('href="#about"');
    expect(inspected.indexHtml).toContain('data-section-motif=');
    expect(inspected.indexHtml).toContain('data-about-layout="bento-facts"');
    expect(inspected.indexHtml).toContain('data-about-frame="glass"');
    expect(inspected.indexHtml).toContain('About export tag');
    expect(inspected.indexHtml).toContain('Biography exported inline');
    expect(inspected.indexHtml).toContain('Skills export category');
    expect(inspected.indexHtml).toContain('Skills export item');
    expect(inspected.indexHtml).toContain('Project exported inline');
    expect(inspected.indexHtml).toContain('Project summary exported inline');
    expect(inspected.indexHtml).toContain('Project export tag');
    expect(inspected.indexHtml).not.toContain('AI tool declaration');
    expect(inspected.indexHtml).not.toContain('Private export AI tool');
    expect(inspected.indexHtml).not.toContain('Private export disclosure');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('.beta-export-toc')).toBeVisible();
    await expect(page.locator('.beta-export-toc a[href="#about"]')).toHaveCount(1);
    await page.locator('.beta-export-toc summary').click();
    await page.locator('.beta-export-toc a[href="#about"]').click();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.locator('#about')).toContainText('About export tag');
    await expect(page.locator('#projects')).toContainText('Project exported inline');
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
  });

  test('disabled TOC is omitted from the standalone HTML', async () => {
    const doc = createSampleBetaDoc({
      slug: 'beta-export-no-toc',
      betaArchetype: 'assignment-dossier',
    });
    doc.base.theme.tableOfContents = undefined;

    const { inspected } = await runBetaExportViaTsx(doc);
    expect(inspected.indexHtml).not.toContain('class="beta-export-toc');
  });

  test('bridged archetype exports retain Beta section settings and edited content', async () => {
    const doc = createSampleBetaDoc({
      slug: 'beta-bridged-export-parity',
      betaArchetype: 'medical-ruby',
    });
    doc.base.theme.tableOfContents = {
      placement: 'top',
      side: 'left',
      style: 'minimal',
    };
    const about = doc.base.sections.find((section) => section.type === 'about');
    if (about?.type !== 'about') throw new Error('Sample document has no About section');
    about.tags = ['Bridged About tag'];
    about.biography = 'Bridged biography export';

    const { inspected } = await runBetaExportViaTsx(doc);
    expect(inspected.indexHtml).toContain('data-placement="top"');
    expect(inspected.indexHtml).toContain('Bridged About tag');
    expect(inspected.indexHtml).toContain('Bridged biography export');
  });
});
