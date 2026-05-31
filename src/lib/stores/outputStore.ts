import { writable, get } from 'svelte/store'
import type { RunOutput } from '../types/app'
import { runFile } from '../api/tauri'
import { activeTab } from './fileStore'
import { outputPanelOpen } from './uiStore'

export const runOutput = writable<RunOutput | null>(null)
export const runLoading = writable<boolean>(false)

const RUNNABLE = new Set(['py', 'js', 'ts', 'rs', 'cpp', 'c', 'ps1', 'bat', 'html'])

export function isRunnable(filename: string): boolean {
  const ext = filename.split('.').pop() ?? ''
  return RUNNABLE.has(ext)
}

export async function runActiveFile(): Promise<void> {
  const tab = get(activeTab)
  if (!tab || !tab.path || !isRunnable(tab.name)) return

  runLoading.set(true)
  outputPanelOpen.set(true)
  runOutput.set(null)

  try {
    const result = await runFile(tab.path)
    runOutput.set(result)
  } catch (e) {
    runOutput.set({
      stdout: '',
      stderr: String(e),
      exitCode: -1,
      commandRun: tab.path,
    })
  } finally {
    runLoading.set(false)
  }
}
