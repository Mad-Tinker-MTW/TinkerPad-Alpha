# Known Issues

## KI-001: Split Mode Editor Focus

**Status:** Resolved  
**Severity:** Minor

**Fix applied (Phase 3):**
- `MarkdownPreview` has `inert` — cannot steal focus at all.
- DOM order is preview-first, editor-second — editor is the last focusable surface.
- `onmousedown={e => e.preventDefault()}` added to all tab buttons in `EditorTabs.svelte`
  and all status buttons in `StatusBar.svelte`. This blocks focus transfer on mouse
  click while leaving Tab-key focus intact. Standard technique used in text editors.
- File tree buttons intentionally excluded — KI-007 requires them to accept focus
  for keyboard navigation.

**Remaining scope:** File tree items still take focus on click, which is correct
behaviour for keyboard navigation (KI-007). No further action needed.

---

## KI-007: Keyboard Accessibility

**Status:** Resolved

- `:focus-visible` outline rule added globally in `app.css` (2px accent-color ring on all interactive elements)
- Accesskeys: Alt+F open folder (FileTree 📁), Alt+N new file (FileTree + button), Alt+P command palette (StatusBar ⌘), Alt+, settings (StatusBar ⚙)
- Modal focus traps: `src/lib/utils/focusTrap.ts` shared utility; applied to CommandPalette (Tab blocked), WorkspaceSwitcher (Tab cycle + auto-focus), WorkspaceSettings (Tab cycle + auto-focus)
- File tree keyboard navigation: Arrow Up/Down (move), Arrow Right (expand dir / enter), Arrow Left (collapse dir / go to parent), F2 (rename inline), Delete (confirm delete), ContextMenu key (open context menu at node position). Handler uses event delegation on `.filetree` div + `data-path` attributes on node buttons.
- Context menu: auto-focuses first item on open; Arrow Up/Down cycle through items; Escape closes (was already wired).

---

## KI-002: CommandPalette is a stub

**Status:** Resolved

---

## KI-003: HelperPanel stats are stubs

**Status:** Resolved

---

## KI-004: Several keyboard shortcuts not globally wired

**Status:** Partially resolved

Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Tab now wired in AppShell.svelte.
All alphabetic shortcuts use `e.key.toLowerCase()` for Caps Lock safety.

| Shortcut  | Action           | Status                                      |
|-----------|------------------|---------------------------------------------|
| Ctrl+W    | Close Tab        | Not implemented                              |

---

## KI-006: PDF export not implemented

**Status:** Resolved

Implemented via Playwright headless Chromium. The Tauri `export_pdf` command
receives the pre-built HTML string from the frontend, writes it to a temp file,
then calls `bun src/scripts/exportPdf.ts` which uses Playwright's `page.pdf()`
to produce an A4 PDF at the user-chosen path. Requires `bunx playwright install
chromium` to be run once after install.

---

## KI-005: `searchOpen` store is unused

**Status:** Resolved

Removed. CodeMirror manages its own search panel state via `basicSetup`.
No Svelte overlay is needed; Ctrl+F / Ctrl+H delegate directly to the CM panel.
