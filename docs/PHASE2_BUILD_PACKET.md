# TinkerPad Phase 2 Build Packet

## Project
TinkerPad Alpha - continuing from Phase 1 (Tasks 1-9 complete and verified)
Location: Q:\MTW\TinkerPad Alpha
Stack: Tauri v2, Svelte, Vite, TypeScript, CodeMirror 6, markdown-it, Bun

## Phase 2 Goal
Promote TinkerPad from a working MVP to a daily-driver tool.
Fix all known bugs and stubs first. Then add Save As, export, code runner,
file management, and power user features.

---

## Session Start Prompt

Use this at the start of every Phase 2 Claude Code session:

```
TinkerPad Alpha - Phase 2 build.
Project is at Q:\MTW\TinkerPad Alpha.

Read these files before starting any work:
- CLAUDE.md
- KNOWN_ISSUES.md
- docs/TECHNICAL.md
- docs/CODEX_TASKS.md
- docs/PHASE2_BUILD_PACKET.md

Phase 1 (Tasks 1-9) is complete and verified.
Current task: [INSERT TASK NAME OR NUMBER]

Rules:
- Stack is locked. Bun only. No npm or pnpm.
- All file I/O through Tauri commands only.
- Keep components small and single-purpose.
- Zero type errors required before marking a task done.
- After each task: list files changed, explain what changed, give test instructions.
```

---

## Build Order

Fix known issues first, then features in this order:

1.  KI-002  Wire CommandPalette
2.  KI-003  Wire HelperPanel stats
3.  KI-004  Wire missing shortcuts (Ctrl+N, Ctrl+O, Ctrl+Tab, Ctrl+P)
4.  KI-005  Clean up searchOpen store
5.  Task 10  Font and display settings
6.  Task 11  Save As any format
7.  Task 12  Export to HTML
8.  Task 13  Export to PDF
9.  Task 14  Code runner with output panel
10. Task 15  File tree context menu
11. Task 16  Document outline panel

---

## Bug Fixes

### KI-002: Wire CommandPalette
CommandPalette.svelte is currently a stub with no commands wired.

Implement a minimum viable command palette:
- Trigger: Ctrl+P
- Input field with fuzzy match on command names
- Commands to include:
  - Open Folder
  - New File
  - Save
  - Save All
  - Save As
  - Switch Workspace
  - Toggle Preview Mode
  - Toggle Sidebar
  - Open Settings
  - Export HTML
  - Export PDF
  - Run File
- Keyboard navigation: arrow keys to move, Enter to execute, Escape to close
- Style to match existing dark theme using CSS variables

Acceptance criteria:
- Ctrl+P opens the palette
- Typing filters the command list
- Enter executes the selected command
- Escape closes without action

---

### KI-003: Wire HelperPanel Stats
HelperPanel.svelte has Stats and Outline sections that are stubs.

Wire the Stats section only (Outline is Task 16):
- Import getWordCount, getCharCount, getLineCount from src/lib/utils/textStats.ts
- Subscribe to activeTab store
- Display word count, char count, and line count
- Update live on every keystroke
- Show 0 for all counts when no file is open

Acceptance criteria:
- Open a file, stats show correct counts
- Type a word, word count updates immediately

---

### KI-004: Wire Missing Global Shortcuts
These shortcuts are defined in CLAUDE.md but not wired in AppShell.svelte:

Ctrl+N: Create a new blank unsaved tab named untitled.md
- Add to openTabs with empty content, dirty true, savedContent empty
- Set as activeTabId immediately
- No file is written to disk until user saves

Ctrl+O: Open folder dialog
- Same behavior as clicking the folder button in FileTree.svelte
- Call the openFolder action from workspaceStore

Ctrl+Tab: Cycle to next open tab
- If last tab, wrap to first
- Set activeTabId to next tab in openTabs array

Ctrl+P: Open command palette
- Set commandPaletteOpen to true in uiStore

Acceptance criteria:
- All four shortcuts work from anywhere in the app
- Ctrl+N creates a blank tab immediately
- Ctrl+O opens the native folder dialog

---

### KI-005: Clean Up searchOpen Store
searchOpen in uiStore.ts is declared but never read or written outside the store.

Options in order of preference:
1. Remove it entirely if CodeMirror manages search panel state internally
2. Wire it to track the CodeMirror search panel open/close state if feasible

Do whichever is cleaner. Document the decision in a comment.

---

## Feature Tasks

### Task 10: Font and Display Settings

Add font controls to WorkspaceSettings.svelte or a new SettingsPanel.svelte
if separating concerns is cleaner.

Controls:
- Font size: slider 12px to 24px, step 1, default 14px, live preview
- Font family dropdown: Consolas, Cascadia Code, JetBrains Mono, Fira Code, monospace
- Line height: three options: Compact 1.4, Normal 1.6, Relaxed 1.8

Implementation:
- Add fontSize, fontFamily, lineHeight fields to AppSettings in src/lib/types/app.ts
- Wire to settingsStore.ts
- Apply to CodeMirror via EditorView.theme() extension that reads from the store
- Apply fontFamily and fontSize to --font-family and --font-size on :root
  so the full app UI reflects the change, not just the editor
- Add load_settings and save_settings Tauri commands in commands.rs
  following the same pattern as load_workspaces and save_workspaces
- Config path: %APPDATA%\TinkerPad\settings.json
- Call loadSettings on startup in App.svelte alongside loadWorkspaces

Acceptance criteria:
- Change font size in settings, editor and UI update immediately
- Change font family, editor and UI update immediately
- Settings persist across app restarts
- Default settings apply on first launch

---

### Task 11: Save As Any Format

Save the current buffer to any filename and extension the user chooses.
Content is written as-is with no transformation, exactly like Notepad++.

Implementation:
- Add save_file_as Tauri command in commands.rs:
  - Opens a native save dialog with current filename as default
  - User can change name and extension freely
  - No extension validation, any extension is allowed
  - Writes content to the chosen path
- Wire Ctrl+Shift+A in AppShell.svelte
- After successful save: ask user if they want to switch to the new file
  If yes: open new path as a tab, close the old tab
  If no: leave current tab open, new file exists on disk
- Add Save As to command palette

File type filters for the save dialog:
```
Markdown (.md), Text (.txt), HTML (.html), JavaScript (.js),
TypeScript (.ts), Python (.py), Rust (.rs), C++ (.cpp), C (.c),
JSON (.json), CSV (.csv), YAML (.yaml), All Files (*.*)
```

Acceptance criteria:
- Ctrl+Shift+A opens native save dialog
- User can type any filename and extension
- File is written to disk at chosen path
- User is asked whether to switch to the new file

---

### Task 12: Export to HTML

Export the current .md file as a fully self-contained HTML document.

Implementation:
- Render active tab content through markdown-it
- Wrap in a full HTML page template with:
  - DOCTYPE and meta charset UTF-8
  - Inline CSS with readable typography, centered column, light theme default
  - No external dependencies, no CDN links, no scripts
- Open native save dialog defaulting to currentfilename.html
- Write via a new export_html Tauri command in commands.rs
- Add Export HTML to command palette

HTML template style requirements:
- Max width 800px centered
- Clean sans-serif body font
- Code blocks with light gray background
- Tables with borders
- Readable line height

Acceptance criteria:
- Export HTML command available in command palette
- Output file opens correctly in any browser
- Headings, tables, code blocks, and task lists all render correctly
- File has no external dependencies

---

### Task 13: Export to PDF

Export the current .md file as a PDF.

Primary approach: use Tauri's WebviewWindow print API (Chromium built-in)
- Render markdown to HTML using Task 12 logic
- Open a hidden WebviewWindow with the HTML content
- Call the print API to save as PDF
- Clean up the hidden window after export

Fallback if Tauri print API is not available or unreliable:
- Export the HTML file to a temp path
- Open it in the default browser via shell command
- Show a notification: "File opened in browser. Use File > Print > Save as PDF."

Add Export PDF to command palette.

Acceptance criteria:
- Export PDF command available in command palette
- PDF output includes all formatted content
- Tables and code blocks preserved in output

---

### Task 14: Code Runner

Run the current file using the appropriate tool based on file extension.
Output appears in a new OutputPanel at the bottom of the app.

Runner defaults (hardcoded, user override in settings is Phase 3):
```
.py     python "$FILE"
.js     bun "$FILE"
.ts     bun "$FILE"
.rs     cargo run --manifest-path "$DIR/Cargo.toml"
.cpp    g++ "$FILE" -o "$FILE_NO_EXT" && "$FILE_NO_EXT"
.c      gcc "$FILE" -o "$FILE_NO_EXT" && "$FILE_NO_EXT"
```

Implementation:
- Add run_file Tauri command in commands.rs using tauri-plugin-shell
  - Takes file path, detects extension, builds command
  - Spawns process, captures stdout and stderr
  - Returns { stdout, stderr, exit_code, command_run }
- New component OutputPanel.svelte:
  - Fixed height panel at bottom of app (above status bar)
  - Toggle with Ctrl+`
  - Shows: command that ran (gray), stdout (normal), stderr (accent red)
  - Exit code line at bottom: green for 0, red for nonzero
  - Clear button, scrollable
  - Hidden by default, opens automatically when run completes
- Add Run button to status bar, visible only for runnable file types
- Wire Ctrl+Shift+R in AppShell.svelte
- Add Run File to command palette

Acceptance criteria:
- Open a .py file, Ctrl+Shift+R runs it, output appears in panel
- Open a .js file, Ctrl+Shift+R runs with Bun, output appears
- Stderr displays in red accent color
- Exit code shown at bottom of output
- Panel can be cleared and closed

---

### Task 15: File Tree Context Menu

Right-click on any file or folder in the file tree opens a context menu.

File menu options:
- Rename (inline edit in tree)
- Delete (native confirm dialog, then remove)
- Copy Path (to clipboard)
- Open in Explorer (explorer.exe /select,"$PATH")

Folder menu options:
- New File (create empty file in this folder, open in tab)
- New Folder (create subfolder, expand parent)
- Rename (inline edit in tree)
- Delete (native confirm, warn if folder has contents)
- Copy Path (to clipboard)
- Open in Explorer (explorer.exe "$PATH")

Implementation:
- New component ContextMenu.svelte
  - Positioned at cursor coordinates on right-click
  - Dismissed on click outside or Escape
  - Styled to match dark theme
- Add Tauri commands if not already present:
  create_file, create_folder, rename_path, delete_path
  All must validate paths before any operation
- Rename uses inline input directly in FileTree.svelte,
  not a modal. Click away or Enter to confirm, Escape to cancel.
- After create: refresh the file tree and open new file in a tab
- After delete: refresh file tree, close tab if file was open

Acceptance criteria:
- Right-click on file shows correct menu
- Right-click on folder shows correct menu
- Rename works inline without a modal
- Delete confirms then removes from tree and closes tab if open
- Open in Explorer opens Windows Explorer at correct location

---

### Task 16: Document Outline

Wire the Outline section in HelperPanel.svelte for .md files.

Implementation:
- Parse H1 through H4 headings from activeTab content using regex:
  /^(#{1,4})\s+(.+)$/gm
- Display as a clickable indented list in the Outline section
  H1 no indent, H2 indent 12px, H3 indent 24px, H4 indent 36px
- Update whenever activeTab content changes
- Clicking a heading: find the line number in the editor content,
  use CodeMirror scrollIntoView to jump to that line
- Show "No headings found" when file has no headings
- Show "Open a markdown file" when no .md file is active

Acceptance criteria:
- Open a .md file with multiple heading levels
- Outline shows all headings correctly indented
- Clicking a heading scrolls the editor to that line
- Outline updates as user types new headings

---

## What NOT to Build in Phase 2
- No cloud sync
- No login or auth
- No AI panel (Phase 5)
- No database
- No plugin system
- No embedded terminal (Phase 3)
- No language server (Phase 4)
- No hardcoded folder paths

---

## Phase 3 Preview (do not build yet)
- Folder-wide search
- Vault mode with tags and backlinks
- Daily notes
- Embedded terminal with real PTY
- Project and assignment templates
- README generator
- Local SQLite index for fast search
