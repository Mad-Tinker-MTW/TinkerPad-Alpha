import { writable, get } from 'svelte/store'
import type { AppSettings } from '../types/app'
import { loadSettings as tauriLoad, saveSettings as tauriSave } from '../api/tauri'

const defaults: AppSettings = {
  theme: 'dark',
  fontSize: 14,
  lineNumbers: true,
  wordWrap: true,
  autosave: false,
  defaultMode: 'split',
  fontFamily: 'Consolas',
  lineHeight: '1.6',
}

export const settings = writable<AppSettings>({ ...defaults })

export async function loadSettings(): Promise<void> {
  try {
    const loaded = await tauriLoad()
    settings.set(loaded)
  } catch {
    // file absent or parse error — keep defaults
  }
}

export async function persistSettings(): Promise<void> {
  await tauriSave(get(settings))
}
