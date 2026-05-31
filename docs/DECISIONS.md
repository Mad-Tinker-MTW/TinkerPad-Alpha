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
Ctrl+          Toggle Sidebar
Ctrl+Shift+W    Switch Workspace
Ctrl+,          Open Settings
