# CLAUDE.md - TinkerPad Alpha

## Project
TinkerPad Alpha is a local-first Markdown and text editor.
Not a VS Code replacement. Focused writing and text workbench.
Location: Q:\MTW\TinkerPad Alpha

## Ecosystem Role
TinkerPad Alpha is the editor and IDE for the TinkerCode language (Q:\MTW\TinkerCode). Markdown and text editing is the foundation; TinkerCode support arrives along the existing roadmap: Phase 2 run_file plus the output panel run .tkr programs, the Phase 4 language server provides TinkerCode syntax and diagnostics, and the Phase 5 AI panel hosts TinkerPal (TinkerCode's resident AI agent). It remains a focused writing and code workbench, not a general-purpose VS Code replacement. The phase-gated items under "What NOT to Build" are deferred, not forbidden, and their purpose is TinkerCode. Confirmed 2026-06-06.

## Stack (locked, do not change without explicit approval)
- Tauri v2
- Svelte + Vite (NOT SvelteKit, NOT React, NOT Electron)
- TypeScript
- CodeMirror 6
- markdown-it
- Bun as runtime and package manager (NOT npm, NOT pnpm, NOT yarn)

## Commands
bun install          install dependencies
bun run dev          start Vite dev server
bunx tauri dev       start Tauri dev app
bun run build        production build
bunx tauri           run Tauri CLI

## File Safety Rules (non-negotiable)
- Never overwrite a file unless user explicitly saves
- Never modify files on open
- Never auto-format files
- Always confirm before delete
- Validate all paths in Tauri commands before any write or delete

## Architecture Rules
- Keep components small and single-purpose
- All file I/O through Tauri commands only, never direct from frontend
- All state in Svelte stores under src/lib/stores/
- Editor logic in src/lib/editor/
- Types in src/lib/types/app.ts

## Workspaces
- Fully user-managed, no defaults hardcoded anywhere
- Persisted to APPDATA via Tauri command as JSON
- Config path: %APPDATA%\TinkerPad\workspaces.json
- On first launch the workspace list is empty
- Empty state prompt: No workspaces yet. Add one in Settings.
- User adds workspaces via Settings panel using a name and folder path picker
- Portable across any machine without code changes

## Keyboard Shortcuts

### Phase 1 (implemented)
Ctrl+S              Save
Ctrl+Shift+S        Save All
Ctrl+W              Close Tab
Ctrl+F              Search in File
Ctrl+H              Replace in File
Ctrl+\              Toggle Preview Mode
Ctrl+Shift+F        Focus Mode
Ctrl+Shift+W        Switch Workspace
Ctrl+,              Open Settings

### Phase 2 (to implement)
Ctrl+N              New File
Ctrl+O              Open Folder
Ctrl+Tab            Next Tab
Ctrl+P              Command Palette
Ctrl+Shift+A        Save As
Ctrl+Shift+R        Run File
Ctrl+`              Toggle Output Panel

## Tauri Commands

### Phase 1 (implemented)
open_folder_dialog    open native folder picker
read_directory        recursive directory read returning FileNode tree
read_file             read file content as string
write_file            write content to existing validated path
save_file             safe save with dirty flag clear
get_recent_folders    read recent folders list from APPDATA
set_recent_folders    write recent folders list to APPDATA
load_workspaces       read workspaces from APPDATA
save_workspaces       write workspaces to APPDATA

### Phase 2 (to implement)
save_file_as          save to any path, no extension restriction
run_file              shell out and capture stdout and stderr
export_html           render markdown to standalone HTML file
load_settings         load app settings from APPDATA
save_settings         save app settings to APPDATA
create_file           create new empty file
create_folder         create new folder
rename_path           rename file or folder
delete_path           delete file or folder with validation

## Components
src/lib/components/
  AppShell.svelte         three-zone layout, keyboard shortcuts, overlays
  FileTree.svelte         folder open, recursive file tree, recent folders
  EditorTabs.svelte       tab bar, dirty indicator, close button
  EditorPane.svelte       CodeMirror 6 editor, mode-aware layout
  MarkdownPreview.svelte  markdown-it live preview, inert in split mode
  StatusBar.svelte        file info, mode toggle, save confirmation
  HelperPanel.svelte      stats and outline panel (Phase 2: wire stats)
  CommandPalette.svelte   (Phase 2: wire commands)
  WorkspaceSwitcher.svelte workspace picker modal
  WorkspaceSettings.svelte add, rename, remove workspaces
  WelcomePane.svelte      empty state with shortcut reference card

### Phase 2 new components
  OutputPanel.svelte      stdout, stderr, exit code from code runner
  ContextMenu.svelte      right-click menu for file tree

## Known Issues
See KNOWN_ISSUES.md for full list.
KI-001  Split mode focus: workaround is preview left, editor right. Do not revert.
KI-002  CommandPalette is a stub. Fix in Phase 2.
KI-003  HelperPanel stats are stubs. Fix in Phase 2.
KI-004  Ctrl+N, Ctrl+O, Ctrl+Tab, Ctrl+P not wired. Fix in Phase 2.
KI-005  searchOpen store unused. Remove or wire in Phase 2.

## What NOT to Build
- No hardcoded folder paths
- No cloud sync
- No login or auth
- No AI panel (Phase 5 only)
- No database unless explicitly approved
- No plugin system
- No SvelteKit routing
- No embedded terminal (Phase 3)
- No language server (Phase 4)

## Session Rules
- Read this file plus docs/TECHNICAL.md, docs/CODEX_TASKS.md, and KNOWN_ISSUES.md before starting any work
- Phase 2 work: also read docs/PHASE2_BUILD_PACKET.md
- Complete and verify each task before starting the next
- After each task: list files changed, explain what changed, give run/test instructions
- Zero type errors required before marking any task done
- Stack is locked. Do not change framework, runtime, or package manager without explicit approval

## Phase 3
Build packet: docs/PHASE3_BUILD_PACKET.md
Read at the start of any Phase 3 session alongside KNOWN_ISSUES.md and docs/TECHNICAL.md.
