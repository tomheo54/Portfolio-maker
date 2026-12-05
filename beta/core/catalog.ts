import completedPortfolioPreset from '@/data/presets/portfolio-mau-hoan-chinh.json';
import {
  PortfolioDocumentSchema,
  type PortfolioDocument,
  type PortfolioSection,
  type TemplateId,
  type ThemeConfig,
} from '@/schema/portfolio.schema';
import { getDefaultPresetForTemplate, THEME_PRESETS } from '@/schema/theme.schema';
import { ARCHETYPE_PROFILES } from '@/templates/archetypes/archetypeStyles';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import {
  BETA_BASE_TEMPLATE_FALLBACK,
  DEFAULT_BETA_MOTION_CONFIG,
  isOriginalTempArchetype,
  type BetaArchetypeId,
  type BetaLayoutStyle,
  type BetaNewArchetypeId,
  type BetaPortfolioDocument,
  type BetaTemplateCategory,
  type BetaTemplateMeta,
} from './types';

export { BETA_BASE_TEMPLATE_FALLBACK };

export const STANDARD_ASSIGNMENT_SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'hero', label: 'Đầu trang' },
  { id: 'about', label: 'Giới thiệu' },
  { id: 'skills', label: 'Kỹ năng' },
  { id: 'education', label: 'Học vấn' },
  { id: 'projects', label: 'Bài tập' },
  { id: 'conclusion', label: 'Tổng kết' },
  { id: 'contact', label: 'Liên hệ' },
];

const NEW_ARCHETYPE_CATALOG: BetaTemplateMeta[] = [
  {
    id: 'assignment-dossier',
    name: 'Hồ sơ Bài tập (Dossier)',
    subtitle: 'Bố cục bìa hồ sơ học phần có tab phân mục',
    description:
      'Lấy cảm hứng từ bìa hồ sơ nghiên cứu TopFolio, tổ chức rõ ràng mục tiêu bài tập, minh chứng DOCX/Video và chỉ mục từng bài thực hành.',
    isOriginalTemp: false,
    categories: ['academic', 'education'],
    layoutStyle: 'dossier',
    tags: ['Hồ sơ DOCX', 'Thư mục', 'Phân tab', 'Bài tập lớn'],
    accentHex: '#7B4B2A',
    sections: STANDARD_ASSIGNMENT_SECTIONS,
  },
  {
    id: 'study-scrapbook',
    name: 'Sổ tay Học tập (Scrapbook)',
    subtitle: 'Nền giấy ô ly ấm áp cùng ghi chú nổi bật',
    description:
      'Kết hợp tinh thần sổ tay sáng tạo với thẻ ghi chú học thuật, phù hợp lưu trữ bài tập thực hành đa phương tiện và phản tư cá nhân.',
    isOriginalTemp: false,
    categories: ['creative', 'education'],
    layoutStyle: 'dossier',
    tags: ['Giấy ô ly', 'Ghi chú dán', 'Sáng tạo', 'Phản tư'],
    accentHex: '#D95D39',
    sections: STANDARD_ASSIGNMENT_SECTIONS,
  },
  {
    id: 'swiss-casestudy',
    name: 'Nghiên cứu Tình huống (Swiss)',
    subtitle: 'Lưới 12 cột sắc nét theo dòng Đề bài → Kết quả',
    description:
      'Typography mạch lạc theo trường phái Thụy Sĩ, tối ưu cho báo cáo phân tích tình huống, so sánh prompt AI và số liệu kiểm chứng.',
    isOriginalTemp: false,
    categories: ['academic', 'tech'],
    layoutStyle: 'swiss',
    tags: ['Lưới 12 cột', 'Đề bài → Kết quả', 'Tối giản', 'Case Study'],
    accentHex: '#DC2626',
    sections: STANDARD_ASSIGNMENT_SECTIONS,
  },
  {
    id: 'academic-bento',
    name: 'Học thuật Bento',
    subtitle: 'Hệ thẻ Bento tổng hợp nhanh điểm nhấn & bài tập',
    description:
      'Cấu trúc Bento module hóa giúp giảng viên nắm bắt tức thì thông tin học phần, thống kê hoàn thành và liên kết từng sản phẩm số.',
    isOriginalTemp: false,
    categories: ['tech', 'academic'],
    layoutStyle: 'bento',
    tags: ['Bento Grid', 'Thống kê nhanh', 'Mục tiêu', 'Module hóa'],
    accentHex: '#4F46E5',
    sections: STANDARD_ASSIGNMENT_SECTIONS,
  },
  {
    id: 'editorial-magazine',
    name: 'Tạp chí Biên tập (Editorial)',
    subtitle: 'Tiêu đề Serif cỡ lớn & chỉ mục bài 01–06',
    description:
      'Nâng cấp dòng biên tập tạp chí với nhịp đọc thoáng, khung trình bày song song văn bản – minh chứng và phần Tổng kết trang trọng.',
    isOriginalTemp: false,
    categories: ['creative', 'academic'],
    layoutStyle: 'editorial',
    tags: ['Serif lớn', 'Chỉ mục 01–06', 'Tạp chí', 'Báo cáo học thuật'],
    accentHex: '#326586',
    sections: STANDARD_ASSIGNMENT_SECTIONS,
  },
  {
    id: 'academic-print-cv',
    name: 'Hồ sơ Học thuật In A4 (Print CV)',
    subtitle: 'Bố cục 2 cột chuẩn nộp bản in & PDF học phần',
    description:
      'Tối ưu tỷ lệ trang A4, hiển thị súc tích quá trình học tập, danh mục bài tập có link DOCX/Video và bảng tổng kết đạo đức AI.',
    isOriginalTemp: false,
    categories: ['academic', 'medical'],
    layoutStyle: 'cv',
    tags: ['2 cột CV', 'Chuẩn in A4', 'Học vấn', 'Nộp bài PDF'],
    accentHex: '#1A1264',
    sections: STANDARD_ASSIGNMENT_SECTIONS,
  },
];

const ORIGINAL_TEMP_DESCRIPTORS: Array<{
  id: TemplateId;
  name: string;
  subtitle: string;
  description: string;
  categories: Exclude<BetaTemplateCategory, 'all'>[];
  layoutStyle: Exclude<BetaLayoutStyle, 'all'>;
  tags: string[];
}> = [
  {
    id: 'canva-editorial',
    name: 'Canva Editorial Chuẩn',
    subtitle: 'Nền kem ấm #FFF3E6 & sắc nâu cocoa kinh điển',
    description:
      'Nền mẫu gốc đã chuẩn hóa 1:1 với mục lục 01–06, khung bài tập biên tập và phần Tổng kết Canva.',
    categories: ['academic', 'education', 'creative'],
    layoutStyle: 'editorial',
    tags: ['Mẫu chuẩn', 'Kem & Nâu', 'Editorial', 'Canva'],
  },
  {
    id: 'medical-ruby',
    name: 'Medical Ruby Tạp chí Y Dược',
    subtitle: 'Đỏ ruby #7B1113, khung vòm arch & syllabus chuyên môn',
    description:
      'Giữ nguyên toàn bộ đặc trưng Medical Ruby: ribbon chứng nhận, hộp mục lục chuyên môn và bố cục Highlight Projects.',
    categories: ['medical', 'academic'],
    layoutStyle: 'dossier',
    tags: ['Y Dược', 'Medical Ruby', 'Khung vòm', 'Syllabus'],
  },
  {
    id: 'clinical-navy',
    name: 'Clinical Navy Lâm sàng',
    subtitle: 'Xanh hải quân #1A1264 & thẻ hồ sơ ca bệnh chính xác',
    description:
      'Phong cách Y khoa hiện đại với thanh trạng thái hồ sơ, chỉ mục chẩn đoán và trình bày chứng cứ rõ ràng.',
    categories: ['medical', 'academic'],
    layoutStyle: 'dossier',
    tags: ['Y khoa', 'Lâm sàng', 'Chính xác', 'Dossier'],
  },
  {
    id: 'pedagogical-mauve',
    name: 'Pedagogical Mauve Sư phạm',
    subtitle: 'Hồng mauve ấm #9B5464 cho hồ sơ giảng dạy & giáo án',
    description:
      'Thiết kế mềm mại theo nhật ký sư phạm, nổi bật tiến trình bài dạy và minh chứng hoạt động lớp học.',
    categories: ['education', 'academic'],
    layoutStyle: 'editorial',
    tags: ['Sư phạm', 'Giáo án', 'Mauve', 'Nhật ký'],
  },
  {
    id: 'educational-terracotta',
    name: 'Educational Terracotta Nghiên cứu',
    subtitle: 'Đỏ đất nung #9B302D & chuyên khảo học thuật khai phóng',
    description:
      'Phù hợp báo cáo nghiên cứu khoa học giáo dục với khung vòm trang trọng và cấu trúc chuyên khảo.',
    categories: ['education', 'academic'],
    layoutStyle: 'editorial',
    tags: ['Nghiên cứu', 'Terracotta', 'Chuyên khảo', 'Giáo dục'],
  },
  {
    id: 'pedagogical-rose',
    name: 'Pedagogical Rose Tâm lý Giáo dục',
    subtitle: 'Hồng bụi thanh lịch #B76E79 & nhấn xanh denim',
    description:
      'Cân bằng giữa tính học thuật và sự thân thiện cho bài tập tâm lý giáo dục và công nghệ dạy học.',
    categories: ['education', 'creative'],
    layoutStyle: 'editorial',
    tags: ['Tâm lý học', 'Công nghệ GD', 'Rose', 'Bài dạy'],
  },
  {
    id: 'content-creator',
    name: 'Content Creator Bordeaux',
    subtitle: 'Bordeaux nhung #722F37 & khung Polaroid sáng tạo số',
    description:
      'Tôn vinh sản phẩm truyền thông đa phương tiện, video và chiến dịch nội dung của sinh viên.',
    categories: ['creative'],
    layoutStyle: 'editorial',
    tags: ['Truyền thông', 'Video', 'Polaroid', 'Sáng tạo số'],
  },
  {
    id: 'oceanic-teal',
    name: 'Oceanic Teal Ngôn ngữ & Văn hóa',
    subtitle: 'Xanh mòng két #0A5871 hiện đại, dễ đọc trên mọi thiết bị',
    description:
      'Bố cục chia cột gọn gàng, phù hợp bài tập phân tích văn hóa, ngoại ngữ và báo cáo tổng hợp.',
    categories: ['academic', 'education'],
    layoutStyle: 'editorial',
    tags: ['Ngôn ngữ', 'Văn hóa', 'Teal', 'Hiện đại'],
  },
  {
    id: 'warm-editorial',
    name: 'Warm Editorial Slate',
    subtitle: 'Giấy archival #F0EFE2 & xanh slate denim #326586',
    description:
      'Phong cách biên tập ấm áp với họa tiết mềm mại, tôn chữ serif rõ nét và ảnh minh họa bài tập.',
    categories: ['academic', 'creative'],
    layoutStyle: 'editorial',
    tags: ['Biên tập', 'Archival', 'Slate', 'Serif'],
  },
  {
    id: 'creative-bold',
    name: 'Creative Bold Rose',
    subtitle: 'Hồng tro ấm #92736C & bố cục thẻ so le nổi bật',
    description:
      'Dành cho bài tập thiết kế đồ họa, sản phẩm trực quan và các dự án cần điểm nhấn cá tính.',
    categories: ['creative'],
    layoutStyle: 'dossier',
    tags: ['Đồ họa', 'Nổi bật', 'Thẻ so le', 'Rose'],
  },
  {
    id: 'minimal-chic',
    name: 'Minimal Chic Marine',
    subtitle: 'Tương phản xanh hải quân #326586 trên nền kem bơ',
    description:
      'Tối giản thanh lịch theo lưới gọn, giúp giảng viên tập trung đọc nội dung trọng tâm của từng bài.',
    categories: ['academic', 'creative'],
    layoutStyle: 'swiss',
    tags: ['Tối giản', 'Thanh lịch', 'Marine', 'Lưới gọn'],
  },
  {
    id: 'vibrant-student',
    name: 'Vibrant Student Indigo',
    subtitle: 'Xanh indigo #566E99 năng động & lưới thẻ Bento sinh viên',
    description:
      'Nhịp điệu trẻ trung, phù hợp hồ sơ hoạt động học tập và các dự án nhóm năng động.',
    categories: ['education', 'creative'],
    layoutStyle: 'bento',
    tags: ['Sinh viên', 'Indigo', 'Bento', 'Năng động'],
  },
  {
    id: 'artistic-organic',
    name: 'Artistic Organic Burgundy',
    subtitle: 'Đỏ burgundy #3E000C & đường cong hữu cơ nghệ thuật',
    description:
      'Nhấn mạnh cá tính nghệ thuật với khung cắt hữu cơ và bảng màu quả mơ – burgundy đậm chất triển lãm.',
    categories: ['creative'],
    layoutStyle: 'editorial',
    tags: ['Nghệ thuật', 'Hữu cơ', 'Burgundy', 'Triển lãm'],
  },
  {
    id: 'academic-presentation',
    name: 'Academic Presentation Crimson',
    subtitle: 'Đỏ gạch crimson #9B302D chuẩn thuyết trình học thuật',
    description:
      'Tổ chức mạch lạc theo từng slide báo cáo, có số thứ tự trang và cấu trúc bảo vệ đồ án môn học.',
    categories: ['academic', 'education'],
    layoutStyle: 'cv',
    tags: ['Thuyết trình', 'Đồ án', 'Crimson', 'Slide'],
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid Studio',
    subtitle: 'Lưới module hiện đại sắc tím indigo #4F46E5',
    description:
      'Phân bổ không gian thông minh theo khối Bento, rõ ràng các chỉ số kỹ năng và sản phẩm công nghệ.',
    categories: ['tech', 'creative'],
    layoutStyle: 'bento',
    tags: ['Bento', 'Công nghệ', 'Module', 'Tương phản cao'],
  },
  {
    id: 'framer-minimal',
    name: 'Framer Minimalist Mono',
    subtitle: 'Đơn sắc #111827 tối giản chuẩn Swiss editorial',
    description:
      'Tập trung tuyệt đối vào typography và khoảng trắng, loại bỏ chi tiết thừa khi chấm bài.',
    categories: ['tech', 'academic'],
    layoutStyle: 'swiss',
    tags: ['Đơn sắc', 'Minimal', 'Typography', 'Swiss'],
  },
  {
    id: 'creative-showcase',
    name: 'Creative Showcase Terracotta',
    subtitle: 'Đất nung #D95D39 & trình bày ảnh bài tập cỡ lớn',
    description:
      'Phù hợp portfolio có nhiều ảnh chụp sản phẩm thực hành, infographic và minh chứng sáng tạo.',
    categories: ['creative'],
    layoutStyle: 'editorial',
    tags: ['Showcase', 'Ảnh lớn', 'Infographic', 'Terracotta'],
  },
  {
    id: 'growth-marketer',
    name: 'Growth Marketer Data-Driven',
    subtitle: 'Xanh ngọc #059669 tập trung số liệu KPI & Case Study',
    description:
      'Làm nổi bật các con số kết quả, bảng đánh giá và phân tích dữ liệu trong bài tập.',
    categories: ['academic', 'tech'],
    layoutStyle: 'bento',
    tags: ['Số liệu KPI', 'Case Study', 'Phân tích', 'Emerald'],
  },
  {
    id: 'tech-developer',
    name: 'Tech & AI Builder Dark',
    subtitle: 'Nền tối #0B1120 sắc nét cho lập trình & ứng dụng AI',
    description:
      'Giao diện tối hiện đại cho bài tập kỹ thuật số, viết prompt AI và dự án phát triển phần mềm.',
    categories: ['tech'],
    layoutStyle: 'swiss',
    tags: ['Dark Mode', 'AI Builder', 'Lập trình', 'Tech'],
  },
];

const ORIGINAL_TEMP_CATALOG: BetaTemplateMeta[] = ORIGINAL_TEMP_DESCRIPTORS.map(
  (desc) => {
    const preset = getDefaultPresetForTemplate(desc.id);
    const profile = ARCHETYPE_PROFILES[desc.id];
    const tags = Array.from(new Set([...desc.tags, profile.badgeLabel])).slice(
      0,
      5,
    );
    return {
      id: desc.id,
      name: desc.name,
      subtitle: desc.subtitle,
      description: desc.description,
      isOriginalTemp: true,
      categories: desc.categories,
      layoutStyle: desc.layoutStyle,
      tags,
      accentHex: preset.theme.primaryColor,
      sections: STANDARD_ASSIGNMENT_SECTIONS,
    };
  },
);

export const BETA_TEMPLATE_CATALOG: BetaTemplateMeta[] = [
  ...NEW_ARCHETYPE_CATALOG,
  ...ORIGINAL_TEMP_CATALOG,
];

export const BETA_NEW_ARCHETYPE_THEMES: Record<BetaNewArchetypeId, ThemeConfig> = {
  'assignment-dossier': {
    primaryColor: '#7B4B2A',
    secondaryColor: '#B45309',
    backgroundColor: '#FAF6F0',
    surfaceColor: '#FFFFFF',
    textColor: '#29201B',
    headingFont: 'Playfair Display',
    bodyFont: 'Be Vietnam Pro',
    borderRadius: 'md',
    pageTransition: 'smooth-scroll',
  },
  'study-scrapbook': {
    primaryColor: '#D95D39',
    secondaryColor: '#2563EB',
    backgroundColor: '#FFFDF7',
    surfaceColor: '#FFFFFF',
    textColor: '#1F2937',
    headingFont: 'Playfair Display',
    bodyFont: 'Be Vietnam Pro',
    borderRadius: 'lg',
    pageTransition: 'fade',
  },
  'swiss-casestudy': {
    primaryColor: '#DC2626',
    secondaryColor: '#111827',
    backgroundColor: '#FAFAFA',
    surfaceColor: '#FFFFFF',
    textColor: '#111827',
    headingFont: 'Space Grotesk',
    bodyFont: 'Be Vietnam Pro',
    borderRadius: 'sm',
    pageTransition: 'smooth-scroll',
  },
  'academic-bento': {
    primaryColor: '#4F46E5',
    secondaryColor: '#0EA5E9',
    backgroundColor: '#F4F5FA',
    surfaceColor: '#FFFFFF',
    textColor: '#18181B',
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'Be Vietnam Pro',
    borderRadius: 'lg',
    pageTransition: 'smooth-scroll',
  },
  'editorial-magazine': {
    primaryColor: '#326586',
    secondaryColor: '#8B5E3C',
    backgroundColor: '#F5F2EB',
    surfaceColor: '#FFFFFF',
    textColor: '#1C1917',
    headingFont: 'Lora',
    bodyFont: 'Be Vietnam Pro',
    borderRadius: 'md',
    pageTransition: 'slide-deck',
  },
  'academic-print-cv': {
    primaryColor: '#1A1264',
    secondaryColor: '#475569',
    backgroundColor: '#FFFFFF',
    surfaceColor: '#F8FAFC',
    textColor: '#0F172A',
    headingFont: 'Merriweather',
    bodyFont: 'Be Vietnam Pro',
    borderRadius: 'sm',
    pageTransition: 'fade',
  },
};

export function getRecommendedThemeForBetaArchetype(
  id: BetaArchetypeId,
): ThemeConfig {
  if (isOriginalTempArchetype(id)) {
    const preset =
      THEME_PRESETS.find((item) => item.templateId === id) ??
      getDefaultPresetForTemplate(id);
    return { ...preset.theme };
  }
  return { ...BETA_NEW_ARCHETYPE_THEMES[id as BetaNewArchetypeId] };
}

function buildSampleBasePortfolio(): PortfolioDocument {
  const parsed = PortfolioDocumentSchema.parse(completedPortfolioPreset);

  const enrichedSections: PortfolioSection[] = parsed.sections.map((sec) => {
    if (sec.type === 'projects') {
      return {
        ...sec,
        projects: sec.projects.map((proj, index) => {
          if (index === 0) {
            return {
              ...proj,
              docxUrl: 'https://example.com/assignments/Bai_01_File_Explorer.docx',
              docxLinkLabel: 'Mở file DOCX',
              takeawayBulletShape: proj.takeawayBulletShape ?? 'none',
            };
          }
          if (index === 2 || proj.id === 'proj-3') {
            return {
              ...proj,
              docxUrl: 'https://example.com/assignments/Bai_03_Prompt_Hieu_Qua.docx',
              docxLinkLabel: 'Tải bài gốc DOCX',
              showPromptComparison: true,
              promptComparison: {
                initialPrompt:
                  'Hãy tóm tắt cho tôi cách dạy hát dân ca cho học sinh tiểu học.',
                improvedPrompt:
                  'Đóng vai giảng viên Sư phạm Âm nhạc (Role), soạn kế hoạch hoạt động 15 phút dạy bài Lý Kéo Chài cho lớp 4 theo phương pháp Kodály và Orff (Context & Task), giới hạn 3 bước ngắn gọn kèm bảng kiểm đánh giá (Constraints & Format).',
                aiOutput:
                  'Kế hoạch 3 bước: (1) Khởi động tiết tấu Body Percussion 2 bè, (2) Đọc cao độ theo ký hiệu bàn tay Kodály, (3) Đối chiếu bản thu thực tế và tự đánh giá theo 3 tiêu chí.',
              },
              takeawayBulletShape: proj.takeawayBulletShape ?? 'none',
            };
          }
          return {
            ...proj,
            takeawayBulletShape: proj.takeawayBulletShape ?? 'none',
          };
        }),
      };
    }

    if (sec.type === 'contact') {
      return {
        ...sec,
        courseInfo: sec.courseInfo ?? {
          courseCode: 'INF2501',
          courseName: 'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo',
          institution: 'Trường Đại học',
          studentClass: 'K18-SP01',
          studentId: '25010001',
          studentName: 'Nguyễn Văn A',
          instructorName: 'TS. Trần Thị B',
          studentNamePosition: 'left',
        },
        conclusion: sec.conclusion ?? DEFAULT_CONCLUSION_CONFIG,
      };
    }

    return sec;
  });

  return PortfolioDocumentSchema.parse({
    ...parsed,
    sections: enrichedSections,
    profileOwner: parsed.profileOwner ?? {
      fullName: 'Nguyễn Văn A',
      roleTitle: 'Sinh viên • Hồ sơ Học tập & Năng lực số',
      avatarUrl: '/presets/avatar-mau-01.svg',
      avatarSourceType: 'user-uploaded',
      frameStyle: 'arch-window',
      aspectRatio: '3/4',
      instructorName: 'TS. Trần Thị B',
    },
  });
}

const SAMPLE_BASE_PORTFOLIO = buildSampleBasePortfolio();

export const BETA_SAMPLE_ASSIGNMENT_PORTFOLIO: BetaPortfolioDocument = {
  base: SAMPLE_BASE_PORTFOLIO,
  betaArchetype: 'assignment-dossier',
  motion: { ...DEFAULT_BETA_MOTION_CONFIG },
  assignmentTags: {
    'proj-1': ['INF2501', 'File Explorer'],
    'proj-2': ['CRAAP', 'Google Scholar'],
    'proj-3': ['Prompt Engineering', 'Gemini'],
    'proj-4': ['Cộng tác nhóm'],
    'proj-5': ['AI Tạo sinh'],
    'proj-6': ['Đạo đức AI'],
  },
  updatedAt: '2026-11-25T17:55:00.000Z',
};

export function getBetaTemplateById(
  id: BetaArchetypeId | string | null | undefined,
): BetaTemplateMeta | undefined {
  if (!id) return undefined;
  return BETA_TEMPLATE_CATALOG.find((item) => item.id === id);
}

export function filterBetaTemplates(filters: {
  category?: BetaTemplateCategory;
  layoutStyle?: BetaLayoutStyle;
  query?: string;
  onlyOriginalTemp?: boolean;
}): BetaTemplateMeta[] {
  const category = filters.category ?? 'all';
  const layoutStyle = filters.layoutStyle ?? 'all';
  const query = filters.query?.trim().toLowerCase() ?? '';

  return BETA_TEMPLATE_CATALOG.filter((item) => {
    if (filters.onlyOriginalTemp === true && !item.isOriginalTemp) return false;
    if (filters.onlyOriginalTemp === false && item.isOriginalTemp) return false;

    if (category !== 'all' && !item.categories.includes(category)) {
      return false;
    }
    if (layoutStyle !== 'all' && item.layoutStyle !== layoutStyle) {
      return false;
    }
    if (query) {
      const haystack = [
        item.id,
        item.name,
        item.subtitle,
        item.description,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function getAdjacentBetaTemplateId(
  currentId: BetaArchetypeId,
  direction: -1 | 1,
): BetaArchetypeId {
  const total = BETA_TEMPLATE_CATALOG.length;
  const idx = BETA_TEMPLATE_CATALOG.findIndex((item) => item.id === currentId);
  if (idx < 0) return BETA_TEMPLATE_CATALOG[0].id;
  const nextIdx = (idx + direction + total) % total;
  return BETA_TEMPLATE_CATALOG[nextIdx].id;
}
