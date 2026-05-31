import { writable, get } from 'svelte/store'
import type { RunnerEntry } from '../types/app'
import { loadRunnerConfig, saveRunnerConfig } from '../api/tauri'

export const DEFAULT_RUNNERS: Record<string, string> = {
  py:   'uv run $FILE',
  js:   'bun $FILE',
  ts:   'bun $FILE',
  rs:   'cargo run',
  cpp:  'g++ "$FILE" -o "$FILE_NO_EXT.exe" && "$FILE_NO_EXT.exe"',
  c:    'gcc "$FILE" -o "$FILE_NO_EXT.exe" && "$FILE_NO_EXT.exe"',
  ps1:  'powershell -ExecutionPolicy Bypass -File "$FILE"',
  bat:  'cmd /c call "$FILE"',
  html: 'rundll32 url.dll,FileProtocolHandler "$FILE"',
}

// Only user overrides are stored here — defaults are implicit
export const runnerConfig = writable<RunnerEntry[]>([])

// Returns the user override command for ext, or undefined to use built-in logic
export function getEffectiveCommand(ext: string): string | undefined {
  return get(runnerConfig).find(r => r.ext === ext)?.command
}

export async function loadRunners(): Promise<void> {
  try {
    const entries = await loadRunnerConfig()
    runnerConfig.set(entries)
  } catch {
    // non-fatal — first launch has no file yet
  }
}

export async function persistRunners(): Promise<void> {
  await saveRunnerConfig(get(runnerConfig))
}
