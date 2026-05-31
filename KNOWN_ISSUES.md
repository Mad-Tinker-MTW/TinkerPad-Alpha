# Known Issues

## KI-001: Split Mode Editor Focus (workaround available)

**Status:** Open  
**Severity:** Minor

In split mode, clicking outside the editor pane can cause the CodeMirror
instance to lose keyboard focus. Clicking back into the editor area restores it.

**Root cause:** The MarkdownPreview pane has `inert` set, so it cannot steal
focus, but other UI chrome (tabs bar, status bar, sidebar) can.

**Workaround:** The current DOM order is intentional — preview renders on the
left, editor on the right. Do not swap this order. With preview on the left,
the editor is the natural last focusable surface in the layout, which keeps
focus stable in practice. If the order is reversed (editor left, preview right),
focus loss becomes more frequent.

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
