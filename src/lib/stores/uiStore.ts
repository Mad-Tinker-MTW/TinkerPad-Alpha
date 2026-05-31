import { writable } from 'svelte/store'
import type { EditorMode } from '../types/app'

export type SidebarTab = 'files' | 'search'

export const editorMode = writable<EditorMode>('split')
export const sidebarOpen = writable<boolean>(true)
export const rightPanelOpen = writable<boolean>(true)
export const sidebarTab = writable<SidebarTab>('files')
// searchOpen removed: CodeMirror manages search panel state internally via basicSetup.
// Ctrl+F / Ctrl+H delegate directly to the CM panel; no Svelte overlay is needed.
export const commandPaletteOpen = writable<boolean>(false)
export const workspaceSwitcherOpen = writable<boolean>(false)
export const settingsOpen = writable<boolean>(false)
export const outputPanelOpen = writable<boolean>(false)
