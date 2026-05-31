<script lang="ts">
  import { onMount } from 'svelte'
  import { get } from 'svelte/store'
  import FileTree from './FileTree.svelte'
  import SearchPanel from './SearchPanel.svelte'
  import EditorTabs from './EditorTabs.svelte'
  import EditorPane from './EditorPane.svelte'
  import MarkdownPreview from './MarkdownPreview.svelte'
  import HelperPanel from './HelperPanel.svelte'
  import StatusBar from './StatusBar.svelte'
  import CommandPalette from './CommandPalette.svelte'
  import WorkspaceSwitcher from './WorkspaceSwitcher.svelte'
  import WorkspaceSettings from './WorkspaceSettings.svelte'
  import WelcomePane from './WelcomePane.svelte'
  import OutputPanel from './OutputPanel.svelte'

  import {
    editorMode,
    sidebarOpen,
    rightPanelOpen,
    commandPaletteOpen,
    workspaceSwitcherOpen,
    settingsOpen,
    outputPanelOpen,
    sidebarTab,
  } from '../stores/uiStore'
  import { openTabs, activeTabId, activeTab, saveTab, saveAllTabs, saveTabAs, newTab, closeTab } from '../stores/fileStore'
  import { openFolder } from '../stores/workspaceStore'
  import { openFolderDialog } from '../api/tauri'
  import { isMarkdown } from '../utils/fileTypes'
  import { runActiveFile } from '../stores/outputStore'

  onMount(() => {
    function handleKey(e: KeyboardEvent) {
      const ctrl = e.ctrlKey
      const shift = e.shiftKey
      const key = e.key.toLowerCase()

      // Save / Save All / Save As
      if (ctrl && !shift && key === 's') { e.preventDefault(); if ($activeTabId) saveTab($activeTabId) }
      if (ctrl && shift && key === 's')  { e.preventDefault(); saveAllTabs() }
      if (ctrl && shift && key === 'a')  { e.preventDefault(); if ($activeTabId) saveTabAs($activeTabId) }

      // Search / Replace (delegated to CodeMirror when editor has focus)
      if (ctrl && !shift && key === 'f') { e.preventDefault() }
      if (ctrl && !shift && key === 'h') { e.preventDefault() }

      // New File
      if (ctrl && !shift && key === 'n') { e.preventDefault(); newTab() }

      // Open Folder
      if (ctrl && !shift && key === 'o') { e.preventDefault(); openFolderDialog().then(path => { if (path) openFolder(path) }) }

      // Close Tab
      if (ctrl && !shift && key === 'w') { e.preventDefault(); if ($activeTabId) closeTab($activeTabId) }

      // Next Tab (Ctrl+Tab — Tab key has no case, guard against no tabs)
      if (ctrl && e.key === 'Tab') {
        e.preventDefault()
        const tabs = get(openTabs)
        if (tabs.length > 1) {
          const idx = tabs.findIndex(t => t.id === get(activeTabId))
          activeTabId.set(tabs[(idx + 1) % tabs.length].id)
        }
      }

      // Settings / Workspace / Command Palette / Preview / Focus / Sidebar
      if (ctrl && e.key === ',')         { e.preventDefault(); settingsOpen.update(v => !v) }
      if (ctrl && shift && key === 'w')  { e.preventDefault(); workspaceSwitcherOpen.update(v => !v) }
      if (ctrl && key === 'p')           { e.preventDefault(); commandPaletteOpen.update(v => !v) }
      if (ctrl && e.key === '\\')        { e.preventDefault(); cycleMode() }
      if (ctrl && e.key === '`')         { e.preventDefault(); outputPanelOpen.update(v => !v) }
      if (ctrl && shift && key === 'r')  { e.preventDefault(); runActiveFile() }
      if (ctrl && shift && key === 'e')  { e.preventDefault(); toggleFocus() }
      if (ctrl && shift && key === 'f')  { e.preventDefault(); sidebarOpen.set(true); sidebarTab.set('search') }
    }

    document.addEventListener('keydown', handleKey, { capture: true })
    return () => document.removeEventListener('keydown', handleKey, { capture: true })
  })

  function cycleMode() {
    editorMode.update(m => {
      const cycle: Record<string, 'raw' | 'split' | 'preview'> = {
        raw: 'split',
        split: 'preview',
        preview: 'raw',
        focus: 'raw'
      }
      return cycle[m] ?? 'split'
    })
  }

  function toggleFocus() {
    editorMode.update(m => m === 'focus' ? 'raw' : 'focus')
  }
</script>

<div class="app-shell">
  <div class="main-area" class:focus-mode={$editorMode === 'focus'}>
    {#if $sidebarOpen && $editorMode !== 'focus'}
      <aside class="sidebar">
        <div class="sidebar-tabs">
          <button
            class="sidebar-tab"
            class:active={$sidebarTab === 'files'}
            onclick={() => sidebarTab.set('files')}
          >Files</button>
          <button
            class="sidebar-tab"
            class:active={$sidebarTab === 'search'}
            onclick={() => sidebarTab.set('search')}
          >Search</button>
        </div>
        {#if $sidebarTab === 'files'}
          <FileTree />
        {:else}
          <SearchPanel />
        {/if}
      </aside>
    {/if}

    <div class="center">
      <EditorTabs />
      <div class="editor-content">
        {#if $openTabs.length === 0}
          <WelcomePane />
        {:else}
          {@const activeMd = isMarkdown($activeTab?.name ?? '')}
          {#if ($editorMode === 'split' || $editorMode === 'preview') && activeMd}
            <MarkdownPreview />
          {/if}
          {#if $editorMode === 'raw' || $editorMode === 'split' || $editorMode === 'focus' || ($editorMode === 'preview' && !activeMd)}
            <EditorPane />
          {/if}
        {/if}
      </div>
    </div>

    {#if $rightPanelOpen && $editorMode !== 'focus'}
      <aside class="helper">
        <HelperPanel />
      </aside>
    {/if}
  </div>

  <OutputPanel />
  <StatusBar />
</div>

{#if $commandPaletteOpen}
  <CommandPalette />
{/if}

{#if $workspaceSwitcherOpen}
  <WorkspaceSwitcher />
{/if}

{#if $settingsOpen}
  <WorkspaceSettings />
{/if}

<style>
  /* LAYOUT GUARD - DO NOT REMOVE OR MODIFY THESE RULES
     Black screen is caused by flex height collapse.
     These rules are the critical chain:
     html, body { height: 100%; }
     .app-shell { height: 100vh; display: flex; flex-direction: column; }
     .main-area { flex: 1; display: flex; min-height: 0; }
     .center { flex: 1; display: flex; flex-direction: column; min-height: 0; }
     Any change to these breaks the layout. Do not touch them.
     ADDITIONAL RULE: flex children must use flex: 1; min-height: 0
     NOT height: 100% - height: 100% fails in WebView2 when parent
     height comes from flex algorithm. This applies to ALL components
     that are flex children: FileTree, EditorPane, HelperPanel, etc. */

  .app-shell {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
    background: var(--bg-base);
  }

  .main-area {
    display: flex;
    flex-direction: row;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .sidebar {
    width: 240px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--border);
    background: var(--bg-panel);
    overflow: hidden;
  }

  .sidebar-tabs {
    display: flex;
    flex-direction: row;
    flex-shrink: 0;
    border-bottom: 1px solid var(--border);
  }

  .sidebar-tab {
    flex: 1;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--text-muted);
    cursor: pointer;
    font-family: inherit;
    font-size: calc(var(--font-size) * 0.8);
    font-weight: 500;
    padding: 6px 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .sidebar-tab:hover { color: var(--text-secondary); background: var(--bg-hover); }
  .sidebar-tab.active { color: var(--text-primary); border-bottom-color: var(--accent); }

  .center {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  .editor-content {
    flex: 1;
    display: flex;
    flex-direction: row;
    min-height: 0;
    overflow: hidden;
  }

  .helper {
    width: 220px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-left: 1px solid var(--border);
    background: var(--bg-panel);
    overflow: hidden;
  }

  .focus-mode .center {
    max-width: 760px;
    margin: 0 auto;
    width: 100%;
  }
</style>
