<script lang="ts">
  import { onMount } from 'svelte'
  import { settingsOpen } from '../stores/uiStore'
  import { workspaces, activeWorkspace, persistWorkspaces } from '../stores/workspaceStore'
  import { settings, persistSettings } from '../stores/settingsStore'
  import { openFolderDialog } from '../api/tauri'
  import type { AppSettings, RunnerEntry, Workspace } from '../types/app'
  import { trapFocus } from '../utils/focusTrap'
  import { runnerConfig, DEFAULT_RUNNERS, persistRunners } from '../stores/runnerStore'

  let modalEl: HTMLDivElement

  onMount(() => {
    modalEl?.querySelector<HTMLElement>('button, input, select')?.focus()
  })

  let renamingId: string | null = null
  let renameValue = ''

  function focusEl(node: HTMLElement) { node.focus() }

  function close() { settingsOpen.set(false) }

  // Runner config editing
  const ALL_EXTS = ['py', 'js', 'ts', 'rs', 'cpp', 'c', 'ps1', 'bat', 'html']

  let editingExt: string | null = null
  let editingValue = ''

  function getRunnerCommand(ext: string): string {
    return $runnerConfig.find(r => r.ext === ext)?.command ?? DEFAULT_RUNNERS[ext] ?? ''
  }

  function isRunnerOverridden(ext: string): boolean {
    const entry = $runnerConfig.find(r => r.ext === ext)
    return entry !== undefined && entry.command !== DEFAULT_RUNNERS[ext]
  }

  function startEdit(ext: string) {
    editingExt = ext
    editingValue = getRunnerCommand(ext)
  }

  async function commitEdit() {
    if (!editingExt) return
    const ext = editingExt
    editingExt = null
    const trimmed = editingValue.trim()
    const defaultCmd = DEFAULT_RUNNERS[ext] ?? ''
    if (!trimmed || trimmed === defaultCmd) {
      runnerConfig.update(r => r.filter(e => e.ext !== ext))
    } else {
      runnerConfig.update(r => {
        const idx = r.findIndex(e => e.ext === ext)
        if (idx >= 0) {
          const copy = [...r]
          copy[idx] = { ext, command: trimmed }
          return copy
        }
        return [...r, { ext, command: trimmed }]
      })
    }
    await persistRunners()
  }

  async function resetRunner(ext: string) {
    runnerConfig.update(r => r.filter(e => e.ext !== ext))
    await persistRunners()
  }

  function handleEditKey(e: KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); commitEdit() }
    if (e.key === 'Escape') { e.stopPropagation(); editingExt = null }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      if (renamingId) { renamingId = null; return }
      if (editingExt !== null) { editingExt = null; return }
      close(); return
    }
    trapFocus(e, modalEl)
  }

  async function addWorkspace() {
    const picked = await openFolderDialog()
    if (!picked) return
    const name = picked.replace(/\\/g, '/').split('/').filter(Boolean).at(-1) ?? picked
    const ws: Workspace = {
      id: crypto.randomUUID(),
      name,
      path: picked,
      pinned: false,
    }
    workspaces.update(list => [...list, ws])
    await persistWorkspaces()
  }

  function startRename(ws: Workspace) {
    renamingId = ws.id
    renameValue = ws.name
  }

  async function commitRename(id: string) {
    const trimmed = renameValue.trim()
    if (trimmed) {
      workspaces.update(list =>
        list.map(w => w.id === id ? { ...w, name: trimmed } : w)
      )
      await persistWorkspaces()
    }
    renamingId = null
  }

  function handleRenameKey(e: KeyboardEvent, id: string) {
    if (e.key === 'Enter') { e.preventDefault(); commitRename(id) }
    if (e.key === 'Escape') { renamingId = null }
  }

  async function updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    settings.update(s => ({ ...s, [key]: value }))
    await persistSettings()
  }

  async function removeWorkspace(ws: Workspace) {
    if (!confirm(`Remove workspace "${ws.name}"?`)) return
    workspaces.update(list => list.filter(w => w.id !== ws.id))
    if ($activeWorkspace?.id === ws.id) activeWorkspace.set(null)
    await persistWorkspaces()
  }
</script>

<div class="overlay" role="presentation" onclick={close} onkeydown={handleKeydown}>
  <div class="modal" bind:this={modalEl} onclick={(e) => e.stopPropagation()} onkeydown={handleKeydown} role="dialog" aria-modal="true" aria-label="Settings" tabindex="-1">
    <div class="modal-header">
      <span class="modal-title">Settings</span>
      <button class="icon-btn" onclick={close}>×</button>
    </div>

    <div class="modal-body">
      <section class="settings-section">
        <div class="section-label">Display</div>

        <div class="setting-row">
          <span class="setting-label">Font Size</span>
          <div class="setting-control">
            <input
              type="range" min="12" max="24" step="1"
              value={$settings.fontSize}
              oninput={(e) => updateSetting('fontSize', parseInt((e.target as HTMLInputElement).value))}
            />
            <span class="setting-value">{$settings.fontSize}px</span>
          </div>
        </div>

        <div class="setting-row">
          <span class="setting-label">Font Family</span>
          <select
            value={$settings.fontFamily}
            onchange={(e) => updateSetting('fontFamily', (e.target as HTMLSelectElement).value)}
          >
            <option value="Consolas">Consolas</option>
            <option value="Cascadia Code">Cascadia Code</option>
            <option value="JetBrains Mono">JetBrains Mono</option>
            <option value="Fira Code">Fira Code</option>
            <option value="monospace">monospace</option>
          </select>
        </div>

        <div class="setting-row">
          <span class="setting-label">Line Height</span>
          <div class="lh-options">
            {#each [['1.4', 'Compact'], ['1.6', 'Normal'], ['1.8', 'Relaxed']] as [val, label]}
              <button
                class="lh-btn"
                class:active={$settings.lineHeight === val}
                onclick={() => updateSetting('lineHeight', val)}
              >{label}</button>
            {/each}
          </div>
        </div>
      </section>

      <section class="settings-section">
        <div class="section-label">Workspaces</div>

        {#if $workspaces.length === 0}
          <p class="muted">No workspaces yet. Add one below.</p>
        {:else}
          <ul class="workspace-list">
            {#each $workspaces as ws (ws.id)}
              <li class="workspace-row">
                {#if renamingId === ws.id}
                  <input
                    class="rename-input"
                    bind:value={renameValue}
                    onblur={() => commitRename(ws.id)}
                    onkeydown={(e) => handleRenameKey(e, ws.id)}
                    use:focusEl
                  />
                {:else}
                  <span class="ws-name">{ws.name}</span>
                {/if}
                <span class="ws-path" title={ws.path}>{ws.path}</span>
                <div class="ws-actions">
                  {#if renamingId !== ws.id}
                    <button class="action-btn" onclick={() => startRename(ws)}>Rename</button>
                  {/if}
                  <button class="action-btn danger" onclick={() => removeWorkspace(ws)}>Remove</button>
                </div>
              </li>
            {/each}
          </ul>
        {/if}

        <div class="add-workspace">
          <button class="add-btn" onclick={addWorkspace}>+ Add Workspace</button>
        </div>
      </section>
      <section class="settings-section">
        <div class="section-label">Runner Config</div>
        <p class="runner-hint"><code>$FILE</code> = full path &nbsp;·&nbsp; <code>$FILE_NO_EXT</code> = path without extension</p>
        <ul class="runner-list">
          {#each ALL_EXTS as ext}
            <li class="runner-row">
              <code class="runner-ext">.{ext}</code>
              {#if editingExt === ext}
                <input
                  class="runner-input"
                  bind:value={editingValue}
                  onkeydown={handleEditKey}
                  onblur={commitEdit}
                  use:focusEl
                />
              {:else}
                <span
                  class="runner-cmd"
                  class:overridden={isRunnerOverridden(ext)}
                  title={getRunnerCommand(ext)}
                >{getRunnerCommand(ext)}</span>
              {/if}
              <div class="runner-actions">
                {#if editingExt !== ext}
                  <button class="action-btn" onclick={() => startEdit(ext)}>Edit</button>
                  {#if isRunnerOverridden(ext)}
                    <button class="action-btn danger" onclick={() => resetRunner(ext)}>Reset</button>
                  {/if}
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      </section>
    </div>

    <div class="modal-footer">
      <button class="close-btn" onclick={close}>Close</button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    width: 520px;
    max-width: 90vw;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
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
    flex-shrink: 0;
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
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  .modal-footer {
    padding: 10px 14px;
    border-top: 1px solid var(--border);
    display: flex;
    justify-content: flex-end;
    flex-shrink: 0;
  }

  .settings-section {
    margin-bottom: 24px;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 7px 0;
    border-bottom: 1px solid var(--border);
  }

  .setting-label {
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-secondary);
    flex-shrink: 0;
    min-width: 88px;
  }

  .setting-control {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
  }

  .setting-control input[type="range"] {
    flex: 1;
    accent-color: var(--accent);
    cursor: pointer;
  }

  .setting-value {
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-muted);
    min-width: 32px;
    text-align: right;
    flex-shrink: 0;
  }

  select {
    flex: 1;
    background: var(--bg-base);
    border: 1px solid var(--border);
    color: var(--text-primary);
    font-size: calc(var(--font-size) * 0.875);
    font-family: inherit;
    padding: 3px 6px;
    border-radius: 3px;
    cursor: pointer;
    outline: none;
  }

  select:focus { border-color: var(--accent); }

  .lh-options {
    display: flex;
    gap: 4px;
    flex: 1;
  }

  .lh-btn {
    flex: 1;
    background: none;
    border: 1px solid var(--border);
    color: var(--text-secondary);
    cursor: pointer;
    font-size: calc(var(--font-size) * 0.8);
    font-family: inherit;
    padding: 3px 0;
    border-radius: 3px;
  }

  .lh-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

  .lh-btn.active {
    border-color: var(--accent);
    color: var(--accent);
  }

  .section-label {
    font-size: 10px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 10px;
  }

  .workspace-list {
    list-style: none;
    margin-bottom: 12px;
  }

  .workspace-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid var(--border);
  }

  .ws-name {
    font-size: 13px;
    color: var(--text-primary);
    flex-shrink: 0;
    min-width: 80px;
  }

  .ws-path {
    font-size: 11px;
    color: var(--text-muted);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ws-actions {
    flex-shrink: 0;
    display: flex;
    gap: 4px;
  }

  .rename-input {
    flex-shrink: 0;
    min-width: 80px;
    max-width: 160px;
    background: var(--bg-base);
    border: 1px solid var(--accent);
    color: var(--text-primary);
    font-size: 13px;
    font-family: inherit;
    padding: 1px 6px;
    border-radius: 3px;
    outline: none;
  }

  .action-btn {
    background: none;
    border: 1px solid var(--border);
    color: var(--text-secondary);
    cursor: pointer;
    font-size: 11px;
    font-family: inherit;
    padding: 2px 8px;
    border-radius: 3px;
  }

  .action-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

  .action-btn.danger:hover {
    border-color: var(--accent);
    color: var(--accent);
    background: none;
  }

  .add-workspace { margin-top: 12px; }

  .add-btn {
    background: none;
    border: 1px solid var(--border);
    color: var(--text-secondary);
    cursor: pointer;
    font-size: 12px;
    font-family: inherit;
    padding: 5px 12px;
    border-radius: 4px;
  }

  .add-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

  .muted {
    font-size: 12px;
    color: var(--text-muted);
    margin-bottom: 12px;
  }

  .close-btn {
    background: none;
    border: 1px solid var(--border);
    color: var(--text-secondary);
    cursor: pointer;
    font-size: 12px;
    font-family: inherit;
    padding: 5px 14px;
    border-radius: 4px;
  }

  .close-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  /* ── Runner Config ── */
  .runner-hint {
    font-size: 11px;
    color: var(--text-muted);
    margin-bottom: 10px;
  }

  .runner-hint code {
    color: var(--text-secondary);
    background: var(--bg-base);
    border: 1px solid var(--border);
    border-radius: 2px;
    padding: 0 3px;
    font-family: inherit;
    font-size: 11px;
  }

  .runner-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .runner-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--border);
    min-height: 30px;
  }

  .runner-ext {
    font-size: 11px;
    color: var(--text-muted);
    font-family: inherit;
    flex-shrink: 0;
    width: 36px;
  }

  .runner-cmd {
    flex: 1;
    font-size: 11px;
    color: var(--text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .runner-cmd.overridden {
    color: var(--accent);
  }

  .runner-input {
    flex: 1;
    min-width: 0;
    background: var(--bg-base);
    border: 1px solid var(--accent);
    border-radius: 2px;
    color: var(--text-primary);
    font-family: inherit;
    font-size: 11px;
    padding: 2px 5px;
    outline: none;
  }

  .runner-actions {
    flex-shrink: 0;
    display: flex;
    gap: 4px;
  }
</style>
