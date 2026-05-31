<script lang="ts">
  import { get } from 'svelte/store'
  import { tick } from 'svelte'
  import { openTabs, activeTabId, newTab } from '../stores/fileStore'
  import {
    currentFolder,
    fileTree,
    recentFolders,
    treeLoading,
    treeError,
    openFolder,
  } from '../stores/workspaceStore'
  import { settingsOpen } from '../stores/uiStore'
  import {
    openFolderDialog, readFile, showConfirm,
    createFile, createFolder, renamePath, deletePath, openInExplorer,
  } from '../api/tauri'
  import { readDirectory } from '../api/tauri'
  import { getLanguage, isSupported } from '../utils/fileTypes'
  import type { FileNode } from '../types/app'
  import ContextMenu from './ContextMenu.svelte'

  // Expanded directories
  let expanded = $state<Set<string>>(new Set())

  // Context menu state
  type CtxState = { x: number; y: number; node: FileNode }
  let ctxMenu = $state<CtxState | null>(null)

  // Inline rename state
  let renamingPath = $state<string | null>(null)
  let renameValue = $state('')

  function toggleDir(path: string) {
    expanded = new Set(
      expanded.has(path)
        ? [...expanded].filter(p => p !== path)
        : [...expanded, path]
    )
  }

  async function refreshTree() {
    const folder = get(currentFolder)
    if (!folder) return
    try {
      const tree = await readDirectory(folder)
      fileTree.set(tree)
    } catch (e) {
      console.error('Refresh failed:', e)
    }
  }

  async function handleOpenFolder() {
    const path = await openFolderDialog()
    if (path) {
      expanded = new Set()
      await openFolder(path)
      expanded = new Set([$currentFolder ?? ''])
    }
  }

  async function openFileInTab(path: string, name: string) {
    const existing = get(openTabs).find(t => t.path === path)
    if (existing) { activeTabId.set(existing.id); return }
    try {
      const content = await readFile(path)
      const id = crypto.randomUUID()
      openTabs.update(tabs => [...tabs, { id, path, name, content, savedContent: content, dirty: false, language: getLanguage(name) }])
      activeTabId.set(id)
    } catch (e) {
      console.error('Failed to open file:', e)
    }
  }

  async function handleFileClick(node: FileNode) {
    if (node.isDir) { toggleDir(node.path); return }
    if (!isSupported(node.name)) return
    await openFileInTab(node.path, node.name)
  }

  async function openRecent(path: string) {
    expanded = new Set()
    await openFolder(path)
  }

  function folderName(path: string): string {
    return path.split(/[\\/]/).filter(Boolean).at(-1) ?? path
  }

  function getParentDir(path: string): string | null {
    // Already at drive root (e.g. "Q:\" or "Q:/")
    if (/^[A-Za-z]:[/\\]?$/.test(path)) return null
    const lastSep = Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/'))
    if (lastSep <= 0) return null
    const parent = path.slice(0, lastSep)
    // Bare drive letter — return drive root with backslash so Windows sees a valid path
    if (/^[A-Za-z]:$/.test(parent)) return parent + '\\'
    return parent
  }

  async function navigateUp() {
    const parent = getParentDir($currentFolder ?? '')
    if (!parent) return
    expanded = new Set()
    await openFolder(parent)
  }

  // ── Context menu ─────────────────────────────────────────────────────────

  function handleContextMenu(e: MouseEvent, node: FileNode) {
    e.preventDefault()
    ctxMenu = { x: e.clientX, y: e.clientY, node }
  }

  // ── Rename ────────────────────────────────────────────────────────────────

  function startRename() {
    if (!ctxMenu) return
    const node = ctxMenu.node
    renamingPath = node.path
    renameValue = node.name
  }

  function handleRenameKey(e: KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); commitRename() }
    if (e.key === 'Escape') { renamingPath = null }
  }

  async function commitRename() {
    if (!renamingPath) return
    const oldPath = renamingPath
    const newName = renameValue.trim()
    const oldName = oldPath.split(/[\\/]/).at(-1) ?? ''
    renamingPath = null  // clear before await so blur is a no-op

    if (!newName || newName === oldName) return

    const lastSep = Math.max(oldPath.lastIndexOf('\\'), oldPath.lastIndexOf('/'))
    const sep = oldPath[lastSep]
    const newPath = oldPath.slice(0, lastSep) + sep + newName

    try {
      await renamePath(oldPath, newPath)
      openTabs.update(tabs => tabs.map(t =>
        t.path === oldPath ? { ...t, path: newPath, name: newName } : t
      ))
      await refreshTree()
    } catch (e) {
      console.error('Rename failed:', e)
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  async function handleDelete() {
    if (!ctxMenu) return
    await doDelete(ctxMenu.node)
  }

  // ── Copy path ─────────────────────────────────────────────────────────────

  async function handleCopyPath() {
    if (!ctxMenu) return
    await navigator.clipboard.writeText(ctxMenu.node.path)
  }

  // ── Open in Explorer ──────────────────────────────────────────────────────

  async function handleOpenInExplorer() {
    if (!ctxMenu) return
    await openInExplorer(ctxMenu.node.path, ctxMenu.node.isDir)
  }

  // ── New file ──────────────────────────────────────────────────────────────

  async function handleNewFile() {
    if (!ctxMenu) return
    const dir = ctxMenu.node.path
    const name = window.prompt('New file name:')
    if (!name?.trim()) return
    const trimmed = name.trim()
    const sep = dir.includes('\\') ? '\\' : '/'
    const newPath = dir + sep + trimmed
    try {
      await createFile(newPath)
      await refreshTree()
      await openFileInTab(newPath, trimmed)
    } catch (e) {
      console.error('Create file failed:', e)
    }
  }

  // ── New folder ────────────────────────────────────────────────────────────

  async function handleNewFolder() {
    if (!ctxMenu) return
    const dir = ctxMenu.node.path
    const name = window.prompt('New folder name:')
    if (!name?.trim()) return
    const sep = dir.includes('\\') ? '\\' : '/'
    const newPath = dir + sep + name.trim()
    try {
      await createFolder(newPath)
      expanded = new Set([...expanded, dir])
      await refreshTree()
    } catch (e) {
      console.error('Create folder failed:', e)
    }
  }

  // ── Delete (shared logic for context menu and keyboard) ───────────────────

  async function doDelete(node: FileNode) {
    const msg = node.isDir
      ? `Delete folder "${node.name}" and all its contents?`
      : `Delete "${node.name}"?`
    const confirmed = await showConfirm(msg)
    if (!confirmed) return
    try {
      await deletePath(node.path)
      openTabs.update(tabs => {
        if (node.isDir) {
          const prefix = node.path.replace(/[\\/]$/, '') + '\\'
          return tabs.filter(t => !t.path.startsWith(prefix) && t.path !== node.path)
        }
        return tabs.filter(t => t.path !== node.path)
      })
      const remaining = get(openTabs)
      const curActive = get(activeTabId)
      if (!remaining.find(t => t.id === curActive)) {
        activeTabId.set(remaining.length > 0 ? remaining[0].id : null)
      }
      await refreshTree()
    } catch (e) {
      console.error('Delete failed:', e)
    }
  }

  // ── Keyboard navigation ───────────────────────────────────────────────────

  let treeEl: HTMLDivElement

  function getAllTreeBtns(): HTMLElement[] {
    if (!treeEl) return []
    return Array.from(treeEl.querySelectorAll<HTMLElement>('button.node-btn, button.parent-nav-btn'))
  }

  function findNodeByPath(nodes: FileNode[], path: string): FileNode | null {
    for (const node of nodes) {
      if (node.path === path) return node
      if (node.isDir && node.children) {
        const found = findNodeByPath(node.children, path)
        if (found) return found
      }
    }
    return null
  }

  // Returns parent path (string), null if target is top-level, undefined if not found
  function findParentPath(nodes: FileNode[], target: string, parent: string | null = null): string | null | undefined {
    for (const node of nodes) {
      if (node.path === target) return parent
      if (node.isDir && node.children) {
        const result = findParentPath(node.children, target, node.path)
        if (result !== undefined) return result
      }
    }
    return undefined
  }

  async function handleTreeKeydown(e: KeyboardEvent) {
    const navKeys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'F2', 'Delete', 'ContextMenu']
    if (!navKeys.includes(e.key)) return

    const allBtns = getAllTreeBtns()
    const active = document.activeElement as HTMLElement
    const idx = allBtns.indexOf(active)
    if (idx === -1) return

    const dataPath = active.dataset.path
    const node = dataPath ? findNodeByPath($fileTree, dataPath) : null

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        allBtns[idx + 1]?.focus()
        break
      case 'ArrowUp':
        e.preventDefault()
        allBtns[idx - 1]?.focus()
        break
      case 'ArrowRight':
        if (!node?.isDir) break
        e.preventDefault()
        if (!expanded.has(node.path)) {
          toggleDir(node.path)
          await tick()
          const updated = getAllTreeBtns()
          const newIdx = updated.findIndex(b => b.dataset.path === node.path)
          updated[newIdx + 1]?.focus()
        } else {
          allBtns[idx + 1]?.focus()
        }
        break
      case 'ArrowLeft':
        if (!node) break
        e.preventDefault()
        if (node.isDir && expanded.has(node.path)) {
          toggleDir(node.path)
        } else {
          const parentPath = findParentPath($fileTree, node.path)
          if (typeof parentPath === 'string') {
            allBtns.find(b => b.dataset.path === parentPath)?.focus()
          }
        }
        break
      case 'F2':
        if (!node) break
        e.preventDefault()
        renamingPath = node.path
        renameValue = node.name
        break
      case 'Delete':
        if (!node) break
        e.preventDefault()
        await doDelete(node)
        break
      case 'ContextMenu':
        if (!node) break
        e.preventDefault()
        {
          const rect = active.getBoundingClientRect()
          ctxMenu = { x: rect.left, y: rect.bottom, node }
        }
        break
    }
  }
</script>

<div class="filetree" role="tree" tabindex="-1" bind:this={treeEl} onkeydown={handleTreeKeydown}>
  <header class="tree-header">
    <span class="folder-name" title={$currentFolder ?? ''}>
      {$currentFolder ? folderName($currentFolder) : 'No Folder Open'}
    </span>
    <div class="header-actions">
      <!-- svelte-ignore a11y_accesskey -->
      <button class="icon-btn" title="Open Folder (Alt+F)" onclick={handleOpenFolder} accesskey="f">📁</button>
      <!-- svelte-ignore a11y_accesskey -->
      <button class="icon-btn" title="New File (Alt+N)" onclick={newTab} accesskey="n">+</button>
      <button class="icon-btn" title="Settings" onclick={() => settingsOpen.set(true)}>⚙</button>
    </div>
  </header>

  <div class="tree-body">
    {#if $treeLoading}
      <div class="state-msg">Loading…</div>

    {:else if $treeError}
      <div class="state-msg error">{$treeError}</div>

    {:else if $fileTree.length > 0}
      {#if $currentFolder && getParentDir($currentFolder)}
        <button class="parent-nav-btn" onclick={navigateUp} title={getParentDir($currentFolder) ?? ''}>
          <span class="chevron">▸</span>
          <span class="node-name">..</span>
        </button>
      {/if}
      <ul class="node-list root">
        {#each $fileTree as node (node.path)}
          {@render treeNode(node, 0)}
        {/each}
      </ul>

    {:else if $currentFolder}
      {#if getParentDir($currentFolder)}
        <button class="parent-nav-btn" onclick={navigateUp} title={getParentDir($currentFolder) ?? ''}>
          <span class="chevron">▸</span>
          <span class="node-name">..</span>
        </button>
      {/if}
      <div class="state-msg">Empty folder.</div>

    {:else}
      <div class="empty-state">
        <p>No folder open.</p>
        <button class="link-btn" onclick={handleOpenFolder}>Open a folder</button>
        {#if $recentFolders.length > 0}
          <div class="recent-section">
            <p class="recent-label">Recent</p>
            {#each $recentFolders as path (path)}
              <button class="recent-item" onclick={() => openRecent(path)} title={path}>
                {folderName(path)}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>

  {#if $currentFolder && $recentFolders.length > 0}
    <div class="recent-bar">
      <span class="recent-label">Recent</span>
      {#each $recentFolders as path (path)}
        <button
          class="recent-item"
          class:active={path === $currentFolder}
          onclick={() => openRecent(path)}
          title={path}
        >{folderName(path)}</button>
      {/each}
    </div>
  {/if}
</div>

{#snippet treeNode(node: FileNode, depth: number)}
  <li class="node">
    {#if renamingPath === node.path}
      <div class="node-btn renaming" style="padding-left: {12 + depth * 14}px">
        {#if node.isDir}
          <span class="chevron">{expanded.has(node.path) ? '▾' : '▸'}</span>
        {:else}
          <span class="file-icon">·</span>
        {/if}
        <!-- svelte-ignore a11y_autofocus -->
        <input
          class="rename-input"
          bind:value={renameValue}
          autofocus
          onkeydown={handleRenameKey}
          onblur={commitRename}
        />
      </div>
    {:else}
      <button
        class="node-btn"
        class:dir={node.isDir}
        class:file={!node.isDir}
        style="padding-left: {12 + depth * 14}px"
        onclick={() => handleFileClick(node)}
        oncontextmenu={(e) => handleContextMenu(e, node)}
        title={node.path}
        data-path={node.path}
      >
        {#if node.isDir}
          <span class="chevron">{expanded.has(node.path) ? '▾' : '▸'}</span>
        {:else}
          <span class="file-icon">·</span>
        {/if}
        <span class="node-name">{node.name}</span>
      </button>
    {/if}

    {#if node.isDir && expanded.has(node.path) && node.children}
      <ul class="node-list">
        {#each node.children as child (child.path)}
          {@render treeNode(child, depth + 1)}
        {/each}
      </ul>
    {/if}
  </li>
{/snippet}

{#if ctxMenu}
  <ContextMenu
    x={ctxMenu.x}
    y={ctxMenu.y}
    isDir={ctxMenu.node.isDir}
    onrename={startRename}
    ondelete={handleDelete}
    oncopypath={handleCopyPath}
    onopeninexplorer={handleOpenInExplorer}
    onnewfile={handleNewFile}
    onnewfolder={handleNewFolder}
    onclose={() => ctxMenu = null}
  />
{/if}

<style>
  .filetree {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* ── Header ── */
  .tree-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 6px 0 10px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    min-height: 36px;
    gap: 4px;
  }

  .folder-name {
    font-size: calc(var(--font-size) * 0.8);
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }

  .header-actions {
    display: flex;
    gap: 2px;
    flex-shrink: 0;
  }

  .icon-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    padding: 3px 4px;
    font-size: 13px;
    line-height: 1;
    border-radius: 3px;
  }

  .icon-btn:hover {
    color: var(--text-secondary);
    background: var(--bg-hover);
  }

  /* ── Tree body ── */
  .tree-body {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    min-height: 0;
  }

  .tree-body::-webkit-scrollbar { width: 4px; }
  .tree-body::-webkit-scrollbar-thumb { background: var(--border); }

  /* ── State messages ── */
  .state-msg {
    padding: 12px 14px;
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-muted);
  }

  .state-msg.error {
    color: var(--accent);
  }

  /* ── Empty state ── */
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px 16px;
    gap: 8px;
    text-align: center;
  }

  .empty-state p {
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-muted);
  }

  .link-btn {
    background: none;
    border: none;
    color: var(--accent);
    cursor: pointer;
    font-size: calc(var(--font-size) * 0.875);
    font-family: inherit;
    text-decoration: underline;
    padding: 0;
  }

  .link-btn:hover { color: var(--text-primary); }

  /* ── Node list ── */
  .node-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .node-list.root {
    padding: 4px 0;
  }

  .node { margin: 0; }

  .node-btn {
    display: flex;
    align-items: center;
    gap: 5px;
    width: 100%;
    background: none;
    border: none;
    color: var(--text-secondary);
    font-size: calc(var(--font-size) * 0.875);
    font-family: inherit;
    cursor: pointer;
    padding-top: 3px;
    padding-bottom: 3px;
    padding-right: 10px;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
  }

  .node-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  .node-btn.dir { color: var(--text-secondary); }

  .node-btn.file { color: var(--text-secondary); }

  .node-btn.file:hover { color: var(--text-primary); }

  .chevron {
    font-size: 10px;
    color: var(--text-muted);
    flex-shrink: 0;
    width: 10px;
  }

  .file-icon {
    font-size: 10px;
    color: var(--text-muted);
    flex-shrink: 0;
    width: 10px;
    text-align: center;
  }

  .node-name {
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
  }

  .node-btn.renaming {
    display: flex;
    align-items: center;
    gap: 5px;
    padding-top: 2px;
    padding-bottom: 2px;
    padding-right: 6px;
  }

  .rename-input {
    flex: 1;
    background: var(--bg-base);
    border: 1px solid var(--accent);
    border-radius: 2px;
    color: var(--text-primary);
    font-family: inherit;
    font-size: calc(var(--font-size) * 0.875);
    padding: 1px 4px;
    outline: none;
    min-width: 0;
  }

  /* ── Recent bar at bottom ── */
  .recent-bar {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--border);
    padding: 6px 0 4px;
    max-height: 120px;
    overflow-y: auto;
    flex-shrink: 0;
  }

  .recent-label {
    font-size: calc(var(--font-size) * 0.75);
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 0 10px 4px;
  }

  .recent-section {
    display: flex;
    flex-direction: column;
    width: 100%;
    margin-top: 8px;
  }

  .recent-item {
    background: none;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    font-size: calc(var(--font-size) * 0.8);
    font-family: inherit;
    padding: 3px 10px;
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    border-radius: 0;
  }

  .recent-item:hover { color: var(--text-primary); background: var(--bg-hover); }
  .recent-item.active { color: var(--accent); }

  /* ── Parent directory navigation ── */
  .parent-nav-btn {
    display: flex;
    align-items: center;
    gap: 5px;
    width: 100%;
    background: none;
    border: none;
    border-bottom: 1px solid var(--border);
    color: var(--text-muted);
    font-size: calc(var(--font-size) * 0.875);
    font-family: inherit;
    cursor: pointer;
    padding: 3px 10px 3px 12px;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
  }

  .parent-nav-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }
</style>
