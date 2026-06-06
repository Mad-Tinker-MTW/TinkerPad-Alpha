# TinkerPad Alpha

The local-first editor and IDE for the TinkerCode language. A focused Markdown and text workbench (Typora-style clean writing plus Notepad++ raw power plus VS Code-lite helpers), not a general-purpose polyglot VS Code replacement.

Part of the TinkerCode platform ecosystem. Mad Tinker's Workshop / 4Kings Enterprises.

## Role in the ecosystem

TinkerPad Alpha is where you write and run TinkerCode (`.tkr`) programs. Markdown and text editing is the foundation it is built on; TinkerCode support arrives along the phase roadmap:

- Phase 2: run files (`run_file`) and an output panel, so a `.tkr` program runs from the editor
- Phase 4: a language server for TinkerCode syntax and diagnostics
- Phase 5: an AI panel that hosts TinkerPal, TinkerCode's resident AI agent

It stays a focused writing and code workbench, not a VS Code replacement.

## Stack (locked)

- Tauri v2
- Svelte + Vite (not SvelteKit)
- TypeScript
- CodeMirror 6
- markdown-it
- Bun as runtime and package manager (never npm)

## Run

```
bun install
bun run dev          # Vite dev server
bunx tauri dev       # Tauri desktop app
bun run build        # production build
```

## Status

Phase 1 complete: core editor, file tree, tabs, workspaces, keyboard shortcuts. Phases 2 and 3 planned. See docs/PROJECT_BRIEF.md, docs/TECHNICAL.md, and KNOWN_ISSUES.md.
