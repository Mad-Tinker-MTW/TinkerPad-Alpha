# TinkerPad File Writer
# Writes all src, docs, and CLAUDE.md
# Run from Q:\MTW\TinkerPad Alpha

$ErrorActionPreference = "Stop"
$ROOT = "Q:\MTW\TinkerPad Alpha"

Set-Location $ROOT

Write-Host ""
Write-Host "=== TinkerPad File Writer ===" -ForegroundColor Cyan
Write-Host ""

# --- Create all directories first, no deletions ---
Write-Host "Creating directories..." -ForegroundColor Yellow

New-Item -ItemType Directory -Path "$ROOT\src\lib\components" -Force | Out-Null
New-Item -ItemType Directory -Path "$ROOT\src\lib\editor" -Force | Out-Null
New-Item -ItemType Directory -Path "$ROOT\src\lib\stores" -Force | Out-Null
New-Item -ItemType Directory -Path "$ROOT\src\lib\utils" -Force | Out-Null
New-Item -ItemType Directory -Path "$ROOT\src\lib\types" -Force | Out-Null
New-Item -ItemType Directory -Path "$ROOT\docs" -Force | Out-Null

Write-Host "  Done." -ForegroundColor Green

# --- src files ---
Write-Host "Writing src files..." -ForegroundColor Yellow

Set-Content -Path "$ROOT\src\app.css" -Value @"
:root {
  --bg-base: #111213;
  --bg-panel: #1a1b1c;
  --bg-hover: #222324;
  --border: #2a2b2c;
  --text-primary: #e8e8e8;
  --text-secondary: #888;
  --text-muted: #555;
  --accent: #c0392b;
  --accent-soft: #922b21;
  --tab-active: #1f2021;
  --status-bg: #0e0f10;
  font-family: 'Consolas', 'Cascadia Code', monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg-base);
  color: var(--text-primary);
  height: 100vh;
  overflow: hidden;
}
"@

Set-Content -Path "$ROOT\src\main.ts" -Value @"
import './app.css'
import App from './App.svelte'

const app = new App({ target: document.getElementById('app')! })
export default app
"@

Set-Content -Path "$ROOT\src\App.svelte" -Value @"
<script lang="ts">
  import AppShell from './lib/components/AppShell.svelte'
</script>

<AppShell />
"@

Set-Content -Path "$ROOT\src\lib\types\app.ts" -Value @"
export type EditorMode = 'raw' | 'split' | 'preview' | 'focus'

export interface FileTab {
  id: string
  path: string
  name: string
  content: string
  savedContent: string
  dirty: boolean
  language: string
}

export interface FileNode {
  name: string
  path: string
  isDir: boolean
  children?: FileNode[]
  expanded?: boolean
}

// Workspaces are fully user-managed.
// No defaults are hardcoded. Persisted to APPDATA via Tauri command.
export interface Workspace {
  id: string
  name: string
  path: string
  pinned: boolean
}

export interface AppSettings {
  theme: 'dark'
  fontSize: number
  lineNumbers: boolean
  wordWrap: boolean
  autosave: boolean
  defaultMode: EditorMode
}
"@

Set-Content -Path "$ROOT\src\lib\stores\workspaceStore.ts" -Value @"
import { writable } from 'svelte/store'
import type { FileNode, Workspace } from '../types/app'

export const currentFolder = writable<string | null>(null)
export const fileTree = writable<FileNode[]>([])
export const workspaces = writable<Workspace[]>([])
export const activeWorkspace = writable<Workspace | null>(null)
export const recentFolders = writable<string[]>([])
"@

Set-Content -Path "$ROOT\src\lib\stores\fileStore.ts" -Value @"
import { writable, derived } from 'svelte/store'
import type { FileTab } from '../types/app'

export const openTabs = writable<FileTab[]>([])
export const activeTabId = writable<string | null>(null)

export const activeTab = derived(
  [openTabs, activeTabId],
  ([$openTabs, $activeTabId]) => $openTabs.find(t => t.id === $activeTabId) ?? null
)

export const hasUnsavedChanges = derived(
  openTabs,
  $tabs => $tabs.some(t => t.dirty)
)
"@

Set-Content -Path "$ROOT\src\lib\stores\uiStore.ts" -Value @"
import { writable } from 'svelte/store'
import type { EditorMode } from '../types/app'

export const editorMode = writable<EditorMode>('split')
export const sidebarOpen = writable<boolean>(true)
export const rightPanelOpen = writable<boolean>(true)
export const searchOpen = writable<boolean>(false)
export const commandPaletteOpen = writable<boolean>(false)
export const workspaceSwitcherOpen = writable<boolean>(false)
export const settingsOpen = writable<boolean>(false)
"@

Set-Content -Path "$ROOT\src\lib\stores\settingsStore.ts" -Value @"
import { writable } from 'svelte/store'
import type { AppSettings } from '../types/app'

export const settings = writable<AppSettings>({
  theme: 'dark',
  fontSize: 14,
  lineNumbers: true,
  wordWrap: true,
  autosave: false,
  defaultMode: 'split'
})
"@

Set-Content -Path "$ROOT\src\lib\utils\fileTypes.ts" -Value @"
export const SUPPORTED_EXTENSIONS = [
  '.md', '.txt', '.json', '.csv', '.log',
  '.yaml', '.yml', '.toml', '.ini',
  '.html', '.css', '.js', '.ts',
  '.py', '.cpp', '.c', '.h', '.hpp',
  '.rs', '.java'
]

export const MARKDOWN_EXTENSIONS = ['.md']

export function getLanguage(filename: string): string {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase()
  const map: Record<string, string> = {
    '.md': 'markdown', '.json': 'json',
    '.js': 'javascript', '.ts': 'typescript',
    '.py': 'python', '.rs': 'rust',
    '.html': 'html', '.css': 'css',
    '.cpp': 'cpp', '.c': 'c', '.h': 'cpp',
  }
  return map[ext] ?? 'text'
}

export function isSupported(filename: string): boolean {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase()
  return SUPPORTED_EXTENSIONS.includes(ext)
}

export function isMarkdown(filename: string): boolean {
  return filename.toLowerCase().endsWith('.md')
}
"@

Set-Content -Path "$ROOT\src\lib\utils\textStats.ts" -Value @"
export function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

export function getLineCount(text: string): number {
  return text.split('\n').length
}

export function getCharCount(text: string): number {
  return text.length
}
"@

Set-Content -Path "$ROOT\src\lib\utils\paths.ts" -Value @"
export function getFileName(path: string): string {
  return path.replace(/\\/g, '/').split('/').pop() ?? path
}

export function getExtension(filename: string): string {
  const i = filename.lastIndexOf('.')
  return i >= 0 ? filename.slice(i) : ''
}
"@

Set-Content -Path "$ROOT\src\lib\utils\markdown.ts" -Value "// markdown-it render utility - wired in Task 4"
Set-Content -Path "$ROOT\src\lib\editor\codemirror.ts" -Value "// CodeMirror 6 instance setup - Task 3"
Set-Content -Path "$ROOT\src\lib\editor\languageExtensions.ts" -Value "// Language extensions for CodeMirror - Task 3"
Set-Content -Path "$ROOT\src\lib\editor\keybindings.ts" -Value "// Keybindings - Task 3"

Set-Content -Path "$ROOT\src\lib\editor\markdownSnippets.ts" -Value @"
export const SNIPPETS: Record<string, string> = {
  '/todo': '- [ ] ',
  '/table': '| Column 1 | Column 2 | Column 3 |\n|---|---|---|\n| Value | Value | Value |',
  '/code': '` + '``' + `text\n\n` + '``' + `\`',
  '/link': '[Label](url)',
  '/img': '![Alt](image-url)',
  '/readme': '# Project Name\n\n## Purpose\n\n## Features\n\n## Setup\n\n## Usage\n\n## Notes',
  '/uat': '# Assignment Title\n\n## Overview\n\n## Requirements\n\n## Steps Completed\n\n## Screenshots\n\n## Challenges\n\n## Final Notes',
  '/json': '{\n  \n}'
}
"@

# --- Svelte component stubs ---
$components = @(
    "AppShell",
    "FileTree",
    "EditorTabs",
    "EditorPane",
    "MarkdownPreview",
    "StatusBar",
    "CommandPalette",
    "HelperPanel",
    "WorkspaceSwitcher",
    "WorkspaceSettings"
)

foreach ($c in $components) {
    $lower = $c.ToLower()
    Set-Content -Path "$ROOT\src\lib\components\$c.svelte" -Value @"
<script lang="ts">
  // $c - stub, wired in Task 2
</script>

<div class="$lower">
  <span>$c placeholder</span>
</div>

<style>
  .$lower {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
    font-size: 12px;
  }
</style>
"@
}

Write-Host "  src files done." -ForegroundColor Green

# --- docs ---
Write-Host "Writing docs..." -ForegroundColor Yellow

Set-Content -Path "$ROOT\docs\PROJECT_BRIEF.md" -Value @"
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
"@

Set-Content -Path "$ROOT\docs\MVP_SCOPE.md" -Value @"
# MVP Scope

## Must Have
1. Open a folder
2. File tree in left sidebar
3. User-managed named workspace switcher
4. Open supported files in tabs
5. Edit with CodeMirror 6
6. Save safely
7. Unsaved file indicator
8. Markdown split preview
9. Raw / Split / Preview / Focus modes
10. Search and replace in current file
11. Status bar: path, type, line/col, word count
12. Dark theme
13. Markdown snippet autocomplete
14. Settings panel with workspace management (add, rename, remove)

## Nice to Have
- Word/char/line count panel
- JSON prettify/minify
- Auto-close brackets
- Auto-continue lists
- Checkbox toggle
"@

Set-Content -Path "$ROOT\docs\ARCHITECTURE.md" -Value @"
# Architecture

## Zones
Left: Workspace switcher + file tree + recent folders
Center: Editor tabs + active editor
Right: Markdown preview / outline / helpers
Bottom: Status bar

## State
All state lives in Svelte stores under src/lib/stores/

## Workspace Persistence
Workspaces are saved to APPDATA via a Tauri command.
Config file: %APPDATA%\TinkerPad\workspaces.json
No hardcoded paths anywhere in the codebase.
On first launch the workspace list is empty. User adds workspaces via Settings.

## File Commands
All file I/O goes through Tauri commands in src-tauri/src/commands.rs
Frontend never touches the filesystem directly.

## Editor
CodeMirror 6 instance managed in src/lib/editor/codemirror.ts
Extensions in src/lib/editor/languageExtensions.ts
Keybindings in src/lib/editor/keybindings.ts
"@

Set-Content -Path "$ROOT\docs\FILE_SAFETY.md" -Value @"
# File Safety Rules

1. Never overwrite a file unless the user explicitly saves.
2. Show unsaved indicator when content changes.
3. Confirm before closing unsaved tabs.
4. Confirm before deleting files or folders.
5. Do not auto-format files on open.
6. Do not modify files just by opening them.
7. Do not assume Markdown can be reformatted safely.
8. Validate all paths in Tauri commands before any write or delete.
"@

Set-Content -Path "$ROOT\docs\DECISIONS.md" -Value @"
# Decisions

## Stack
- Svelte + Vite, NOT SvelteKit. Single-window desktop app has no use for SSR or routing.
- Tauri v2, NOT Electron. Lighter, Rust backend, better Windows file access.
- CodeMirror 6, NOT Monaco. Lighter, more extensible for this scope.
- markdown-it for MVP. Possible remark/rehype upgrade in Phase 2.
- Bun as runtime and package manager. Consistent with MTW dev environment.

## Workspaces
Fully user-managed. No hardcoded paths. Portable across machines.
Persisted to APPDATA via Tauri command as JSON.
User adds workspaces via Settings panel (name + folder path picker).
Empty on first launch with a prompt to add the first workspace.

## Keyboard Shortcuts
Ctrl+S          Save
Ctrl+Shift+S    Save All
Ctrl+O          Open Folder
Ctrl+N          New File
Ctrl+W          Close Tab
Ctrl+Tab        Next Tab
Ctrl+F          Search in File
Ctrl+H          Replace in File
Ctrl+\          Toggle Preview Mode
Ctrl+Shift+F    Focus Mode
Ctrl+`          Toggle Sidebar
Ctrl+Shift+W    Switch Workspace
Ctrl+,          Open Settings
"@

Set-Content -Path "$ROOT\docs\CODEX_TASKS.md" -Value @"
# Codex Tasks

## Task 1: Scaffold (DONE)
## Task 2: Base UI Components
## Task 3: CodeMirror 6 Editor
## Task 4: Markdown Preview
## Task 5: File Tree and Folder Open
## Task 6: Save Behavior
## Task 7: Search Current File
## Task 8: Markdown Snippets
## Task 9: Workspace Settings Panel (add, rename, remove workspaces)
"@

Write-Host "  docs done." -ForegroundColor Green

# --- CLAUDE.md ---
Write-Host "Writing CLAUDE.md..." -ForegroundColor Yellow

Set-Content -Path "$ROOT\CLAUDE.md" -Value @"
# CLAUDE.md - TinkerPad Alpha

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
bun run tauri dev    start Tauri dev app
bun run build        production build
bunx tauri           run Tauri CLI

## Workspaces (critical)
- Workspaces are fully user-managed. No defaults are hardcoded anywhere.
- Persisted to APPDATA via Tauri command as JSON.
- Config path: %APPDATA%\TinkerPad\workspaces.json
- On first launch the workspace list is empty.
- Show empty state: No workspaces yet. Add one in Settings.
- User adds workspaces via Settings panel using a name and a folder path picker.
- Portable across any machine without code changes.

## File Safety Rules (non-negotiable)
- Never overwrite a file unless user explicitly saves
- Never modify files on open
- Never auto-format files
- Always confirm before delete
- Validate all paths in Tauri commands before any write or delete

## Keyboard Shortcuts (implement these exactly, do not invent others)
Ctrl+S          Save
Ctrl+Shift+S    Save All
Ctrl+O          Open Folder
Ctrl+N          New File
Ctrl+W          Close Tab
Ctrl+Tab        Next Tab
Ctrl+F          Search in File
Ctrl+H          Replace in File
Ctrl+\          Toggle Preview Mode
Ctrl+Shift+F    Focus Mode
Ctrl+`          Toggle Sidebar
Ctrl+Shift+W    Switch Workspace
Ctrl+,          Open Settings

## Architecture Rules
- Keep components small and single-purpose
- All file I/O through Tauri commands only, never direct from frontend
- All state in Svelte stores under src/lib/stores/
- Editor logic in src/lib/editor/
- Types in src/lib/types/app.ts

## What NOT to build
- No hardcoded folder paths
- No cloud sync
- No login or auth
- No AI panel (Phase 5 only)
- No database unless explicitly approved
- No plugin system in MVP
- No SvelteKit routing

## Build Order
Follow docs/CODEX_TASKS.md. Complete and verify each task before starting the next.
After each task: list files changed, explain what changed, give run/test instructions.
"@

Write-Host "  CLAUDE.md done." -ForegroundColor Green

Write-Host ""
Write-Host "=== Complete ===" -ForegroundColor Green
Write-Host ""
Write-Host "Verify:" -ForegroundColor Yellow
Write-Host "  dir src\lib"
Write-Host "  dir docs"
Write-Host "  Test-Path CLAUDE.md"
Write-Host ""
Write-Host "Then open Claude Code here and run:" -ForegroundColor Yellow
Write-Host "  Read CLAUDE.md and docs/CODEX_TASKS.md, then complete Task 2."
Write-Host ""
