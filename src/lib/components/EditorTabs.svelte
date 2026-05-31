<script lang="ts">
  import { openTabs, activeTabId } from '../stores/fileStore'

  function selectTab(id: string) {
    activeTabId.set(id)
  }

  function closeTab(id: string, e: Event) {
    e.stopPropagation()
    openTabs.update(tabs => tabs.filter(t => t.id !== id))
    activeTabId.update(current => {
      if (current !== id) return current
      const remaining = $openTabs.filter(t => t.id !== id)
      return remaining.at(-1)?.id ?? null
    })
  }
</script>

<div class="tabs-bar">
  {#if $openTabs.length === 0}
    <span class="no-tabs">No files open</span>
  {:else}
    {#each $openTabs as tab (tab.id)}
      <button
        class="tab"
        class:active={tab.id === $activeTabId}
        onclick={() => selectTab(tab.id)}
        onmousedown={(e) => e.preventDefault()}
        title={tab.path}
      >
        {#if tab.dirty}<span class="dirty">●</span>{/if}
        <span class="tab-name">{tab.name}</span>
        <span
          class="close"
          onclick={(e) => closeTab(tab.id, e)}
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') closeTab(tab.id, e) }}
          role="button"
          tabindex="-1"
          aria-label="Close {tab.name}"
        >×</span>
      </button>
    {/each}
  {/if}
</div>

<style>
  .tabs-bar {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    height: 36px;
    background: var(--bg-base);
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
    overflow-y: hidden;
    flex-shrink: 0;
  }

  .tabs-bar::-webkit-scrollbar { height: 2px; }
  .tabs-bar::-webkit-scrollbar-thumb { background: var(--border); }

  .no-tabs {
    display: flex;
    align-items: center;
    padding: 0 14px;
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-muted);
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 0 12px;
    height: 100%;
    background: none;
    border: none;
    border-right: 1px solid var(--border);
    color: var(--text-secondary);
    font-size: calc(var(--font-size) * 0.875);
    font-family: inherit;
    cursor: pointer;
    white-space: nowrap;
    min-width: 0;
    position: relative;
  }

  .tab:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  .tab.active {
    background: var(--tab-active);
    color: var(--text-primary);
    border-bottom: 2px solid var(--accent);
  }

  .dirty {
    color: var(--accent);
    font-size: 10px;
    flex-shrink: 0;
  }

  .tab-name {
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 140px;
  }

  .close {
    color: var(--text-muted);
    font-size: 16px;
    line-height: 1;
    flex-shrink: 0;
    padding: 0 2px;
    border-radius: 2px;
  }

  .close:hover {
    color: var(--text-primary);
    background: var(--bg-hover);
  }
</style>
