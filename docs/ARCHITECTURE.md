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
