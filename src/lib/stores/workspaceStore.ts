import { writable, get } from 'svelte/store'
import type { FileNode, Workspace, WikilinkTarget } from '../types/app'
import {
  readDirectory,
  getRecentFolders,
  setRecentFolders,
  loadWorkspaces as loadWorkspacesApi,
  saveWorkspaces,
  getWikilinkTargets,
} from '../api/tauri'

export const currentFolder = writable<string | null>(null)
export const fileTree = writable<FileNode[]>([])
export const workspaces = writable<Workspace[]>([])
export const activeWorkspace = writable<Workspace | null>(null)
export const recentFolders = writable<string[]>([])
export const treeError = writable<string | null>(null)
export const treeLoading = writable<boolean>(false)
export const wikilinkTargets = writable<WikilinkTarget[]>([])

export async function openFolder(path: string): Promise<void> {
  treeError.set(null)
  treeLoading.set(true)
  try {
    const [tree, targets] = await Promise.all([
      readDirectory(path),
      getWikilinkTargets(path).catch(() => [] as WikilinkTarget[]),
    ])
    currentFolder.set(path)
    fileTree.set(tree)
    wikilinkTargets.set(targets)
    addRecentFolder(path)
  } catch (e) {
    treeError.set(String(e))
  } finally {
    treeLoading.set(false)
  }
}

export function addRecentFolder(path: string): void {
  recentFolders.update(prev => {
    const next = [path, ...prev.filter(p => p !== path)].slice(0, 10)
    setRecentFolders(next).catch(() => {})
    return next
  })
}

export async function loadRecentFolders(): Promise<void> {
  try {
    const folders = await getRecentFolders()
    recentFolders.set(folders)
  } catch {
    // non-fatal — first launch has no file yet
  }
}

export async function loadWorkspaces(): Promise<void> {
  try {
    const ws = await loadWorkspacesApi()
    workspaces.set(ws)
  } catch {
    // non-fatal — first launch has no file yet
  }
}

export async function persistWorkspaces(): Promise<void> {
  await saveWorkspaces(get(workspaces))
}
