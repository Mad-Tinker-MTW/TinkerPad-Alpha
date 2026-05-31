<script lang="ts">
  import { onMount } from 'svelte'
  import { get } from 'svelte/store'
  import {
    commandPaletteOpen,
    settingsOpen,
    workspaceSwitcherOpen,
    editorMode,
    sidebarOpen,
  } from '../stores/uiStore'
  import { activeTabId, activeTab, saveTab, saveAllTabs, saveTabAs, newTab } from '../stores/fileStore'
  import { openFolder } from '../stores/workspaceStore'
  import { openFolderDialog, exportHtml, exportPdf } from '../api/tauri'
  import { buildHtmlDocument, htmlDefaultName, pdfDefaultName } from '../utils/htmlExport'
  import type { EditorMode } from '../types/app'

  interface PaletteCommand {
    id: string
    label: string
    hint?: string
    action: () => void | Promise<void>
    disabled?: boolean
  }

  const commands: PaletteCommand[] = [
    {
      id: 'open-folder',
      label: 'Open Folder',
      hint: 'Ctrl+O',
      action: async () => {
        const path = await openFolderDialog()
        if (path) await openFolder(path)
      },
    },
    {
      id: 'new-file',
      label: 'New File',
      hint: 'Ctrl+N',
      action: () => newTab(),
    },
    {
      id: 'save',
      label: 'Save',
      hint: 'Ctrl+S',
      action: () => { const id = get(activeTabId); if (id) saveTab(id) },
    },
    {
      id: 'save-all',
      label: 'Save All',
      hint: 'Ctrl+Shift+S',
      action: () => saveAllTabs(),
    },
    {
      id: 'save-as',
      label: 'Save As',
      hint: 'Ctrl+Shift+A',
      action: () => { const id = get(activeTabId); if (id) saveTabAs(id) },
    },
    {
      id: 'switch-workspace',
      label: 'Switch Workspace',
      hint: 'Ctrl+Shift+W',
      action: () => workspaceSwitcherOpen.set(true),
    },
    {
      id: 'toggle-preview',
      label: 'Toggle Preview Mode',
      hint: 'Ctrl+\\',
      action: () => {
        const cycle: Record<string, EditorMode> = {
          raw: 'split', split: 'preview', preview: 'raw', focus: 'raw',
        }
        editorMode.update(m => cycle[m] ?? 'split')
      },
    },
    {
      id: 'toggle-sidebar',
      label: 'Toggle Sidebar',
      hint: 'Ctrl+`',
      action: () => sidebarOpen.update(v => !v),
    },
    {
      id: 'open-settings',
      label: 'Open Settings',
      hint: 'Ctrl+,',
      action: () => settingsOpen.set(true),
    },
    {
      id: 'export-html',
      label: 'Export HTML',
      action: async () => {
        const tab = get(activeTab)
        if (!tab) return
        const html = buildHtmlDocument(tab.name, tab.content)
        await exportHtml(htmlDefaultName(tab.name), html)
      },
    },
    {
      id: 'export-pdf',
      label: 'Export PDF',
      action: async () => {
        const tab = get(activeTab)
        if (!tab) return
        const html = buildHtmlDocument(tab.name, tab.content)
        await exportPdf(pdfDefaultName(tab.name), html)
      },
    },
    {
      id: 'run-file',
      label: 'Run File',
      hint: 'Ctrl+Shift+R',
      action: () => {},
      disabled: true,
    },
  ]

  let query = $state('')
  let selectedIndex = $state(0)
  let inputEl: HTMLInputElement
  let listEl: HTMLDivElement

  const filtered = $derived(
    query.trim() === ''
      ? commands
      : commands.filter(c =>
          c.label.toLowerCase().includes(query.toLowerCase().trim())
        )
  )

  // Scroll selected item into view after DOM update
  $effect(() => {
    selectedIndex  // track
    listEl?.querySelector<HTMLElement>('.result-item.selected')
      ?.scrollIntoView({ block: 'nearest' })
  })

  onMount(() => inputEl?.focus())

  function close() { commandPaletteOpen.set(false) }

  function execute(cmd: PaletteCommand) {
    if (cmd.disabled) return
    close()
    cmd.action()
  }

  function handleKeydown(e: KeyboardEvent) {
    // Block all keys from reaching AppShell while palette is open
    e.stopPropagation()

    if (e.key === 'Escape') { close(); return }
    if (e.key === 'Tab') { e.preventDefault(); return }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (filtered.length > 0)
        selectedIndex = (selectedIndex + 1) % filtered.length
      return
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (filtered.length > 0)
        selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length
      return
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      const cmd = filtered[selectedIndex]
      if (cmd) execute(cmd)
    }
  }
</script>

<div
  class="overlay"
  role="presentation"
  onclick={close}
  onkeydown={handleKeydown}
>
  <div
    class="palette"
    role="dialog"
    aria-modal="true"
    aria-label="Command palette"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={handleKeydown}
  >
    <input
      bind:this={inputEl}
      bind:value={query}
      class="palette-input"
      placeholder="Type a command..."
      onkeydown={handleKeydown}
      oninput={() => { selectedIndex = 0 }}
      autocomplete="off"
      spellcheck={false}
    />

    <div class="results" bind:this={listEl}>
      {#if filtered.length === 0}
        <div class="result-empty">No commands match.</div>
      {:else}
        {#each filtered as cmd, i (cmd.id)}
          <button
            class="result-item"
            class:selected={i === selectedIndex}
            class:disabled={cmd.disabled}
            onclick={() => execute(cmd)}
            onmouseenter={() => { selectedIndex = i }}
            tabindex="-1"
            type="button"
          >
            <span class="result-label">{cmd.label}</span>
            {#if cmd.disabled}
              <span class="result-badge">soon</span>
            {:else if cmd.hint}
              <span class="result-hint">{cmd.hint}</span>
            {/if}
          </button>
        {/each}
      {/if}
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 80px;
    z-index: 100;
  }

  .palette {
    width: 520px;
    max-width: 90vw;
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  }

  .palette-input {
    width: 100%;
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--border);
    color: var(--text-primary);
    font-size: 14px;
    font-family: inherit;
    padding: 12px 16px;
    outline: none;
  }

  .palette-input::placeholder { color: var(--text-muted); }

  .results {
    min-height: 48px;
    max-height: 360px;
    overflow-y: auto;
  }

  .result-empty {
    padding: 16px;
    font-size: 12px;
    color: var(--text-muted);
    text-align: center;
  }

  .result-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 9px 16px;
    background: none;
    border: none;
    border-bottom: 1px solid transparent;
    color: var(--text-primary);
    font-size: 13px;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
  }

  .result-item:hover,
  .result-item.selected {
    background: var(--bg-hover);
  }

  .result-item.selected {
    border-left: 2px solid var(--accent);
    padding-left: 14px;
  }

  .result-item.disabled {
    color: var(--text-muted);
    cursor: default;
  }

  .result-item.disabled.selected {
    border-left-color: var(--text-muted);
  }

  .result-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .result-hint {
    font-size: 11px;
    color: var(--text-muted);
    margin-left: 12px;
    flex-shrink: 0;
    font-family: inherit;
  }

  .result-badge {
    font-size: 10px;
    color: var(--text-muted);
    background: var(--bg-base);
    border: 1px solid var(--border);
    border-radius: 3px;
    padding: 1px 5px;
    margin-left: 12px;
    flex-shrink: 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
</style>
