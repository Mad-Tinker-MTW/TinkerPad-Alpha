<script lang="ts">
  import { onMount } from 'svelte'
  import { get } from 'svelte/store'
  import { listen } from '@tauri-apps/api/event'
  import AppShell from './lib/components/AppShell.svelte'
  import { loadRecentFolders, loadWorkspaces } from './lib/stores/workspaceStore'
  import { settings, loadSettings } from './lib/stores/settingsStore'
  import { hasUnsavedChanges } from './lib/stores/fileStore'
  import { loadRunners } from './lib/stores/runnerStore'
  import { showConfirm, forceExit } from './lib/api/tauri'

  onMount(() => {
    loadRecentFolders(); loadWorkspaces(); loadSettings(); loadRunners()

    let unlisten: (() => void) | null = null
    listen('app-close-requested', async () => {
      try {
        if (!get(hasUnsavedChanges)) {
          await forceExit()
          return
        }
        const confirmed = await showConfirm('You have unsaved changes. Close anyway?')
        if (confirmed) await forceExit()
      } catch (e) {
        console.error('[close-handler]', e)
      }
    }).then(fn => { unlisten = fn })

    return () => { unlisten?.() }
  })

  // Apply display settings as CSS variables on :root so the full UI reflects changes.
  $: {
    const ff = $settings.fontFamily === 'monospace'
      ? 'monospace'
      : `'${$settings.fontFamily}', monospace`
    document.documentElement.style.setProperty('--font-family', ff)
    document.documentElement.style.setProperty('--font-size', `${$settings.fontSize}px`)
    document.documentElement.style.setProperty('--line-height', $settings.lineHeight)
  }
</script>

<AppShell />
