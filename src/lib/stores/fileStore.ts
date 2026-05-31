import { writable, derived, get } from 'svelte/store'
import type { FileTab } from '../types/app'
import { saveFile, saveFileAs, showConfirm } from '../api/tauri'
import { getLanguage } from '../utils/fileTypes'

export const openTabs = writable<FileTab[]>([])
export const activeTabId = writable<string | null>(null)
export const saveError = writable<string | null>(null)
export const saveConfirm = writable<boolean>(false)

let saveConfirmTimer: ReturnType<typeof setTimeout> | null = null
let saveErrorTimer: ReturnType<typeof setTimeout> | null = null

export const activeTab = derived(
  [openTabs, activeTabId],
  ([$openTabs, $activeTabId]) => $openTabs.find(t => t.id === $activeTabId) ?? null
)

export const hasUnsavedChanges = derived(
  openTabs,
  ($openTabs) => $openTabs.some(t => t.dirty)
)

export function newTab(): void {
  const id = crypto.randomUUID()
  const tab: FileTab = {
    id,
    path: '',
    name: 'untitled.md',
    content: '',
    savedContent: '',
    dirty: true,
    language: 'md',
  }
  openTabs.update(tabs => [...tabs, tab])
  activeTabId.set(id)
}

export async function saveTabAs(id: string): Promise<void> {
  const tab = get(openTabs).find(t => t.id === id)
  if (!tab) return

  saveError.set(null)
  try {
    const chosenPath = await saveFileAs(tab.name, tab.content)
    if (!chosenPath) return // cancelled

    const name = chosenPath.replace(/\\/g, '/').split('/').filter(Boolean).at(-1) ?? chosenPath
    const switchToNew = await showConfirm(`Switch to "${name}"?`)

    if (switchToNew) {
      const newId = crypto.randomUUID()
      const newTab: FileTab = {
        id: newId,
        path: chosenPath,
        name,
        content: tab.content,
        savedContent: tab.content,
        dirty: false,
        language: getLanguage(name),
      }
      openTabs.update(tabs => [...tabs.filter(t => t.id !== id), newTab])
      activeTabId.set(newId)
    }
    saveConfirm.set(true)
    if (saveConfirmTimer) clearTimeout(saveConfirmTimer)
    saveConfirmTimer = setTimeout(() => saveConfirm.set(false), 2000)
  } catch (e) {
    saveError.set(String(e))
    if (saveErrorTimer) clearTimeout(saveErrorTimer)
    saveErrorTimer = setTimeout(() => saveError.set(null), 4000)
  }
}

export async function saveTab(id: string): Promise<void> {
  const tab = get(openTabs).find(t => t.id === id)
  if (!tab || !tab.dirty) return

  // New file with no path on disk — route to Save As.
  if (!tab.path) { await saveTabAs(id); return }

  saveError.set(null)
  try {
    await saveFile(tab.path, tab.content)
    openTabs.update(tabs =>
      tabs.map(t =>
        t.id === id ? { ...t, savedContent: t.content, dirty: false } : t
      )
    )
    saveConfirm.set(true)
    if (saveConfirmTimer) clearTimeout(saveConfirmTimer)
    saveConfirmTimer = setTimeout(() => saveConfirm.set(false), 2000)
  } catch (e) {
    saveError.set(String(e))
    if (saveErrorTimer) clearTimeout(saveErrorTimer)
    saveErrorTimer = setTimeout(() => saveError.set(null), 4000)
  }
}

export async function saveAllTabs(): Promise<void> {
  const dirty = get(openTabs).filter(t => t.dirty)
  await Promise.all(dirty.map(t => saveTab(t.id)))
}

export async function closeTab(id: string): Promise<void> {
  const tab = get(openTabs).find(t => t.id === id)
  if (!tab) return

  if (tab.dirty) {
    const confirmed = await showConfirm(
      `Close without saving? Changes to "${tab.name}" will be lost.`
    )
    if (!confirmed) return
  }

  openTabs.update(tabs => {
    const remaining = tabs.filter(t => t.id !== id)
    const current = get(activeTabId)
    if (current === id) {
      const oldIdx = tabs.findIndex(t => t.id === id)
      const next = remaining[oldIdx] ?? remaining[oldIdx - 1] ?? null
      activeTabId.set(next?.id ?? null)
    }
    return remaining
  })
}
