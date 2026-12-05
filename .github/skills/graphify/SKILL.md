---
name: graphify
description: Build or query a local knowledge graph for this codebase when the user explicitly asks for Graphify or a repository graph.
---

# Graphify for Copilot

Upstream project: https://github.com/Graphify-Labs/graphify

Use this skill only when the user asks to build, update, or query a Graphify knowledge graph. The upstream project documents Claude Code support; this Copilot adapter is not an official integration.

1. Check whether the `graphify` command is already installed. Do not install Python packages or other dependencies automatically. If it is missing, explain the prerequisite and ask before installing anything.
2. Use only the path and scope the user requested. Before a full-repository scan, count supported files; if there are more than 200 files or about 2 million words, show the largest subdirectories and ask which scope to analyze.
3. Respect `.gitignore` and avoid secrets, local environment files, dependency folders, generated output, and private user data.
4. Run Graphify only after the user requested it, and report which outputs it created. Do not add a Git hook, watcher, background process, or MCP server unless separately requested.
5. If Graphify's Claude-only semantic extraction or agent workflow is unavailable, state that limitation and use only supported deterministic functionality; do not claim a complete graph.
