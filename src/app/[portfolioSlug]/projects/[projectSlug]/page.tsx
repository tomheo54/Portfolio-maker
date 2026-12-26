import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPortfolioBySlug } from '@/services/export/portfolio-repository';
import { getPortfolioFromCloud } from '@/services/storage/cloud-storage';
import { isCloudflareWorkerRuntime } from '@/services/storage/r2-portfolio-storage';
import type { ProjectItem, ProjectsSection } from '@/schema/portfolio.schema';
import { ProjectDetailClientView } from './ProjectDetailClientView';
import { findProjectBySlug } from './projectSlugHelper';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ portfolioSlug: string; projectSlug: string }>;
}): Promise<Metadata> {
  const { portfolioSlug, projectSlug } = await params;
  const isCloudflare = await isCloudflareWorkerRuntime();
  let doc = isCloudflare ? await getPortfolioFromCloud(portfolioSlug) : getPortfolioBySlug(portfolioSlug);
  if (!doc && !isCloudflare) {
    doc = await getPortfolioFromCloud(portfolioSlug);
  }
  if (!doc) {
    return { title: 'Project Not Found' };
  }
  const projectsSec = doc.sections.find(
    (s): s is ProjectsSection => s.type === 'projects'
  );
  const projects = projectsSec?.projects ?? [];
  const found = findProjectBySlug(projects, projectSlug);
  if (!found) {
    return { title: 'Project Not Found' };
  }

  const { project } = found;
  const firstMedia = project.media[0];

  return {
    title: `${project.title} | ${doc.seo.title}`,
    description: project.summary || doc.seo.description,
    openGraph: {
      title: `${project.title} | ${doc.seo.title}`,
      description: project.summary || doc.seo.description,
      images: firstMedia?.url ? [firstMedia.url] : undefined,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ portfolioSlug: string; projectSlug: string }>;
}) {
  const { portfolioSlug, projectSlug } = await params;
  const isCloudflare = await isCloudflareWorkerRuntime();
  let doc = isCloudflare ? await getPortfolioFromCloud(portfolioSlug) : getPortfolioBySlug(portfolioSlug);
  if (!doc && !isCloudflare) {
    doc = await getPortfolioFromCloud(portfolioSlug);
  }
  if (!doc) {
    notFound();
  }

  const projectsSec = doc.sections.find(
    (s): s is ProjectsSection => s.type === 'projects'
  );
  const projects = projectsSec?.projects ?? [];
  const found = findProjectBySlug(projects, projectSlug);
  if (!found) {
    notFound();
  }

  return (
    <ProjectDetailClientView
      portfolioDoc={doc}
      portfolioSlug={portfolioSlug}
      project={found.project}
      projectIndex={found.index}
      allProjects={projects}
      navigationLoop={projectsSec?.navigationLoop ?? true}
      swapNarrativeAndTakeaways={
        projectsSec?.variant === 'canva-slide-showcase' ||
        (!projectsSec?.variant && doc.templateId === 'canva-editorial')
      }
    />
  );
}
