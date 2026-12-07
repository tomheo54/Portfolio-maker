# Reference Design & Motion Spec
- **URL:** https://rinlayheang.me/
- **Title:** Rin Layheang | Data Science Portfolio
- **Viewport:** 1440x900 (Total scroll height: 8986px)
- **Extracted:** 2026-12-07T09:36:47.033Z

## 1. Visual Signature & Special Layers
- Canvas/WebGL: 1 | Inline SVGs: 49
- Grain/Noise Texture: No | Background Grid Lines: YES
- Marquee/Ticker: No | Backdrop Blur: YES | Custom Cursor: No

## 2. Color Palette & CSS Variables
### CSS Custom Properties (`:root`)
- `--paper: #eef3f4`
- `--ink: #0b1026`
- `--ink-soft: #4b5575`
- `--teal: #0a7a8c`
- `--yellow: #ffd43b`
- `--rule: #0b102624`
- `--display: "Bricolage Grotesque", system-ui, sans-serif`
- `--body: "Onest", system-ui, sans-serif`
- `--gutter: clamp(16px, 5vw, 72px)`
- `--max: 1280px`
- `--ease: cubic-bezier(.16, 1, .3, 1)`
- `--cut: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)`
### Dominant Computed Colors
- `rgb(11, 16, 38)` — usage: text/bg/border (count: 444)
- `rgb(238, 243, 244)` — usage: bg/text (count: 94)
- `rgb(10, 122, 140)` — usage: text/border/bg (count: 91)
- `rgb(75, 85, 117)` — usage: text (count: 48)
- `rgba(11, 16, 38, 0.14)` — usage: border (count: 44)
- `rgb(255, 255, 255)` — usage: text (count: 43)
- `color(srgb 0.96 0.971765 0.974118)` — usage: bg (count: 32)
- `rgb(0, 0, 0)` — usage: text (count: 25)
- `rgba(11, 16, 38, 0.06)` — usage: bg (count: 13)
- `rgb(255, 212, 59)` — usage: text/bg (count: 11)
- `rgb(47, 91, 234)` — usage: text/bg/border (count: 9)
- `color(srgb 0.0431373 0.0627451 0.14902 / 0.78)` — usage: bg (count: 8)

## 3. Typography & Fonts
- https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,500..800&family=Onest:wght@400;500&display=swap

| Role | Font Family | Size / Weight | Line-Height / Tracking | Transform | Color |
| --- | --- | --- | --- | --- | --- |
| Hero H1 | "Bricolage Grotesque" | 120.96px / 800 | 101.606px / -1.2096px | uppercase | `rgb(11, 16, 38)` |
| Section H2 | "Bricolage Grotesque" | 115.2px / 800 | 99.072px / -1.152px | uppercase | `rgb(238, 243, 244)` |
| Card/Sub H3 | "Bricolage Grotesque" | 96px / 800 | 82.56px / -0.96px | uppercase | `rgb(11, 16, 38)` |
| Body Text | Onest | 17px / 400 | 27.2px / normal | none | `rgb(11, 16, 38)` |
| Nav Item | "Bricolage Grotesque" | 19px / 800 | 19px / 0.19px | uppercase | `rgb(11, 16, 38)` |
| Button/CTA | Onest | 17px / 400 | 27.2px / normal | none | `rgb(11, 16, 38)` |
| Mono/Meta | Onest | 13px / 400 | 20.8px / 0.65px | uppercase | `rgb(11, 16, 38)` |

## 4. Fixed / Sticky Chrome
- **top-left** (`fixed`, 682x52px, bg: `rgba(0, 0, 0, 0)`, blur: `blur(18px) saturate(1.7)`): "Rin LayheangAboutAchievementsSkillsProjectsBusinessContact Contact"

## 5. Section-by-Section Architecture
1. **<section#top>** "Rin Layheang" — 900px (100vh) | bg: `rgb(238, 243, 244)` | text: `rgb(11, 16, 38)` | layout: `block` | max-w: `none` | padX: `0px / 0px` **[CANVAS]**
2. **<div>** "About" — 8086px (898vh) | bg: `rgb(238, 243, 244)` | text: `rgb(11, 16, 38)` | layout: `block` | max-w: `none` | padX: `0px / 0px`

## 6. Motion, Keyframes & Scroll Choreography
### CSS @keyframes
- `@keyframes burn`: 100% { left: 110%; }
- `@keyframes pop`: 0% { opacity: 0; transform: scale(0.94); }
- `@keyframes rise`: 0% { opacity: 0; transform: translateY(28px); }
- `@keyframes fade`: 0% { opacity: 0; }
- `@keyframes slide-in`: 0% { opacity: 0; translate: 24px; }
### Active Running Animations (WAAPI)
- `rise` on `span` — duration: 900ms, easing: linear, iterations: 1, delay: 0ms
- `rise` on `span` — duration: 900ms, easing: linear, iterations: 1, delay: 80ms
- `rise` on `ul.hero-meta.hero-meta-top` — duration: 900ms, easing: linear, iterations: 1, delay: 200ms
- `fade` on `div.hero-portrait.is-webgl` — duration: 1000ms, easing: linear, iterations: 1, delay: 0ms
- `slide-in` on `div.hud` — duration: 900ms, easing: linear, iterations: 1, delay: 0ms
- `slide-in` on `a.hud.hud-link` — duration: 900ms, easing: linear, iterations: 1, delay: 100ms
- `slide-in` on `div.hud` — duration: 900ms, easing: linear, iterations: 1, delay: 200ms
- `fade` on `div.hero-bar` — duration: 1000ms, easing: linear, iterations: 1, delay: 400ms
- `coverflow` on `li.gallery-item` — duration: 100%ms, easing: linear, iterations: 1, delay: 0ms
- `coverflow` on `li.gallery-item` — duration: 100%ms, easing: linear, iterations: 1, delay: 0ms
- `coverflow` on `li.gallery-item` — duration: 100%ms, easing: linear, iterations: 1, delay: 0ms
- `coverflow` on `li.gallery-item` — duration: 100%ms, easing: linear, iterations: 1, delay: 0ms
### Scroll Checkpoints (Color Shifts & Sticky Triggers)
- **0%** (y=0px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=22
- **10%** (y=809px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=13
- **20%** (y=1617px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=13
- **30%** (y=2426px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=13
- **40%** (y=3234px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=31
- **50%** (y=4043px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=17
- **60%** (y=4852px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=20
- **70%** (y=5660px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=17
- **80%** (y=6469px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=14
- **90%** (y=7277px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=15
- **100%** (y=8086px): bg=`rgb(238, 243, 244)`, color=`rgb(11, 16, 38)`, activeAnims=19

## 7. Hover Micro-Interactions
- No computed hover diffs captured on sampled elements.

## 8. Key Screenshots
- Desktop (5 key frames): view_00.png, view_02.png, view_05.png, view_08.png, view_10.png
- Mobile (390x844): mobile_01.png, mobile_02.png