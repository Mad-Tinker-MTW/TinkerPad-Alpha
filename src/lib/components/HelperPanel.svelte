<script lang="ts">
  import { activeTab } from '../stores/fileStore'
  import { rightPanelOpen } from '../stores/uiStore'
  import { getWordCount, getCharCount, getLineCount } from '../utils/textStats'
</script>

<div class="helper-panel">
  <header class="panel-header">
    <span class="panel-title">Info</span>
    <button class="icon-btn" title="Close panel" onclick={() => rightPanelOpen.set(false)}>×</button>
  </header>

  <div class="panel-body">
    {#if !$activeTab}
      <div class="empty-state">
        <p>No file open.</p>
      </div>
    {:else}
      <section class="section">
        <div class="section-label">Stats</div>
        <div class="stat-row"><span>Words</span><span>{getWordCount($activeTab.content)}</span></div>
        <div class="stat-row"><span>Chars</span><span>{getCharCount($activeTab.content)}</span></div>
        <div class="stat-row"><span>Lines</span><span>{getLineCount($activeTab.content)}</span></div>
      </section>
      <section class="section">
        <div class="section-label">Outline</div>
        <p class="muted">Coming in Task 16.</p>
      </section>
    {/if}
  </div>
</div>

<style>
  .helper-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    min-height: 36px;
  }

  .panel-title {
    font-size: calc(var(--font-size) * 0.8);
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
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

  .icon-btn:hover {
    color: var(--text-secondary);
    background: var(--bg-hover);
  }

  .panel-body {
    flex: 1;
    overflow-y: auto;
    padding: 10px;
  }

  .empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
  }

  .empty-state p {
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-muted);
  }

  .section {
    margin-bottom: 16px;
  }

  .section-label {
    font-size: calc(var(--font-size) * 0.75);
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 6px;
  }

  .stat-row {
    display: flex;
    justify-content: space-between;
    font-size: calc(var(--font-size) * 0.875);
    color: var(--text-secondary);
    padding: 2px 0;
  }

  .muted {
    font-size: calc(var(--font-size) * 0.8);
    color: var(--text-muted);
  }
</style>
