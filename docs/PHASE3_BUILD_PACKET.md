# TinkerPad Phase 3 Build Packet

## Project
TinkerPad Alpha - continuing from Phase 2 (Tasks 1-16 complete and verified)
Location: Q:\MTW\TinkerPad Alpha
Stack: Tauri v2, Svelte, Vite, TypeScript, CodeMirror 6, markdown-it, Bun
Version entering Phase 3: v0.2.0

---

## Phase 3 Goal

Transform TinkerPad from a daily-driver editor into a full knowledge workbench.
Add vault mode, folder-wide search, embedded terminal, code intelligence,
project templates, and a local SQLite index.

---

## Session Start Prompt

Use this at the start of every Phase 3 Claude Code session:

```
TinkerPad Alpha - Phase 3 build.
Project is at Q:\MTW\TinkerPad Alpha.

Read these files before starting any work:
- CLAUDE.md
- KNOWN_ISSUES.md
- docs/TECHNICAL.md
- docs/CODEX_TASKS.md
- docs/PHASE3_BUILD_PACKET.md

Phase 1 (Tasks 1-9) and Phase 2 (Tasks 10-16) are complete and verified.
Current task: [INSERT TASK NAME OR NUMBER]

Rules:
- Stack is locked. Bun only. No npm or pnpm.
- All file I/O through Tauri commands only.
- Keep components small and single-purpose.
- Zero type errors required before marking a task done.
- After each task: list files changed, explain what changed, give test instructions.
- LAYOUT GUARD: flex children must use flex: 1; min-height: 0, never height: 100%
  Violating this causes black screen. Check AppShell.svelte LAYOUT GUARD comment.
```

---

## Build Order

Fix known issues first, then features in this order:

1.  KI-001  Split mode focus: one final clean attempt using inert + mount order
2.  KI-007  Keyboard accessibility pass
3.  KI-008  Runner config user override in settings
4.  KI-009  Ctrl+W dirty tab confirmation
5.  Task 17  Keyword and snippet autocomplete per language
6.  Task 18  Emmet for HTML and CSS
7.  Task 19  Folder-wide search
8.  Task 20  Vault mode: wikilinks, tags, backlinks
9.  Task 21  Daily notes
10. Task 22  Embedded terminal
11. Task 23  Project templates
12. Task 24  Local SQLite index
13. Task 25  README generator

---

## Bug Fixes

### KI-001: Split Mode Focus (Final Attempt)
Current workaround: preview on left, editor on right.
This works but is not semantically correct.

Attempt a clean fix using both inert on the preview container AND
mount order. If it cannot be fixed cleanly in one session, document
it as a permanent known limitation and close the issue.

Do not spend more than one session on this.

---

### KI-007: Keyboard Accessibility Pass
Full WCAG-compliant keyboard navigation across the entire app.

Requirements:
- Tab order through all panels and interactive elements
- Focus rings via :focus-visible on all buttons, inputs, and clickable elements
- accesskey mnemonics on top-level menu items
  - Alt+F: open folder
  - Alt+N: new file
  - Alt+S: save
  - Alt+P: command palette
  - Alt+,: settings
- All modals trap focus when open (Tab cycles within modal, Escape closes)
- File tree navigable by keyboard: arrow keys to move, Enter to open,
  F2 to rename, Delete to delete
- Context menu navigable by arrow keys, Enter to select, Escape to close

Acceptance criteria:
- Full app navigable without a mouse
- No keyboard focus traps outside of modals
- Focus rings visible on all interactive elements

---

### KI-008: Runner Config User Override
Currently runner commands are hardcoded in commands.rs.
User should be able to override the command for each file type in Settings.

Add a Runner Config section to WorkspaceSettings.svelte:
- Table showing file extension and current command
- Each row has an edit button to change the command
- Command supports $FILE and $FILE_NO_EXT variables
- Reset to default button per row
- Persist to %APPDATA%\TinkerPad\runners.json via new Tauri commands:
  load_runner_config and save_runner_config

---

### KI-009: Ctrl+W Dirty Tab Confirmation
Currently Ctrl+W closes a tab immediately even if it has unsaved changes.
Fix: if the tab is dirty, show a native confirm dialog before closing.
"Close without saving? Changes to [filename] will be lost."
Yes closes, No keeps the tab open.

---

## Feature Tasks

### Task 17: Language Keyword Autocomplete

Add per-language keyword and snippet autocomplete to CodeMirror.
Triggers on any word character. Shows a dropdown of matching keywords
and common snippets for the current file's language.

Implementation:
- Create src/lib/editor/languageKeywords.ts with keyword lists for:
  Python, JavaScript, TypeScript, Rust, C, C++, HTML, CSS, JSON
- Use CodeMirror's autocompletion() extension with a custom source
  per language, same pattern as the existing markdown snippet autocomplete
- Completions show keyword type as detail: keyword, builtin, snippet
- Only trigger for non-markdown files (markdown has its own slash snippets)

Python keywords to include:
  False, None, True, and, as, assert, async, await, break, class,
  continue, def, del, elif, else, except, finally, for, from, global,
  if, import, in, is, lambda, nonlocal, not, or, pass, raise, return,
  try, while, with, yield, print, len, range, type, str, int, float,
  list, dict, tuple, set, bool, open, input, super, self

JavaScript/TypeScript keywords to include:
  const, let, var, function, return, if, else, for, while, do, switch,
  case, break, continue, class, extends, import, export, default, from,
  async, await, try, catch, finally, throw, new, this, typeof, instanceof,
  console, document, window, Promise, Array, Object, String, Number,
  Boolean, Map, Set, fetch, setTimeout, setInterval

Rust keywords to include:
  fn, let, mut, const, static, struct, enum, impl, trait, use, mod,
  pub, super, self, Self, crate, where, type, async, await, move,
  match, if, else, loop, while, for, in, return, break, continue,
  true, false, Some, None, Ok, Err, Vec, String, str, i32, u32,
  i64, u64, f32, f64, bool, println!, eprintln!, format!, vec!

Variable name completion:
- Also parse the current document for identifiers (words longer than 2 chars)
- Offer them as completions so recently typed names reappear

Acceptance criteria:
- Open a .py file, type "pr", dropdown shows "print" and "property"
- Open a .rs file, type "fn", dropdown shows fn snippet
- Open a .js file, type "con", dropdown shows "const" and "console"
- Completions do not appear in .md files

---

### Task 18: Emmet for HTML and CSS

Add Emmet abbreviation expansion for .html and .css files.

Implementation:
- Install @emmetio/expand-abbreviation via bun add
- Wire into CodeMirror as a Tab key handler for .html and .css files
- When cursor is at end of an Emmet abbreviation and user presses Tab,
  expand it in place
- If cursor is not at an abbreviation, Tab inserts normal indentation

Common Emmet abbreviations to support:
  div                 <div></div>
  div.container       <div class="container"></div>
  ul>li*3             <ul><li></li><li></li><li></li></ul>
  input[type="text"]  <input type="text">
  h1+p                <h1></h1><p></p>
  !                   Full HTML boilerplate

Acceptance criteria:
- Open a .html file, type "div.container", press Tab, expands correctly
- Open a .css file, type "m10", press Tab, expands to "margin: 10px;"
- Tab still works as normal indentation when not on an abbreviation
- Does not affect .md, .py, .js, or other file types

---

### Task 19: Folder-Wide Search

Search across all files in the current workspace folder.

Implementation:
- New Tauri command search_in_folder(folder_path, query, case_sensitive):
  - Walks the directory tree
  - Reads each supported file
  - Returns matches as array of { file_path, line_number, line_content, match_start, match_end }
  - Skips binary files, node_modules, target, .git directories
  - Respects SUPPORTED_EXTENSIONS list
- New component SearchPanel.svelte:
  - Search input with case sensitive toggle and regex toggle
  - Results grouped by file
  - Each result shows filename, line number, and line content with match highlighted
  - Clicking a result opens the file in a tab and scrolls to the matching line
  - Show result count: "42 matches in 7 files"
- Wire to left sidebar as a second panel tab: Files | Search
- Keyboard shortcut: Ctrl+Shift+F (currently assigned to Focus Mode, reassign
  Focus Mode to Ctrl+Shift+E to free this up)

Acceptance criteria:
- Search "function" across a JS project, all matches appear grouped by file
- Click a result, file opens and editor scrolls to that line
- Case sensitive toggle works
- Large folders with 100+ files complete in reasonable time (under 3 seconds)

---

### Task 20: Vault Mode - Wikilinks, Tags, Backlinks

Turn any folder into a knowledge vault with Obsidian-style linking.

Implementation:

Wikilinks:
- In .md files, [[filename]] syntax links to another file in the workspace
- markdown-it plugin to render [[filename]] as a clickable link
- Clicking the link opens that file in a tab
- If file does not exist, show it as a red broken link
- Autocomplete: typing [[ shows a dropdown of files in the workspace

Tags:
- #tagname syntax in .md files is recognized as a tag
- Tags panel in HelperPanel.svelte showing all tags in the current file
- Tags are stored in the SQLite index (Task 24) for workspace-wide lookup

Backlinks:
- Backlinks panel in HelperPanel.svelte showing all files that link to the current file
- Requires SQLite index (Task 24) to be efficient
- Show as a list of file names with the linking line as context

New Tauri commands:
- get_wikilink_targets(folder_path): list all .md files for autocomplete
- get_backlinks(folder_path, file_path): files linking to this file (uses SQLite)

Acceptance criteria:
- Type [[hello]] in a .md file, it renders as a clickable link
- Click the link, hello.md opens in a tab
- Backlinks panel shows all files linking to the current file
- Tag panel shows all tags in the current file

---

### Task 21: Daily Notes

Create a daily note with one command.

Implementation:
- New command in command palette: New Daily Note
- Keyboard shortcut: Ctrl+Shift+D
- Creates a file named YYYY-MM-DD.md in a configurable Daily Notes folder
  (set in Settings, defaults to workspace root)
- If the file already exists, opens it instead of creating a new one
- File template:
  ```
  # YYYY-MM-DD

  ## Tasks

  - [ ]

  ## Notes

  ## Log

  ```
- Add daily_notes_folder to AppSettings and persist via save_settings

Acceptance criteria:
- Ctrl+Shift+D creates today's note if it doesn't exist
- Ctrl+Shift+D opens today's note if it already exists
- File uses the template above
- Daily notes folder is configurable in Settings

---

### Task 22: Embedded Terminal

Add a real interactive terminal panel to TinkerPad.

This is the most complex task in Phase 3. Use tauri-plugin-shell with
a PTY (pseudo-terminal) for full interactive support.

Implementation:
- Install xterm.js: bun add @xterm/xterm @xterm/addon-fit
- Add tauri-plugin-shell to Cargo.toml if not already present
- New component TerminalPanel.svelte using xterm.js for rendering
- Rust side: spawn a PTY process (cmd.exe on Windows)
  Use portable-pty crate or tauri-plugin-shell with PTY support
- Bidirectional communication: keystrokes go to PTY, output comes back
- Terminal panel sits alongside OutputPanel at the bottom
- Toggle with Ctrl+Shift+T
- Multiple terminal tabs if feasible

Windows PTY approach:
- Use the portable-pty Rust crate
- Add to Cargo.toml: portable-pty = "0.8"
- Spawn cmd.exe or PowerShell as the shell
- Stream output to frontend via Tauri events

Acceptance criteria:
- Ctrl+Shift+T opens terminal panel
- Can type commands and see output interactively
- cd works and persists
- Can run git commands
- Ctrl+C sends interrupt signal
- Terminal closes cleanly when panel is closed

---

### Task 23: Project Templates

Create new projects from predefined templates.

Built-in templates for MTW workflows:
- UAT Assignment (UAT assignment structure with all sections)
- MTW Project (Charter, Scope, WBS, Schedule stubs)
- Tinker Field Edition (philosophy book structure)
- README Project (standard open source project structure)
- Daily Log (weekly log folder with daily files)
- Blank (empty folder, just opens it)

Implementation:
- Templates stored as JSON in src/lib/templates/
- Each template defines: name, description, folder structure, file contents
- New command in command palette: New Project from Template
- Shows a template picker modal with name, description, and preview
- User chooses a destination folder via native folder picker
- Creates the folder structure and files
- Opens the new folder as the active workspace

User custom templates:
- User can save any open folder as a template via right-click on folder
- Saved to %APPDATA%\TinkerPad\templates\
- Appear alongside built-in templates in the picker

Acceptance criteria:
- New Project from Template opens template picker
- Selecting UAT Assignment creates correct folder structure
- Custom template save and load works
- New project opens automatically after creation

---

### Task 24: Local SQLite Index

Index all files in a workspace for fast search, tag lookup, and backlink resolution.

Implementation:
- Add rusqlite to Cargo.toml
- Database stored at workspace_root/.tinkerpad/index.db
- Schema:
  ```sql
  files(id, path, modified_at, word_count)
  tags(id, file_id, tag_name)
  links(id, source_file_id, target_path)
  headings(id, file_id, level, text, line_number)
  ```
- Index is built on workspace open, updated incrementally on file save
- New Tauri commands:
  build_index(folder_path): full index rebuild
  update_file_index(file_path, content): update one file
  search_index(query): full text search using SQLite FTS5
  get_tags(folder_path): all tags in workspace
  get_backlinks(file_path): all files linking to this file
  get_all_headings(folder_path): all headings for outline panel

- Progress indicator shown during initial index build for large folders

Acceptance criteria:
- Opening a workspace triggers index build
- Saving a file updates its index entry
- Folder-wide search uses the index for speed
- Backlinks panel populates from index
- Tags panel shows all workspace tags

---

### Task 25: README Generator

Analyze a folder and generate a README.md automatically.

Implementation:
- New command in command palette: Generate README
- Reads the folder structure, existing docs, and file types
- Uses a template with smart defaults based on what it finds:
  - If package.json found: extracts name, description, scripts
  - If Cargo.toml found: extracts crate name and description
  - If src/ folder found: lists main source files
  - If docs/ folder found: links to doc files
- Generates a README.md with:
  - Project name and description
  - Detected tech stack
  - Folder structure summary
  - Setup instructions based on detected package manager
  - Usage section stub
  - License section stub
- Opens generated README in a tab for review before saving
- User can edit before saving to disk

Acceptance criteria:
- Run on a Bun/TypeScript project, README includes correct stack and scripts
- Run on a Rust project, README includes cargo commands
- Generated file opens for review before saving
- Does not overwrite existing README without confirmation

---

## What NOT to Build in Phase 3
- No cloud sync
- No login or auth
- No AI panel (Phase 5)
- No Language Server Protocol (Phase 4)
- No plugin system
- No mobile support

---

## Phase 4 Preview (do not build yet)
- Language Server Protocol integration
  - pyright for Python
  - typescript-language-server for JS/TS
  - rust-analyzer for Rust
- Hover documentation
- Go to definition
- Find all references
- Inline diagnostics and error highlighting
- Format document command per language

## Phase 5 Preview (do not build yet)
- Optional AI helper panel
- Local-first rewrite and cleanup tools
- Assignment and document generation
- Summary and outline tools
- Integrates with local LM Studio models or Anthropic API
- Prompt caching for efficiency
