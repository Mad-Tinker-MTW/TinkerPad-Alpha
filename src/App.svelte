<script lang="ts">
  import { onMount } from 'svelte'
  import AppShell from './lib/components/AppShell.svelte'
  import { loadRecentFolders, loadWorkspaces } from './lib/stores/workspaceStore'
  import { settings, loadSettings } from './lib/stores/settingsStore'

  onMount(() => { loadRecentFolders(); loadWorkspaces(); loadSettings() })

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
