import { invoke } from '@tauri-apps/api/core'
import type { AppSettings, BacklinkResult, FileNode, RunnerEntry, SearchMatch, Workspace, WikilinkTarget } from '../types/app'

export async function openFolderDialog(): Promise<string | null> {
  return invoke<string | null>('open_folder_dialog')
}

export async function readDirectory(path: string): Promise<FileNode[]> {
  return invoke<FileNode[]>('read_directory', { path })
}

export async function readFile(path: string): Promise<string> {
  return invoke<string>('read_file', { path })
}

export async function saveFile(path: string, content: string): Promise<void> {
  return invoke('save_file', { path, content })
}

export async function getRecentFolders(): Promise<string[]> {
  return invoke<string[]>('get_recent_folders')
}

export async function setRecentFolders(folders: string[]): Promise<void> {
  return invoke('set_recent_folders', { folders })
}

export async function loadWorkspaces(): Promise<Workspace[]> {
  return invoke<Workspace[]>('load_workspaces')
}

export async function saveWorkspaces(workspaces: Workspace[]): Promise<void> {
  return invoke('save_workspaces', { workspaces })
}

export async function exportHtml(defaultName: string, html: string): Promise<string | null> {
  return invoke<string | null>('export_html', { defaultName, html })
}

export async function showConfirm(message: string): Promise<boolean> {
  return invoke<boolean>('show_confirm', { message })
}

export async function saveFileAs(defaultName: string, content: string): Promise<string | null> {
  return invoke<string | null>('save_file_as', { defaultName, content })
}

export async function loadSettings(): Promise<AppSettings> {
  return invoke<AppSettings>('load_settings')
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  return invoke('save_settings', { settings })
}

export async function exportPdf(defaultName: string, html: string): Promise<string | null> {
  return invoke<string | null>('export_pdf', { defaultName, html })
}

export async function runFile(path: string, customCommand?: string): Promise<import('../types/app').RunOutput> {
  return invoke('run_file', { path, customCommand: customCommand ?? null })
}

export async function createFile(path: string): Promise<void> {
  return invoke('create_file', { path })
}

export async function createFolder(path: string): Promise<void> {
  return invoke('create_folder', { path })
}

export async function renamePath(oldPath: string, newPath: string): Promise<void> {
  return invoke('rename_path', { oldPath, newPath })
}

export async function deletePath(path: string): Promise<void> {
  return invoke('delete_path', { path })
}

export async function openInExplorer(path: string, isDir: boolean): Promise<void> {
  return invoke('open_in_explorer', { path, isDir })
}

export async function forceExit(): Promise<void> {
  return invoke('force_exit')
}

export async function loadRunnerConfig(): Promise<RunnerEntry[]> {
  return invoke<RunnerEntry[]>('load_runner_config')
}

export async function saveRunnerConfig(runners: RunnerEntry[]): Promise<void> {
  return invoke('save_runner_config', { runners })
}

export async function getWikilinkTargets(folderPath: string): Promise<WikilinkTarget[]> {
  return invoke<WikilinkTarget[]>('get_wikilink_targets', { folderPath })
}

export async function getBacklinks(folderPath: string, filePath: string): Promise<BacklinkResult[]> {
  return invoke<BacklinkResult[]>('get_backlinks', { folderPath, filePath })
}

export async function searchInFolder(
  folderPath: string,
  query: string,
  caseSensitive: boolean,
  useRegex: boolean,
): Promise<SearchMatch[]> {
  return invoke<SearchMatch[]>('search_in_folder', { folderPath, query, caseSensitive, useRegex })
}
