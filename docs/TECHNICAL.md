# TinkerPad Alpha — Technical Reference

*For future Claude Code sessions. Generated 2026-05-30.*

---

## Stack Versions

### Frontend (`package.json`)

| Package | Version |
|---|---|
| svelte | ^5.55.5 |
| vite | ^8.0.12 |
| typescript | ~6.0.2 |
| codemirror | ^6.0.2 |
| markdown-it | ^14.2.0 |
| @tauri-apps/api | ^2.11.0 |
| @tauri-apps/cli | ^2.11.2 |
| @codemirror/lang-markdown | ^6.5.0 |
| @codemirror/theme-one-dark | ^6.1.3 |

Runtime/package manager: **Bun**. Never use npm, pnpm, or yarn.

### Backend (`src-tauri/Cargo.toml`)

| Crate | Version |
|---|---|
| tauri | 2.11.2 |
| tauri-build | 2.6.2 |
| tauri-plugin-dialog | 2 |
| tauri-plugin-log | 2 |
| serde | 1.0 |
| serde_json | 1.0 |

Rust edition: 2021, minimum rust-version: 1.77.2

---

## Folder Structure

```
TinkerPad Alpha/
├── src/
│   ├── App.svelte              root component — loads stores on mount
│   ├── app.css                 CSS variables and global resets
│   ├── main.ts                 Vite entry point
│   └── lib/
│       ├── api/
│       │   └── tauri.ts        all invoke() wrappers for Tauri commands
│       ├── components/
│       │   ├── AppShell.svelte     layout, global keyboard handler
│       │   ├── CommandPalette.svelte   overlay, filtered command list, keyboard nav
│       │   ├── EditorPane.svelte       CodeMirror host, tab sync
│       │   ├── EditorTabs.svelte       tab bar
│       │   ├── FileTree.svelte         sidebar file tree
│       │   ├── HelperPanel.svelte      right info panel (stats stub)
│       │   ├── MarkdownPreview.svelte  markdown-it renderer
│       │   ├── StatusBar.svelte        bottom bar
│       │   ├── WelcomePane.svelte      shown when no tabs are open
│       │   ├── WorkspaceSettings.svelte  add/rename/remove workspaces
│       │   └── WorkspaceSwitcher.svelte  switch active workspace
│       ├── editor/
│       │   ├── codemirror.ts       createEditor(), EditorHandle type
│       │   ├── keybindings.ts      reserved for CM-specific keybindings
│       │   ├── languageExtensions.ts   maps file extension → CM language
│       │   └── markdownSnippets.ts     Ctrl+M snippet expansion
│       ├── stores/
│       │   ├── fileStore.ts        open tabs, active tab, save logic
│       │   ├── settingsStore.ts    app settings (not persisted yet)
│       │   ├── uiStore.ts          editor mode, panel visibility
│       │   └── workspaceStore.ts   workspaces, file tree, recent folders
│       ├── types/
│       │   └── app.ts              all shared TypeScript types
│       └── utils/
│           ├── fileTypes.ts        isMarkdown(), language detection
│           ├── markdown.ts         renderMarkdown() via markdown-it
│           ├── paths.ts            path helpers
│           └── textStats.ts        word/char/line counting (not wired to UI)
├── src-tauri/
│   ├── Cargo.toml
│   ├── src/
│   │   ├── commands.rs         all #[tauri::command] implementations
│   │   ├── lib.rs              Tauri builder, registers all commands
│   │   └── main.rs             binary entry
│   └── tauri.conf.json
├── docs/                       project documentation
├── CLAUDE.md                   Claude Code project instructions
├── KNOWN_ISSUES.md             known open issues and workarounds
├── package.json
└── bun.lock
```

---

## Tauri Commands

All defined in `src-tauri/src/commands.rs`. Registered in `src-tauri/src/lib.rs`.
Frontend wrappers in `src/lib/api/tauri.ts`.

### `open_folder_dialog`
Opens native OS folder picker via `tauri-plugin-dialog`.  
Returns `Option<String>` — the selected folder path, or `null` if cancelled.

### `read_directory(path: String)`
Recursively reads a directory. Skips hidden entries (names starting with `.`).
Only includes files with supported extensions (md, txt, json, csv, log, yaml,
yml, toml, ini, html, css, js, ts, py, cpp, c, h, hpp, rs, java).
Returns `Vec<FileNode>` sorted dirs-first, then files, case-insensitive.

### `read_file(path: String)`
Reads file content as a UTF-8 string. Validates that the file exists and has a
supported extension. Returns `String`.

### `save_file(path: String, content: String)`
Writes `content` to an existing file. Validates existence and extension. Will
not create new files — file must already exist on disk.

### `get_recent_folders`
Reads `%APPDATA%\TinkerPad\recent_folders.json`. Returns `Vec<String>` (empty
on first launch).

### `set_recent_folders(folders: Vec<String>)`
Writes up to 10 folder paths to `%APPDATA%\TinkerPad\recent_folders.json`.
Creates the directory if needed.

### `load_workspaces`
Reads `%APPDATA%\TinkerPad\workspaces.json`. Returns `Vec<Workspace>` (empty
on first launch).

### `save_workspaces(workspaces: Vec<Workspace>)`
Persists the workspace list to `%APPDATA%\TinkerPad\workspaces.json`.

### `export_html(default_name: String, html: String)`
Opens a native save dialog defaulting to `default_name` (`.html` filter).
Writes the self-contained HTML string to the chosen path. Returns the path or
`null` if cancelled. HTML is generated on the frontend via `buildHtmlDocument()`
in `src/lib/utils/htmlExport.ts`.

### `save_file_as(default_name: String, content: String)`
Opens a native save dialog with `default_name` pre-filled and a full set of
file type filters. No extension validation — any path the user chooses is
accepted. Writes `content` to the chosen path. Returns `Option<String>` —
the absolute path, or `null` if the user cancelled.

### `load_settings`
Reads `%APPDATA%\TinkerPad\settings.json`. Returns `AppSettings` (defaults on
first launch or parse error).

### `save_settings(settings: AppSettings)`
Persists app settings to `%APPDATA%\TinkerPad\settings.json`.

---

## Svelte Stores

### `src/lib/stores/fileStore.ts`

```ts
openTabs:          FileTab[]           // all open tabs
activeTabId:       string | null       // ID of focused tab
activeTab:         FileTab | null      // derived from above two
hasUnsavedChanges: boolean             // derived — any tab dirty
saveError:         string | null       // last save error message
saveConfirm:       boolean             // true for 2s after a successful save
```

Functions: `saveTab(id)`, `saveAllTabs()`

### `src/lib/stores/uiStore.ts`

```ts
editorMode:           EditorMode    // 'raw' | 'split' | 'preview' | 'focus', default 'split'
sidebarOpen:          boolean       // default true
rightPanelOpen:       boolean       // default true
commandPaletteOpen:   boolean
workspaceSwitcherOpen: boolean
settingsOpen:         boolean
```

### `src/lib/stores/workspaceStore.ts`

```ts
currentFolder:   string | null    // folder currently loaded in file tree
fileTree:        FileNode[]       // tree from last read_directory call
workspaces:      Workspace[]      // all saved workspaces
activeWorkspace: Workspace | null // currently selected workspace
recentFolders:   string[]         // last 10 opened folders
treeError:       string | null
treeLoading:     boolean
```

Functions: `openFolder(path)`, `addRecentFolder(path)`, `loadRecentFolders()`,
`loadWorkspaces()`, `persistWorkspaces()`

### `src/lib/stores/settingsStore.ts`

```ts
settings: AppSettings = {
  theme: 'dark',
  fontSize: 14,
  lineNumbers: true,
  wordWrap: true,
  autosave: false,
  defaultMode: 'split',
  fontFamily: 'Consolas',
  lineHeight: '1.6'
}
```

Persisted to `%APPDATA%\TinkerPad\settings.json` via `load_settings` / `save_settings` Tauri commands.
`loadSettings()` is called on startup in `App.svelte`.

---

## TypeScript Types (`src/lib/types/app.ts`)

```ts
type EditorMode = 'raw' | 'split' | 'preview' | 'focus'

interface FileTab {
  id: string
  path: string
  name: string
  content: string       // current in-editor content
  savedContent: string  // content at last save (dirty = content !== savedContent)
  dirty: boolean
  language: string      // file extension, used to pick CM language
}

interface FileNode {
  name: string
  path: string
  isDir: boolean
  children?: FileNode[]
  expanded?: boolean
}

interface Workspace {
  id: string
  name: string
  path: string
  pinned: boolean
}

interface AppSettings {
  theme: 'dark'
  fontSize: number
  lineNumbers: boolean
  wordWrap: boolean
  autosave: boolean
  defaultMode: EditorMode
  fontFamily: string
  lineHeight: string
}
```

---

## CSS Variables (`src/app.css`)

```css
--bg-base:      #111213   /* editor background, main canvas */
--bg-panel:     #1a1b1c   /* sidebar, preview, panels */
--bg-hover:     #222324   /* hover state */
--border:       #2a2b2c   /* all borders */
--text-primary: #e8e8e8   /* main text */
--text-secondary: #888    /* labels, secondary info */
--text-muted:   #555      /* placeholders, hints */
--accent:       #c0392b   /* active tab border, cursor, links */
--accent-soft:  #922b21   /* softer accent for hover states */
--tab-active:   #1f2021   /* active tab background */
--status-bg:    #0e0f10   /* status bar (slightly darker than base) */
```

Font: `'Consolas', 'Cascadia Code', monospace` throughout.

---

## Keyboard Shortcuts (as implemented)

Handled in `AppShell.svelte` `onMount` keydown listener:

| Shortcut      | Action                          | Implemented |
|---------------|----------------------------------|-------------|
| Ctrl+S        | Save active tab                  | Yes         |
| Ctrl+Shift+S  | Save all dirty tabs              | Yes         |
| Ctrl+,        | Open Settings panel              | Yes         |
| Ctrl+Shift+W  | Open Workspace Switcher          | Yes         |
| Ctrl+P        | Open Command Palette             | Yes (stub)  |
| Ctrl+\        | Cycle mode (raw → split → preview) | Yes       |
| Ctrl+Shift+F  | Toggle Focus mode                | Yes         |
| Ctrl+`        | Toggle sidebar                   | Yes         |
| Ctrl+F        | Search in file (CM built-in)     | Partial*    |
| Ctrl+H        | Replace in file (CM built-in)    | Partial*    |

*Ctrl+F / Ctrl+H are `preventDefault`'d in AppShell and handled natively by
CodeMirror's search panel when the editor has focus.

**Not yet wired globally:**

| Shortcut  | Action      |
|-----------|-------------|
| Ctrl+O    | Open Folder |
| Ctrl+N    | New File    |
| Ctrl+W    | Close Tab   |
| Ctrl+Tab  | Next Tab    |

---

## Editor — CodeMirror Setup (`src/lib/editor/codemirror.ts`)

`createEditor(parent, content, extensions, onChange)` returns `EditorHandle`:
- `view: EditorView` — raw CM view
- `setContent(content)` — replaces entire document without triggering onChange

Extensions applied to every editor instance:
- `basicSetup` (line numbers, history, fold, search, etc.)
- `oneDark` theme base
- `tinkerpadBase` — overrides to match TinkerPad CSS variables exactly
- `keymap.of([indentWithTab, Ctrl-h replace handler])`
- Per-file language extension from `languageExtensions.ts`

Supported languages: markdown, javascript/typescript, html, css, json, python,
rust, cpp.

---

## Markdown Snippets (`src/lib/editor/markdownSnippets.ts`)

Triggered by typing a shortcode at line start and pressing Space/Enter:

| Shortcode  | Expands to                     |
|------------|-------------------------------|
| `/h1`      | `# `                           |
| `/h2`      | `## `                          |
| `/h3`      | `### `                         |
| `/bold`    | `**\|**` (cursor between)      |
| `/italic`  | `*\|*`                         |
| `/code`    | `` ` `` \| `` ` ``             |
| `/link`    | `[text](url)`                  |
| `/todo`    | `- [ ] `                       |
| `/hr`      | `---`                          |
| `/table`   | 3-column markdown table        |

---

## Known Issues

See `KNOWN_ISSUES.md` at the project root for the full list.

Summary:
- **KI-001** Split mode focus — stable in current DOM order (preview left, editor right). Do not swap.
- **KI-002** Resolved — CommandPalette wired with full command list and keyboard navigation.
- **KI-003** HelperPanel word/char/line stats are placeholder dashes.
- **KI-004** Ctrl+O, Ctrl+N, Ctrl+W, Ctrl+Tab not globally wired.
- **KI-005** Resolved — `searchOpen` removed; CodeMirror owns search panel state.
