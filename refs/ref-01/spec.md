# Reference 01 — FolioFlow

**URL:** https://folioflow-po-3hz7uqqy.manus.space/  
**Captured:** 2026-12-06  
**Viewport:** 1440 × 900 CSS px  
**Screenshots:** `view_01.png`–`view_23.png`; viewport captures only (`fullPage: false`).  
**Scroll protocol:** start at `y=0`, advance by 800 px with a 600 ms pause at each stop; final partial stop at `y=16860` (document height 17760 px). The initial “100% / ENTER” gate was opened before capturing the portfolio.

## Visual language

- Strong cobalt/cream palette with alternating scroll states: cobalt blue `rgb(0, 66, 175)` / `#0042AF` and warm cream `rgb(254, 241, 208)` / `#FEF1D0`.
- Fine square grid lines, dotted orbital paths, oversized circular/radial line art, small plus marks and a bright amber marker provide a technical/creative motif.
- Display typography is editorial high-contrast serif; body copy, labels and controls use a geometric sans. Small metadata is uppercase, widely tracked, and frequently numbered.
- Persistent page chrome includes the `TNT` monogram at upper left, three outlined controls at upper right, a lower-left `NN / 06` project counter, a lower-right BPM indicator, and a continuously moving text ticker along the bottom edge.
- A small “Made with Manus” badge remains visible at the lower-right corner.
- The palette changes as sections enter view; CSS transitions the body foreground/background rather than relying on a single static page background.

## Section-by-section layout

### Entry screen

Before entering the portfolio, a full-screen blue gate displays small identity labels at the top, a centered completion percentage, and an outlined `ENTER` control. Clicking the control reveals the site.

### Hero — `#hero`

- Full-width cobalt stage, approximately 1172 px tall at this viewport; content is vertically layered rather than confined to a conventional card.
- A very large `PORTFOLIO` headline spans most of the width. Small role/category labels sit above it.
- The lower region pairs a cutout portrait on the left with the name and `ABOUT ME` identity block on the right, surrounded by thin orbital rings and a fine dashed circle.
- A numbered role pill and small plus/cross marks sit around the portrait; the ticker and progress/BPM indicators anchor the bottom edge.
- Navigation controls remain at the upper-right as the page scrolls.

### Core profile / skills — `#core`

- Warm cream surface with a visible grid. A two-column composition places the large serif statement **“Vượt qua lớp điểm ảnh bề mặt.”** and explanatory copy on the left.
- On the right, a cobalt skills panel is surrounded by pill-shaped skill labels and orbit-style line art.
- Supporting profile/metrics cards continue below the primary statement.

### Education and experience — `#pulse`

- Cream background and centered editorial statement **“Tư duy rõ ràng bằng tác động đột phá.”**
- A short supporting paragraph sits below the heading; a thin blue wave-like divider separates the statement from the next visual.
- The surrounding education/experience information uses compact numbered labels and restrained rules rather than heavy card surfaces.

### Process / execution — fixed stage `#tun`

- `#tun` is a pinned 1440 × 900 stage rather than a conventional flowing section. Its content changes as the document scrolls.
- The pinned sequence introduces the archive with **“Cuộn qua kho lưu trữ,”** then brings forward a layered stack of six numbered project cards. Each card pairs large cover artwork with an italic index, uppercase category, pill link to open the detailed work, serif title and concise summary. Cover/text alignment alternates between cards.
- The later pinned state presents **“Chuẩn xác trên từng nhịp đồng hồ”** as a circular instrument: concentric solid/dotted rings, center marker, radial indicator, and four surrounding stages — **Discovery, Logic, Prototype, Scale**. The center copy describes operating and optimizing conversion.
- The fixed progress counter tracks the six-project sequence. Blue/cream body states alternate while the pinned composition, project cards and circle respond to scroll.

Projects observed:

1. **Thao tác cơ bản với tệp tin và thư mục**
2. **Tìm kiếm và đánh giá thông tin học thuật**
3. **Viết prompt hiệu quả cho các tác vụ học tập**
4. **Sử dụng công cụ hợp tác trực tuyến cho dự án nhóm**
5. **Sử dụng AI tạo sinh để hỗ trợ sáng tạo nội dung**
6. **Sử dụng AI có trách nhiệm trong học tập và nghiên cứu**

### Closing/contact — `#contact`

- The closing section returns to the cream grid and presents three bordered reflection cards, followed by a large stacked serif statement: **“Cùng kiến tạo với nhịp điệu & sự rõ ràng.”**
- A cobalt pill CTA follows the headline. The footer includes copyright/year, creator attribution, and email.

## Computed CSS

Values below were read with `getComputedStyle` in a 1440 × 900 Playwright context. Body text/background values are listed for both observed scroll states.

### Body and section surfaces

| Target/state | Color | Font | Layout / spacing | Border, radius, shadow | Transition |
|---|---|---|---|---|---|
| `body`, cobalt state | Text `rgb(254, 241, 208)` / `#FEF1D0`; background `rgb(0, 66, 175)` / `#0042AF` | `"Plus Jakarta Sans", system-ui, sans-serif`, 16 px / 400; line-height `normal` | margin 0; padding 0 | `0`; radius 0; shadow none | `background 0.6s, color 0.6s` |
| `body`, cream state | Text `rgb(0, 66, 175)` / `#0042AF`; background `rgb(254, 241, 208)` / `#FEF1D0` | Same as above | Same as above | Same as above | Same as above |
| `#hero` | Inherits cream text over cobalt | Plus Jakarta Sans, 16 px | flex; relative; padding `112px 32px`; measured height 1172 px | none | `all` |
| `#core` | Transparent section; active state is blue text on cream | Plus Jakarta Sans, 16 px | grid; padding `100.8px 86.4px`; gap `86.4px`; measured height 593 px | none | `all` |
| `#pulse` | Transparent section; active state is blue text on cream | Plus Jakarta Sans, 16 px | flex; padding `115.2px 86.4px 112px`; measured height 992 px | none | `all` |
| `#tun` | Transparent fixed stage; palette follows the active scroll state | Plus Jakarta Sans, 16 px | flex; fixed; 1440 × 900 px; padding 0 | none | `all` |
| `#project-01` | Active state is blue text on cream | Plus Jakarta Sans, 16 px | grid; padding `112px 32px`; gap `56px`; height 900 px | none | `all` |
| `#contact` | Blue text on cream at the sampled state | Plus Jakarta Sans, 16 px | flex; padding `128px 32px 112px`; height 1001 px | none | `all` |

### Headings

| Element / observed role | Color | Font | Size / weight | Letter spacing / line-height | Other |
|---|---|---|---|---|---|
| Hero `h1` — “PORTFOLIO” | `rgb(254, 241, 208)` / `#FEF1D0` | `"Cormorant Garamond", Georgia, serif` | 216 px / 500 | normal / 211.68 px | relative; padding `43.2px 21.6px`; no border, radius or shadow |
| Profile statement `h2` | `rgb(0, 66, 175)` / `#0042AF` when its cream section is active | Cormorant Garamond | 60.48 px / 600 | `-1.512px` / 59.2704 px | no padding, border, radius or shadow |
| Archive `h2` | `#FEF1D0` in the blue state | Cormorant Garamond | 100.8 px / 600 | `-2.52px` / 98.784 px | no padding, border, radius or shadow |
| Project detail `h2` | `rgb(0, 66, 175)` / `#0042AF` on cream | Cormorant Garamond | 51.84 px / 600 | `-1.296px` / 50.8032 px | reveal state observed at opacity 0 with `translateY(36px)`, then resolves to visible |
| Profile quote `h3` | `rgb(0, 66, 175)` / `#0042AF` | Cormorant Garamond | 51.2 px / 700 | normal / 50.176 px | no padding, border, radius or shadow |
| Archive project-title `h3` | `rgb(0, 66, 175)` / `#0042AF` on cream | Cormorant Garamond | 57.6 px / 700 | `-2.016px` / 56.448 px | large serif display style |
| Project-card `h3` | Blue on cream | Cormorant Garamond | 51.2 px / 700 | normal / 51.2 px | document title style |
| Detail subsection `h3` | Active foreground | `"Plus Jakarta Sans", system-ui, sans-serif` | 16 px / 700 | normal / 19.2 px | compact subhead |
| Process `h2` — “Chuẩn xác trên từng nhịp đồng hồ” | `rgb(0, 66, 175)` / `#0042AF` | Cormorant Garamond | 83.2 px / 600 | `-2.08px` / 81.536 px | no padding, border, radius or shadow |
| Process `h3` — “Vận hành & Tối ưu Chuyển đổi” | `rgb(0, 66, 175)` / `#0042AF` | Cormorant Garamond | 46.4 px / 700 | normal / 46.4 px | no padding, border, radius or shadow |
| Profile metric `h3` | Active foreground | Cormorant Garamond | 36 px / 600 | normal / 38.88 px | metric heading |
| Closing CTA `h2` | `rgb(0, 66, 175)` / `#0042AF` on cream | Cormorant Garamond | 129.6 px / 600 | `-3.24px` / 127.008 px | large multiline display headline |

### Cards and image covers

| Target | Color / background | Typography | Spacing / geometry | Border / shadow |
|---|---|---|---|---|
| Active `article.card` | Text `rgb(0, 66, 175)` / `#0042AF`; background `rgb(254, 241, 208)` / `#FEF1D0` | Plus Jakarta Sans, 16 px / 400 | measured active size 704 × 350 px; flex; absolute; padding `35.2px`; gap `20px` | `1px solid rgba(0, 66, 175, 0.15)`; radius `32px`; shadow `rgba(0, 32, 110, 0.28) 0px 26px 76px 0px` |
| Project `.pj-img` cover | Text cream; background cobalt | Plus Jakarta Sans, 16 px / 400 | measured size 660 × 495 px; block; relative; padding 0 | `1px solid rgb(254, 241, 208)`; radius `6px`; shadow `rgba(254, 241, 208, 0.22) 12px 12px 0px 0px` |

The active `.card` is part of a stacked/transforming composition; its measured bounds, opacity and 3D transform vary with scroll position. The values above are from the front card while active.

### Navigation and buttons

| Target | Computed style |
|---|---|
| Navigation wrapper `.hb` | flex; 392 × 34 px; gap `9.6px`; no padding, border, radius or shadow |
| `#sb` (“Tắt nhịp điệu”) | 163 × 34 px; transparent; foreground/border cream on blue and blue on cream; Plus Jakarta Sans, `11.2px`, weight 600, letter-spacing `2.016px`; padding `8.8px 17.6px`; gap `9.6px`; border `1px solid current color`; radius `999px`; no shadow; transition `0.35s` |
| `#open` (“Lời nhắn”) | 107 × 34 px; same font, size, weight, tracking, padding, border, radius and transition as `#sb`; no shadow |
| `#tocOpen` (“Mục lục”) | 102 × 34 px; same button typography, padding, border, radius and transition as `#open`; no shadow |
| Project detail link `.btn` | 207 × 36 px; foreground/border `rgb(87, 126, 186)` / `#577EBA`; Plus Jakarta Sans, `11.2px`, weight 600, letter-spacing `2.016px`; padding `8.8px 17.6px`; gap `8px`; border `1px solid`; radius `999px`; transition `0.35s` |
| Closing CTA `#contact .cta` | 296 × 55 px; foreground cream / `#FEF1D0`, background cobalt / `#0042AF`; Plus Jakarta Sans, `13.12px`, weight 700, letter-spacing `2.624px`; padding `19.2px 38.4px`; gap `16px`; no border; radius `999px`; no shadow; transition `transform 0.35s` |

## Motion observed

- The body foreground and background crossfade between cobalt and cream over `0.6s`.
- Section headings use a scroll reveal: observed initial state `opacity: 0` and `translateY(36px)`, resolving to `opacity: 1` and no transform.
- Project cover images were observed transitioning for `700ms` with `cubic-bezier(0.16, 1, 0.3, 1)`.
- The profile/process artwork includes rotating orbital/ring graphics. Runtime animations observed: `spin` at 24 s, 22 s and 16 s, all linear.
- The lower text ticker runs continuously; runtime animation `mq` was 32 s linear.
- The rhythmic indicator uses repeated `bn` pulses at 1 s linear, with staggered delays of 0, 100, 200 and 400 ms.
- The active project card stack changes opacity and 3D transforms as the scroll position changes. The bottom project counter and BPM readout update with the current scroll section.
- Navigation pills and project links use approximately `0.35s` transitions; the closing CTA transitions its transform over `0.35s`.
