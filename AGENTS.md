# Project Agent Rules (Single Source of Truth)

## 1. Project Context & Architecture
- Stack: Next.js, React, Tailwind CSS, motion/react, lucide-react.
- Always read Rule/07_master_task_checklist.md and Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md first to check current progress.
- Reuse shared motion primitives in src/components/motion/ and keep distinct structural geometry for each template in src/templates/archetypes/.

## 2. UI/UX & Surface Craft
- No Generic AI Look: Never generate flat solid boxes (bg-zinc-900 border-zinc-800), cliche purple-blue gradients, or raw emojis as UI icons.
- Layered Depth: Use bg-neutral-950 base, translucent glass cards (bg-white/[0.03] backdrop-blur-md), hairline borders (border border-white/[0.08]), and top inner light edges (shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]). Add subtle ambient radial glows (blur-[120px] opacity-20) behind hero sections.
- Typography: Enforce tracking-tighter leading-[1.05] on large headings (h1, h2) with subtle vertical text gradients, paired with font-mono text-xs uppercase tracking-widest for tags, indexes, and metadata.
- Icons: Exclusively use lucide-react with strokeWidth={1.5}.

## 3. Motion & Micro-interactions (motion/react)
- Easing & Physics: Never use linear transitions. Use smooth deceleration ease: [0.22, 1, 0.36, 1] or spring { type: 'spring', stiffness: 260, damping: 24 }.
- Reveal & Stagger: Use whileInView with viewport={{ once: true, amount: 0.2 }}. Wrap grids/lists in a parent container with staggerChildren: 0.08 and use masked line reveals (overflow-hidden + y: 32 to 0) for hero text.
- Interactive Polish: Use layoutId shared-element pills for active tabs/nav items, subtle hover lifts (whileHover={{ y: -4 }}), and GPU-only properties (transform, opacity, clip-path, filter).

## 4. Playwright Reference Extraction Protocol
- NEVER dump raw HTML/DOM or take fullPage: true screenshots.
- Set viewport to 1440x900, scroll in 800px increments with 600ms pauses to trigger animations, and capture individual viewport screenshots.
- Run getComputedStyle via browser_evaluate on headings, cards, and buttons to extract exact colors, fonts, sizes, letter-spacing, padding, border-radius, and shadows before writing JSX/CSS.

## 5. Execution Discipline
- Execute tools directly without verbose meta-commentary about waiting states or tool interfaces.
- Always output complete, production-ready component code. Never truncate with // ... existing code.
