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

export interface RunOutput {
  stdout: string
  stderr: string
  exitCode: number
  commandRun: string
}

export interface RunnerEntry {
  ext: string
  command: string
}

export interface SearchMatch {
  filePath: string
  lineNumber: number
  lineContent: string
  matchStart: number
  matchEnd: number
}

export interface WikilinkTarget {
  name: string
  path: string
}

export interface BacklinkResult {
  filePath: string
  fileName: string
  lineNumber: number
  lineContent: string
}

export interface AppSettings {
  theme: 'dark'
  fontSize: number
  lineNumbers: boolean
  wordWrap: boolean
  autosave: boolean
  defaultMode: EditorMode
  fontFamily: string
  lineHeight: string
}
