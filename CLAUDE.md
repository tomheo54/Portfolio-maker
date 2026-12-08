# Claude Code Project Guide

This file is the Claude Code entry point for this repository. The shared project rules live in [AGENTS.md](AGENTS.md); follow those first, then consult the progress and handover documents before project work:

1. `Rule/07_master_task_checklist.md`
2. `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md`
3. `Rule/10_live_progress_upgrade.md` when work touches the template redesign

## Repository skills available to Claude Code

The project already vendors the full skill bundles for other agent hosts. Claude Code adapters in `.claude/skills/` expose the requested skills without copying their large references/data trees:

- `/graphify` — `.agent/skills/graphify/SKILL.md` (local codebase knowledge graph; does not install its CLI or build a graph unless requested).
- `/ponytail` — `.agent/skills/ponytail/SKILL.md` (minimal-change workflow; optional session mode).
- `/ui-ux-pro-max` — `.agent/skills/ui-ux-pro-max/SKILL.md` (UI/UX research and design checks; invoke for visual work).
- `/using-superpowers` — `.github/skills/using-superpowers/SKILL.md` (Superpowers workflow entry point).
- `/using-agent-skills` — `.github/skills/using-agent-skills/SKILL.md` (Addy Osmani engineering skill catalog under `.github/skills/`).

When a Claude Code adapter is invoked, read its linked source skill in full and follow any referenced local material it requires. These local source directories are authoritative; do not download another copy or overwrite them. Use only skills relevant to the task, and do not let a skill override the user's request, AGENTS.md, security constraints, or project-specific handover instructions.

## Project-specific safety

- Preserve dirty worktree changes. Never reset, clean, or revert user work.
- Do not stop/restart ports `3000`, `3220`, or `3222`; do not run a build that writes into the active `.next` directory.
- Never commit, push, merge, or deploy unless explicitly asked.
- Follow current ownership/scope limits before editing. For the Giai đoạn 14 template redesign, the product-code boundary is `src/engine/**/*`, `src/templates/**/*`, `src/components/visual-primitives/**/*`, and coordinated tests under `tests/**/*`.
- Preserve `#hero`, `#about`, `#projects`, `#contact`, existing `data-testid` selectors, reduced-motion behavior, and public/ZIP exclusions for AI-tool inventory and intro video.
