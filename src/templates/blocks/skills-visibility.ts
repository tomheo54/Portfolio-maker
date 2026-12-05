import type { SkillsSection } from '@/schema/portfolio.schema';

export function getVisibleSkillCategories(section: SkillsSection) {
  return section.categories.flatMap((category, index) =>
    category.isVisible === false ? [] : [{ category, index }],
  );
}
