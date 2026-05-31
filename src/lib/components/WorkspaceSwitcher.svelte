<script lang="ts">
  import { onMount } from 'svelte'
  import { workspaceSwitcherOpen } from '../stores/uiStore'
  import { workspaces, activeWorkspace } from '../stores/workspaceStore'
  import { settingsOpen } from '../stores/uiStore'
  import { trapFocus } from '../utils/focusTrap'

  let modalEl: HTMLDivElement

  onMount(() => {
    modalEl?.querySelector<HTMLElement>('button, [tabindex]:not([tabindex="-1"])')?.focus()
  })

  function select(id: string) {
    const ws = $workspaces.find(w => w.id === id) ?? null
    activeWorkspace.set(ws)
    workspaceSwitcherOpen.set(false)
  }

  function close() { workspaceSwitcherOpen.set(false) }

  function openSettings() {
    workspaceSwitcherOpen.set(false)
    settingsOpen.set(true)
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') { close(); return }
    trapFocus(e, modalEl)
  }
</script>

<div class="overlay" role="presentation" onclick={close} onkeydown={handleKeydown}>
  <div class="modal" bind:this={modalEl} onclick={(e) => e.stopPropagation()} onkeydown={handleKeydown} role="dialog" aria-modal="true" aria-label="Switch workspace" tabindex="-1">
    <div class="modal-header">
      <span class="modal-title">Switch Workspace</span>
      <button class="icon-btn" onclick={close}>×</button>
    </div>

    <div class="modal-body">
      {#if $workspaces.length === 0}
        <div class="empty-state">
          <p>No workspaces yet.</p>
          <button class="link-btn" onclick={openSettings}>Add one in Settings</button>
        </div>
      {:else}
        <ul class="workspace-list">
          {#each $workspaces as ws (ws.id)}
            <li>
              <button
                class="workspace-item"
                class:active={ws.id === $activeWorkspace?.id}
                onclick={() => select(ws.id)}
              >
                <span class="ws-name">{ws.name}</span>
                <span class="ws-path">{ws.path}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <div class="modal-footer">
      <button class="link-btn" onclick={openSettings}>Manage workspaces</button>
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

  .modal {
    width: 440px;
    max-width: 90vw;
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
  }

  .modal-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .icon-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 18px;
    line-height: 1;
    padding: 0 2px;
    border-radius: 3px;
  }

  .icon-btn:hover { color: var(--text-primary); }

  .modal-body {
    max-height: 320px;
    overflow-y: auto;
  }

  .modal-footer {
    padding: 8px 14px;
    border-top: 1px solid var(--border);
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px;
    gap: 8px;
  }

  .empty-state p {
    font-size: 13px;
    color: var(--text-muted);
  }

  .workspace-list {
    list-style: none;
    padding: 6px 0;
  }

  .workspace-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    background: none;
    border: none;
    cursor: pointer;
    padding: 8px 14px;
    text-align: left;
    font-family: inherit;
  }

  .workspace-item:hover { background: var(--bg-hover); }

  .workspace-item.active { background: var(--bg-hover); }

  .ws-name {
    font-size: 13px;
    color: var(--text-primary);
  }

  .workspace-item.active .ws-name { color: var(--accent); }

  .ws-path {
    font-size: 11px;
    color: var(--text-muted);
    margin-top: 2px;
  }

  .link-btn {
    background: none;
    border: none;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
    font-family: inherit;
    text-decoration: underline;
    padding: 0;
  }

  .link-btn:hover { color: var(--text-primary); }
</style>
