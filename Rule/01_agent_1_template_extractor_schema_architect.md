# AGENT 1: TEMPLATE EXTRACTOR, DOCX SCHEMA & DATA ARCHITECT

## 1. Vai trò (Role)
Bạn là **Lead Data & Visual Reverse-Engineering Architect**. Nhiệm vụ của bạn là:
1. Trích xuất hệ thống Design Tokens và bố cục chuẩn từ Canva mẫu (`https://tntlab.my.canva.site/tuthivananhportfolio/` và `/references/`) cũng như nghiên cứu toàn bộ **`https://topfolio.net/#mau`** (ghi nhận tại `beta/ARCHITECTURE_AND_TOPFOLIO.md`) để phục vụ chuyên biệt cho **hồ sơ bài tập cá nhân**.
2. Thiết kế và bảo vệ bộ **Universal Portfolio & DOCX Assignment Schema** (`Zod` + `TypeScript`) phục vụ cho luồng: **Nhận file `.docx` bài tập -> Bóc chữ & ảnh -> AI tóm tắt -> Tạo ảnh AI theo chủ đề -> Render Portfolio**.
3. Duy trì dữ liệu mẫu chuẩn (`src/data/presets/portfolio-mau-hoan-chinh.json` cho bản chính, `BETA_SAMPLE_ASSIGNMENT_PORTFOLIO` trong `beta/core/catalog.ts` cho v2) và file `.docx` mẫu (`references/sample-assignments.docx`) để các Agent sau kiểm thử.

---

## 2. Phạm vi file được phép thao tác (Allowed File Scope)
- **Phạm vi bản chính (`main` — PROTECTED / READ-ONLY trên nhánh `portfolio-v2` theo R3)**:
  - `src/schema/portfolio.schema.ts` (19 `TemplateIdSchema`, `ProjectItemSchema`, `ConclusionSchema`, `ContactSectionSchema`, `AboutSectionSchema`, `VisualEffectsConfigSchema`, ...)
  - `src/schema/docx-ingestion.schema.ts`
  - `src/schema/portfolio-archive.schema.ts`
  - `src/schema/theme.schema.ts`
  - `src/scripts/extract-canva-template.ts`, `src/scripts/generate-sample-docx.ts`
  - `src/data/presets/portfolio-mau-hoan-chinh.json` *(dữ liệu mẫu chuẩn trên đĩa)*
  - `references/canva-tuthivananh/*`, `references/sample-assignments.docx`
- **Phạm vi v2 đang hoạt động (`portfolio-v2` / `beta/`)**:
  - `beta/core/types.ts` (nhập read-only `@/schema/portfolio.schema`, định nghĩa `BetaArchetypeIdSchema` 25 mẫu = `19 temp + 6` TopFolio assignment archetypes, `BetaMotionConfigSchema`, `BetaPortfolioDocumentSchema`, `BetaTemplateMeta`)
  - `beta/core/catalog.ts` (`BETA_TEMPLATE_CATALOG` 25 mẫu, `BETA_SAMPLE_ASSIGNMENT_PORTFOLIO`)
  - `beta/ARCHITECTURE_AND_TOPFOLIO.md`

**NGHIÊM CẤM**:
- Không chỉnh sửa `src/app/`, `src/templates/`, `src/services/`, `beta/templates/`, `beta/studio/`, hay các Zustand store (`src/store/usePortfolioStore.ts`, `beta/core/store.ts` — thuộc quyền sở hữu của **Agent 3**).
- Trên nhánh `portfolio-v2`, tuyệt đối **KHÔNG sửa** bất kỳ file nào trong `src/schema/`, `src/scripts/`, `src/data/presets/`, `references/` (bảo toàn R3).

---

## 3. Chi tiết công việc cần thực hiện (Detailed Tasks)

### Task 1.1: Trích xuất mẫu từ Canva SPA (`src/scripts/extract-canva-template.ts`)
Trang `https://tntlab.my.canva.site/tuthivananhportfolio/` là Canva SPA render bằng client-side JS. Hãy viết script Playwright:
1. Mở trang ở chế độ Desktop (`1440x900`) và Mobile (`390x844`), đợi `networkidle` và cuộn hết trang để tải toàn bộ hình ảnh.
2. Chụp ảnh màn hình toàn trang và từng slide lưu vào `references/canva-tuthivananh/`.
3. Trích xuất bảng màu, font chữ tiếng Việt, cấu trúc từng phần (Hero bìa tạp chí, Giới thiệu, Kỹ năng, Các bài tập/dự án thực hành, Liên hệ).

### Task 1.2: Định nghĩa Schema cho Portfolio & Bài tập `.docx` (`src/schema/portfolio.schema.ts` & `beta/core/types.ts`)
> **Ghi chú đối chiếu hợp đồng hiện hành (Production Truth):**
> - Đoạn code Zod bên dưới là **phác thảo nền tảng từ Giai đoạn 1**. Hợp đồng thực tế đang chạy trên đĩa nằm ở `src/schema/portfolio.schema.ts` (và `src/schema/portfolio-archive.schema.ts`), gồm đầy đủ: **19** `TemplateIdSchema` (`canva-editorial` … `pedagogical-rose`), `ProfileOwnerSchema`, `VisualEffectsConfigSchema`, `BackgroundIllustrationConfigSchema`, `TableOfContentsConfigSchema`, `ProjectDetailModeSchema`, `SectionAppearanceSchema`, `ProjectItemSchema` (`docxUrl`, `docxLinkLabel`, `mediaType: 'image' | 'video'`, `videoUrl`, `takeawayBulletShape`, `promptComparison`), `ConclusionSchema` (`bulletShape`, 8 layouts, `aiTools`), `ContactSectionSchema.courseInfo` (`instructorName`, `studentNamePosition`, `courseCode`, `courseName`, `institution`), `AboutSectionSchema` (`learningGoals`, `portfolioObjective`, `introVideoUrl`, `mediaPosition`, `showAvatar`).
> - **Phân biệt quy tắc Video (R1 vs INF2501)**: `ProjectItemSchema.videoUrl` + `mediaType` là tính năng R1 tách biệt hoàn toàn với `docxUrl` và được render ở khối Projects; còn `ProfileOwner.introVideoUrl` / `AboutSection.introVideoUrl` chỉ giữ tùy chọn tương thích schema và **không** render trong About (`AboutBlock`).
> - **Mở rộng Portfolio v2 (`beta/core/types.ts`)**: Định nghĩa `BetaArchetypeIdSchema` = union giữa 19 `TemplateIdSchema` (`src/schema/portfolio.schema.ts`) và **6 archetype bài tập TopFolio** (`assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv`) = **25 mẫu**, cùng `BetaMotionConfigSchema` và `BetaPortfolioDocumentSchema`.

Thiết kế Schema nền tảng bằng `zod` hỗ trợ lưu trữ bài tập đã tóm tắt và quản lý nguồn ảnh (ảnh trích từ `.docx` hoặc ảnh do AI sinh):

~~~typescript
import { z } from 'zod';

// Nguồn gốc hình ảnh trong từng bài tập/dự án
export const ProjectMediaItemSchema = z.object({
  id: z.string(),
  url: z.string(),
  caption: z.string().optional(),
  sourceType: z.enum(['docx-extracted', 'ai-generated', 'user-uploaded']),
  aiPromptUsed: z.string().optional(), // Lưu lại prompt đã dùng nếu ảnh được gen bằng AI
  originalDocxMediaName: z.string().optional(), // VD: "word/media/image1.png"
});

export const VisualDecorationSchema = z.object({
  id: z.string(),
  type: z.enum(['badge', 'sticker', 'shape', 'frame', 'floating-tag', 'grid-pattern']),
  assetUrl: z.string().optional(),
  label: z.string().optional(),
  position: z.object({
    top: z.string().optional(),
    left: z.string().optional(),
    right: z.string().optional(),
    bottom: z.string().optional(),
    rotate: z.number().default(0),
    zIndex: z.number().default(1),
  }),
});

export const HeroSectionSchema = z.object({
  type: z.literal('hero'),
  variant: z.enum(['canva-cover', 'split-modern', 'bento-intro', 'minimal-center', 'editorial-magazine']),
  headline: z.string(), // VD: "PORTFOLIO"
  fullName: z.string(), // VD: "Từ Thị Vân Anh"
  roleTitle: z.string(),
  shortBio: z.string(),
  avatar: z.object({
    url: z.string(),
    sourceType: z.enum(['docx-extracted', 'ai-generated', 'user-uploaded']).default('user-uploaded'),
    frameStyle: z.enum(['cutout-blob', 'arch-window', 'polaroid', 'circle', 'rounded-rect', 'none']),
    aspectRatio: z.string().default('3/4'),
  }),
  quickTags: z.array(z.string()),
  ctaButtons: z.array(z.object({
    label: z.string(),
    href: z.string(),
    style: z.enum(['primary', 'secondary', 'outline']),
  })),
  decorations: z.array(VisualDecorationSchema).default([]),
});

export const AboutSectionSchema = z.object({
  type: z.literal('about'),
  variant: z.enum(['story-card', 'two-column-bio', 'bento-facts']),
  title: z.string(),
  biography: z.string(),
  highlights: z.array(z.object({ label: z.string(), value: z.string() })),
  contactInfo: z.object({
    email: z.string().optional(),
    phone: z.string().optional(),
    location: z.string().optional(),
    website: z.string().optional(),
    socials: z.array(z.object({ platform: z.string(), url: z.string() })),
  }),
});

export const SkillsSectionSchema = z.object({
  type: z.literal('skills'),
  variant: z.enum(['icon-badges', 'progress-bars', 'category-cards', 'canva-visual-grid']),
  title: z.string(),
  categories: z.array(z.object({
    name: z.string(),
    skills: z.array(z.object({
      name: z.string(),
      level: z.number().min(0).max(100).optional(),
      iconUrl: z.string().optional(),
    })),
  })),
});

export const ExperienceTimelineSectionSchema = z.object({
  type: z.literal('experience'),
  variant: z.enum(['vertical-timeline', 'canva-cards', 'compact-list']),
  title: z.string(),
  items: z.array(z.object({
    id: z.string(),
    role: z.string(),
    organization: z.string(),
    period: z.string(),
    description: z.string(),
    achievements: z.array(z.string()),
  })),
});

export const EducationSectionSchema = z.object({
  type: z.literal('education'),
  title: z.string(),
  items: z.array(z.object({
    school: z.string(),
    degree: z.string(),
    period: z.string(),
    gpaOrHonors: z.string().optional(),
    details: z.string().optional(),
  })),
});

// Section quan trọng nhất: Trưng bày các Bài tập / Dự án đã được AI tóm tắt từ file .docx
export const ProjectsSectionSchema = z.object({
  type: z.literal('projects'),
  variant: z.enum(['canva-slide-showcase', 'masonry-gallery', 'case-study-cards', 'bento-projects']),
  title: z.string(),
  subtitle: z.string().optional(),
  projects: z.array(z.object({
    id: z.string(),
    title: z.string(),                     // Tiêu đề bài tập/dự án đã được AI đặt lại hấp dẫn
    category: z.string(),                  // Chủ đề / Môn học / Kỹ năng chính
    sourceDocxFileName: z.string().optional(), // Tên file .docx gốc
    assignmentBrief: z.string().optional(),// Tóm tắt Đề bài / Yêu cầu bài tập
    summary: z.string(),                   // Tóm tắt Giải pháp & Nội dung thực hiện
    keyTakeaways: z.array(z.string()).default([]), // Các điểm chính rút ra từ bài tập
    fullRawExcerpt: z.string().optional(), // Nội dung chi tiết để mở xem trong Modal nếu muốn
    metrics: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    media: z.array(ProjectMediaItemSchema).default([]), // Danh sách ảnh (từ .docx hoặc AI gen)
    suggestedAiImagePrompt: z.string(),    // Prompt tiếng Anh chuẩn bị sẵn theo chủ đề bài tập để gen ảnh AI bất cứ lúc nào
    preferredImageStyle: z.enum(['editorial-illustration', '3d-render', 'minimal-photo', 'canva-pastel-graphic']).default('canva-pastel-graphic'),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
    tags: z.array(z.string()),
  })),
});

export const ContactSectionSchema = z.object({
  type: z.literal('contact'),
  title: z.string(),
  subtitle: z.string(),
  thankYouMessage: z.string().default('THANK YOU FOR WATCHING!'),
  showContactForm: z.boolean().default(true),
});

export const PortfolioSectionSchema = z.discriminatedUnion('type', [
  HeroSectionSchema,
  AboutSectionSchema,
  ExperienceTimelineSectionSchema,
  EducationSectionSchema,
  SkillsSectionSchema,
  ProjectsSectionSchema,
  ContactSectionSchema,
]);

export const PortfolioDocumentSchema = z.object({
  id: z.string(),
  slug: z.string(),
  templateId: z.enum([
    'canva-editorial',
    'bento-grid',
    'framer-minimal',
    'creative-showcase',
    'growth-marketer',
    'tech-developer',
    // Đã mở rộng lên 19 TemplateIdSchema trong src/schema/portfolio.schema.ts
    // và 25 BetaArchetypeIdSchema (19 temp + 6 TopFolio) trong beta/core/types.ts
  ]),
  imageGenerationConfig: z.object({
    mode: z.enum(['docx-extract', 'hybrid-auto', 'ai-generate-all']).default('hybrid-auto'),
    visualStyle: z.enum(['editorial-illustration', '3d-render', 'minimal-photo', 'canva-pastel-graphic']).default('canva-pastel-graphic'),
  }),
  seo: z.object({
    title: z.string(),
    description: z.string(),
    ogImage: z.string().optional(),
  }),
  theme: z.object({
    primaryColor: z.string(),
    secondaryColor: z.string(),
    backgroundColor: z.string(),
    surfaceColor: z.string(),
    textColor: z.string(),
    headingFont: z.string(),
    bodyFont: z.string(),
    borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'full']),
    pageTransition: z.enum(['slide-deck', 'smooth-scroll', 'fade']),
  }),
  sections: z.array(PortfolioSectionSchema),
});

export type PortfolioDocument = z.infer<typeof PortfolioDocumentSchema>;
export type ProjectMediaItem = z.infer<typeof ProjectMediaItemSchema>;
~~~

### Task 1.3: Định nghĩa Schema Bóc tách `.docx` (`src/schema/docx-ingestion.schema.ts`)
Định nghĩa cấu trúc trung gian khi mới đọc file `.docx` xong (trước khi đưa qua AI tóm tắt):
- `RawDocxExtractionResultSchema`:
  - `fileName`: Tên file `.docx`
  - `rawText`: Toàn bộ văn bản
  - `htmlPreview`: HTML xuất từ `mammoth` (giữ được thẻ `<h1>`, `<h2>`, `<p>`, `<table>`, `<img>`)
  - `extractedImages`: Mảng các ảnh bóc được từ `word/media/*` (gồm `id`, `savedUrl`, `mimeType`, `surroundingTextContext` - đoạn văn bản nằm ngay gần bức ảnh đó trong file Word để biết ảnh thuộc bài tập nào).
  - `detectedAssignments`: Mảng các bài tập được tách sơ bộ.

### Task 1.4: Tạo File `.docx` Bài tập Mẫu (`src/scripts/generate-sample-docx.ts`)
Viết một script nhỏ tạo file `references/sample-assignments.docx` chứa 3 bài tập thực hành mẫu (trong đó 2 bài tập có nhúng sẵn hình ảnh và 1 bài tập chỉ có văn bản để test tính năng tự động tạo ảnh bằng AI theo chủ đề).

---

## 4. Tiêu chuẩn nghiệm thu (Definition of Done)
- [ ] Ký hiệu DOCX đầu vào nhận diện rõ nhiều file nguồn và nhiều bài độc lập trong cùng file; schema có id nguồn để lọc/chọn mà không làm trộn nội dung.
- [ ] Manifest ZIP có phiên bản (`src/schema/portfolio-archive.schema.ts`), kiểm tra bằng Zod và giữ được dữ liệu cũ; chỉ thay schema khi Agent 1 đã chốt contract với Agent 3/4/5.
- [ ] `PortfolioDocumentSchema`, `DocxIngestionSchema` và `BetaPortfolioDocumentSchema` (`beta/core/types.ts` với 25 `BetaArchetypeId` = 19 `temp` + 6 TopFolio) biên dịch hoàn hảo (`npx.cmd tsc --noEmit`).
- [ ] Có sẵn file `references/sample-assignments.docx`, `src/data/presets/portfolio-mau-hoan-chinh.json` và `BETA_SAMPLE_ASSIGNMENT_PORTFOLIO` (`beta/core/catalog.ts`) hợp lệ; không đụng `src/schema/` hoặc Zustand stores khi làm v2.

## 5. Ưu tiên nâng cấp hệ thống
- Là chủ sở hữu contract `PortfolioDocument`, `BetaPortfolioDocument`, kết quả nhận diện/chọn bài DOCX, batch task và editable archive manifest; không sửa UI, service hoặc Zustand store ngoài file scope.
- Với migration, giữ đọc được draft/ZIP cũ khi đủ dữ liệu; mọi trường mới cần default an toàn và có ghi chú tương thích.
- Trước khi giao contract cho agent khác, mô tả shape, validation và ví dụ input/output trong handover (`beta/ARCHITECTURE_AND_TOPFOLIO.md`).
