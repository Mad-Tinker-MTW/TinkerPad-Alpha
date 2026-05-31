<script lang="ts">
  import { get } from 'svelte/store'
  import { searchInFolder } from '../api/tauri'
  import { readFile } from '../api/tauri'
  import { currentFolder } from '../stores/workspaceStore'
  import { openTabs, activeTabId } from '../stores/fileStore'
  import { pendingScrollLine } from '../stores/editorStore'
  import { getLanguage } from '../utils/fileTypes'
  import type { SearchMatch } from '../types/app'

  let query = $state('')
  let caseSensitive = $state(false)
  let useRegex = $state(false)
  let results = $state<SearchMatch[]>([])
  let searching = $state(false)
  let searchError = $state<string | null>(null)
  let searchedQuery = $state('')

  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  function onQueryInput() {
    if (debounceTimer) clearTimeout(debounceTimer)
    if (!query.trim()) {
      results = []
      searchError = null
      searchedQuery = ''
      return
    }
    debounceTimer = setTimeout(() => runSearch(), 350)
  }

  async function runSearch() {
    const folder = get(currentFolder)
    if (!folder || !query.trim()) return
    searching = true
    searchError = null
    try {
      results = await searchInFolder(folder, query, caseSensitive, useRegex)
      searchedQuery = query
    } catch (e) {
      searchError = String(e).replace(/^Error: /, '')
      results = []
    } finally {
      searching = false
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      if (debounceTimer) clearTimeout(debounceTimer)
      runSearch()
    }
  }

  // Group matches by file path
  type FileGroup = { filePath: string; fileName: string; relPath: string; matches: SearchMatch[] }

  function groupResults(matches: SearchMatch[]): FileGroup[] {
    const map = new Map<string, FileGroup>()
    const folder = get(currentFolder) ?? ''
    for (const m of matches) {
      if (!map.has(m.filePath)) {
        const rel = m.filePath.startsWith(folder)
          ? m.filePath.slice(folder.length).replace(/^[\\/]/, '')
          : m.filePath
        const fileName = m.filePath.split(/[\\/]/).at(-1) ?? m.filePath
        map.set(m.filePath, { filePath: m.filePath, fileName, relPath: rel, matches: [] })
      }
      map.get(m.filePath)!.matches.push(m)
    }
    return [...map.values()]
  }

  async function openResult(match: SearchMatch) {
    const existing = get(openTabs).find(t => t.path === match.filePath)
    if (existing) {
      activeTabId.set(existing.id)
    } else {
      try {
        const content = await readFile(match.filePath)
        const name = match.filePath.split(/[\\/]/).at(-1) ?? match.filePath
        const id = crypto.randomUUID()
        openTabs.update(tabs => [
          ...tabs,
          { id, path: match.filePath, name, content, savedContent: content, dirty: false, language: getLanguage(name) },
        ])
        activeTabId.set(id)
      } catch (e) {
        console.error('Failed to open file:', e)
        return
      }
    }
    pendingScrollLine.set(match.lineNumber)
  }

  function matchCount(): string {
    if (!searchedQuery) return ''
    const files = groupResults(results).length
    return `${results.length} match${results.length !== 1 ? 'es' : ''} in ${files} file${files !== 1 ? 's' : ''}`
  }

  $effect(() => {
    // Re-run search when toggles change (only if a query exists)
    caseSensitive; useRegex
    if (query.trim()) {
      if (debounceTimer) clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => runSearch(), 50)
    }
  })
</script>

<div class="search-panel">
  <div class="search-header">
    <div class="input-row">
      <input
        class="search-input"
        type="text"
        placeholder="Search in folder…"
        bind:value={query}
        oninput={onQueryInput}
        onkeydown={handleKeydown}
        spellcheck="false"
      />
    </div>
    <div class="toggle-row">
      <button
        class="toggle-btn"
        class:active={caseSensitive}
        title="Case Sensitive"
        onclick={() => caseSensitive = !caseSensitive}
      >Aa</button>
      <button
        class="toggle-btn"
        class:active={useRegex}
        title="Use Regular Expression"
        onclick={() => useRegex = !useRegex}
      >.*</button>
      {#if searching}
        <span class="status-msg">Searching…</span>
      {:else if searchError}
        <span class="status-msg error">{searchError}</span>
      {:else if searchedQuery}
        <span class="status-msg">{matchCount()}</span>
      {/if}
    </div>
  </div>

  <div class="results">
    {#if !get(currentFolder)}
      <div class="empty-msg">No folder open.</div>
    {:else if !searchedQuery && !searching}
      <div class="empty-msg">Type to search across all files.</div>
    {:else if results.length === 0 && searchedQuery && !searching && !searchError}
      <div class="empty-msg">No matches found.</div>
    {:else}
      {#each groupResults(results) as group (group.filePath)}
        <div class="file-group">
          <div class="file-header" title={group.filePath}>
            <span class="file-name">{group.fileName}</span>
            <span class="file-rel">{group.relPath !== group.fileName ? group.relPath : ''}</span>
            <span class="match-count">{group.matches.length}</span>
          </div>
          {#each group.matches as match (match.filePath + ':' + match.lineNumber + ':' + match.matchStart)}
            <button class="result-row" onclick={() => openResult(match)}>
              <span class="line-num">{match.lineNumber}</span>
              <span class="line-content">
                <span class="pre">{match.lineContent.slice(0, match.matchStart)}</span><span class="hl">{match.lineContent.slice(match.matchStart, match.matchEnd)}</span><span class="post">{match.lineContent.slice(match.matchEnd)}</span>
              </span>
            </button>
          {/each}
        </div>
      {/each}
    {/if}
  </div>
</div>

<style>
  .search-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .search-header {
    padding: 8px 8px 6px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .input-row {
    display: flex;
  }

  .search-input {
    flex: 1;
    background: var(--bg-base);
    border: 1px solid var(--border);
    border-radius: 3px;
    color: var(--text-primary);
    font-family: inherit;
    font-size: calc(var(--font-size) * 0.875);
    padding: 5px 8px;
    outline: none;
    min-width: 0;
  }

  .search-input:focus { border-color: var(--accent); }

  .toggle-row {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .toggle-btn {
    background: none;
    border: 1px solid transparent;
    border-radius: 3px;
    color: var(--text-muted);
    cursor: pointer;
    font-family: inherit;
    font-size: calc(var(--font-size) * 0.8);
    padding: 1px 5px;
    line-height: 1.4;
  }

  .toggle-btn:hover { color: var(--text-primary); background: var(--bg-hover); }
  .toggle-btn.active { color: var(--accent); border-color: var(--accent); }

  .status-msg {
    font-size: calc(var(--font-size) * 0.75);
    color: var(--text-muted);
    margin-left: 4px;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-msg.error { color: var(--accent); }

  /* ── Results ── */
  .results {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .results::-webkit-scrollbar { width: 4px; }
  .results::-webkit-scrollbar-thumb { background: var(--border); }

  .empty-msg {
    padding: 14px 12px;
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-muted);
  }

  .file-group {
    margin-bottom: 2px;
  }

  .file-header {
    display: flex;
    align-items: baseline;
    gap: 6px;
    padding: 5px 10px 3px;
    background: var(--bg-panel);
    position: sticky;
    top: 0;
    z-index: 1;
  }

  .file-name {
    font-size: calc(var(--font-size) * 0.8);
    font-weight: 600;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex-shrink: 0;
    max-width: 120px;
  }

  .file-rel {
    font-size: calc(var(--font-size) * 0.75);
    color: var(--text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
    min-width: 0;
  }

  .match-count {
    font-size: calc(var(--font-size) * 0.75);
    color: var(--text-muted);
    background: var(--bg-hover);
    border-radius: 8px;
    padding: 0 5px;
    flex-shrink: 0;
  }

  .result-row {
    display: flex;
    align-items: baseline;
    gap: 6px;
    width: 100%;
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    font-family: inherit;
    font-size: calc(var(--font-size) * 0.8);
    padding: 2px 10px 2px 10px;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
  }

  .result-row:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  .line-num {
    color: var(--text-muted);
    flex-shrink: 0;
    min-width: 28px;
    text-align: right;
    font-size: calc(var(--font-size) * 0.75);
  }

  .line-content {
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
  }

  .hl {
    color: var(--accent);
    font-weight: 600;
  }
</style>
