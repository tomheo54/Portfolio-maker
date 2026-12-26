import React from 'react';
import type { Metadata } from 'next';
import { getPortfolioBySlug } from '@/services/export/portfolio-repository';
import { getPortfolioFromCloud } from '@/services/storage/cloud-storage';
import { isCloudflareWorkerRuntime } from '@/services/storage/r2-portfolio-storage';
import DynamicPortfolioPage from './DynamicPortfolioPage';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ portfolioSlug: string }>;
}): Promise<Metadata> {
  const { portfolioSlug } = await params;
  const isCloudflare = await isCloudflareWorkerRuntime();
  let doc = isCloudflare ? await getPortfolioFromCloud(portfolioSlug) : getPortfolioBySlug(portfolioSlug);
  if (!doc && !isCloudflare) {
    doc = await getPortfolioFromCloud(portfolioSlug);
  }
  if (!doc) {
    return { title: 'Portfolio Viewer' };
  }
  return {
    title: doc.seo.title,
    description: doc.seo.description,
    openGraph: {
      title: doc.seo.title,
      description: doc.seo.description,
      images: doc.seo.ogImage ? [doc.seo.ogImage] : undefined,
    },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ portfolioSlug: string }>;
}) {
  const { portfolioSlug } = await params;
  const isCloudflare = await isCloudflareWorkerRuntime();
  let doc = isCloudflare
    ? await getPortfolioFromCloud(portfolioSlug)
    : getPortfolioBySlug(portfolioSlug);
  if (!doc && !isCloudflare) {
    doc = await getPortfolioFromCloud(portfolioSlug);
  }

  return <DynamicPortfolioPage serverDoc={doc} slug={portfolioSlug} />;
}
