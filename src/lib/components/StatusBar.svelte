<script lang="ts">
  import { activeWorkspace } from '../stores/workspaceStore'
  import { activeTab, saveError, saveConfirm } from '../stores/fileStore'
  import { editorMode, sidebarOpen, rightPanelOpen, settingsOpen, workspaceSwitcherOpen, outputPanelOpen, commandPaletteOpen } from '../stores/uiStore'
  import { isRunnable, runActiveFile } from '../stores/outputStore'

  const modeLabel: Record<string, string> = {
    raw: 'Raw',
    split: 'Split',
    preview: 'Preview',
    focus: 'Focus'
  }

  $: canRun = !!$activeTab?.path && isRunnable($activeTab.name)
</script>

<div class="status-bar">
  <div class="left">
    <button class="status-btn" onmousedown={(e) => e.preventDefault()} onclick={() => workspaceSwitcherOpen.set(true)} title="Switch workspace (Ctrl+Shift+W)">
      {$activeWorkspace?.name ?? 'No Workspace'}
    </button>
    {#if $activeTab}
      <span class="sep">›</span>
      <span class="file-name">{$activeTab.name}{$activeTab.dirty ? ' ●' : ''}</span>
    {/if}
    {#if $saveConfirm}
      <span class="save-confirm">Saved</span>
    {/if}
    {#if $saveError}
      <span class="save-error">{$saveError}</span>
    {/if}
  </div>

  <div class="right">
    {#if canRun}
      <button class="status-btn run-btn" onclick={() => runActiveFile()} title="Run file (Ctrl+Shift+R)">
        ▶ Run
      </button>
    {/if}
    <button class="status-btn" onmousedown={(e) => e.preventDefault()} onclick={() => outputPanelOpen.update(v => !v)} title="Toggle output panel (Ctrl+`)">
      Output
    </button>
    <button class="status-btn" onmousedown={(e) => e.preventDefault()} onclick={() => sidebarOpen.update(v => !v)} title="Toggle sidebar">
      Sidebar
    </button>
    <button class="status-btn" onmousedown={(e) => e.preventDefault()} onclick={() => rightPanelOpen.update(v => !v)} title="Toggle info panel">
      Info
    </button>
    <button class="status-btn mode-btn" onclick={() => {
      editorMode.update(m => {
        const cycle: Record<string, 'raw' | 'split' | 'preview'> = { raw: 'split', split: 'preview', preview: 'raw', focus: 'raw' }
        return cycle[m] ?? 'split'
      })
    }} title="Toggle preview mode (Ctrl+\)">
      {modeLabel[$editorMode]}
    </button>
    <!-- svelte-ignore a11y_accesskey -->
    <button class="status-btn" onmousedown={(e) => e.preventDefault()} onclick={() => commandPaletteOpen.update(v => !v)} accesskey="p" title="Command palette (Ctrl+P / Alt+P)">
      ⌘
    </button>
    <!-- svelte-ignore a11y_accesskey -->
    <button class="status-btn" onmousedown={(e) => e.preventDefault()} onclick={() => settingsOpen.set(true)} accesskey="," title="Settings (Ctrl+, / Alt+,)">
      ⚙
    </button>
  </div>
</div>

<style>
  .status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 24px;
    padding: 0 8px;
    background: var(--status-bg);
    border-top: 1px solid var(--border);
    flex-shrink: 0;
    font-size: calc(var(--font-size) * 0.8);
    color: var(--text-secondary);
  }

  .left,
  .right {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .sep {
    color: var(--text-muted);
    padding: 0 2px;
  }

  .file-name {
    color: var(--text-primary);
  }

  .status-btn {
    background: none;
    border: none;
    color: var(--text-secondary);
    font-size: calc(var(--font-size) * 0.8);
    font-family: inherit;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 3px;
    line-height: 1;
  }

  .status-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  .mode-btn {
    color: var(--accent);
  }

  .run-btn {
    color: #4caf50;
  }

  .run-btn:hover {
    color: #4caf50;
  }

  .save-confirm {
    color: #4caf50;
    font-size: calc(var(--font-size) * 0.8);
    padding: 0 6px;
    cursor: default;
    animation: save-fade 2s ease-out forwards;
  }

  @keyframes save-fade {
    0%   { opacity: 1; }
    60%  { opacity: 1; }
    100% { opacity: 0; }
  }

  .save-error {
    color: var(--accent);
    font-size: calc(var(--font-size) * 0.8);
    padding: 0 6px;
    cursor: default;
  }
</style>
