# TinkerPad Project Brief

## Identity
Local-first Markdown and text editor. Not a VS Code replacement.
Typora-style clean writing + Notepad++-style raw power + VS Code-lite helpers.

## Target User
Technical tinkerer working across multiple local drives and machines.
No hardcoded paths. User manages their own workspaces via Settings.

## Stack (locked)
- Tauri v2
- Svelte + Vite (not SvelteKit)
- TypeScript
- CodeMirror 6
- markdown-it
- Bun as runtime and package manager

## Workspaces
Fully user-managed. No defaults. Persisted to APPDATA via Tauri.
User adds named workspaces (name + folder path) through the Settings panel.
Works on any machine without code changes.
