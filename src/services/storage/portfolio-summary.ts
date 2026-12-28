export interface PortfolioSummary {
  slug: string;
  templateId: string;
  fullName: string;
  title: string;
  updatedAt?: string;
}

export function toPortfolioSummary(doc: {
  slug: string;
  templateId?: string;
  profileOwner?: { fullName?: string };
  seo?: { title?: string };
  updatedAt?: string;
}): PortfolioSummary {
  const slug = String(doc.slug || '').trim();
  const fullName = doc.profileOwner?.fullName?.trim() || '';
  const title = doc.seo?.title?.trim() || '';
  const templateId = doc.templateId?.trim() || 'canva-editorial';

  return {
    slug,
    templateId,
    fullName: fullName || title || slug,
    title: title || fullName || slug,
    ...(doc.updatedAt ? { updatedAt: doc.updatedAt } : {}),
  };
}
