<script lang="ts">
  import { get } from 'svelte/store'
  import { EditorView } from '@codemirror/view'
  import { activeTab } from '../stores/fileStore'
  import { rightPanelOpen } from '../stores/uiStore'
  import { activeEditorView } from '../stores/editorStore'
  import { getWordCount, getCharCount, getLineCount } from '../utils/textStats'
  import { isMarkdown } from '../utils/fileTypes'

  interface Heading {
    level: number
    text: string
    lineIndex: number  // 0-based
  }

  function parseHeadings(content: string): Heading[] {
    const lines = content.split('\n')
    const result: Heading[] = []
    const re = /^(#{1,4})\s+(.+)$/
    lines.forEach((line, i) => {
      const m = re.exec(line)
      if (m) result.push({ level: m[1].length, text: m[2].trim(), lineIndex: i })
    })
    return result
  }

  function scrollToHeading(heading: Heading) {
    const view = get(activeEditorView)
    if (!view) return
    const line = view.state.doc.line(heading.lineIndex + 1)
    view.dispatch({ effects: EditorView.scrollIntoView(line.from, { y: 'start' }) })
    view.focus()
  }

  const isMd = $derived($activeTab ? isMarkdown($activeTab.name) : false)
  const headings = $derived(isMd && $activeTab ? parseHeadings($activeTab.content) : null)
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
        {#if !isMd}
          <p class="muted">Open a markdown file.</p>
        {:else if headings && headings.length > 0}
          <ul class="outline-list">
            {#each headings as heading (heading.lineIndex)}
              <li>
                <button
                  class="outline-item"
                  style="padding-left: {(heading.level - 1) * 12}px"
                  onclick={() => scrollToHeading(heading)}
                  title={heading.text}
                >
                  {heading.text}
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="muted">No headings found.</p>
        {/if}
      </section>
    {/if}
  </div>
</div>

<style>
  .helper-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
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
    min-height: 0;
    padding: 10px;
  }

  .empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px 0;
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

  /* ── Outline ── */
  .outline-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .outline-item {
    display: block;
    width: 100%;
    background: none;
    border: none;
    color: var(--text-secondary);
    font-size: calc(var(--font-size) * 0.8);
    font-family: inherit;
    cursor: pointer;
    padding-top: 3px;
    padding-bottom: 3px;
    padding-right: 4px;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border-radius: 2px;
  }

  .outline-item:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }
</style>
