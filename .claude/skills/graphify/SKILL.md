---
name: graphify
description: Build or query the local Graphify knowledge graph for this repository when explicitly requested.
---

# Graphify project adapter

Before doing anything, read the full project skill at `.agent/skills/graphify/SKILL.md` and follow it, including its applicable reference documents. That source contains the complete workflow; this adapter exists so Claude Code can discover it without duplicating its bundled files.

Do not install the Graphify CLI, scan the repository, create `graphify-out/`, start a watcher/MCP server, or add hooks unless the user asks for that action. Respect the source skill's corpus-size check, `.gitignore`, privacy, and cost rules.
