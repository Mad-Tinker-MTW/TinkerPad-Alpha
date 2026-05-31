<script lang="ts">
  import { get } from 'svelte/store'
  import { activeTab, openTabs, activeTabId } from '../stores/fileStore'
  import { currentFolder, wikilinkTargets } from '../stores/workspaceStore'
  import { renderMarkdown, setWikilinkTargets } from '../utils/markdown'
  import { isMarkdown, getLanguage } from '../utils/fileTypes'
  import { readFile } from '../api/tauri'

  // Keep markdown-it wikilink plugin in sync with workspace targets
  $effect(() => {
    setWikilinkTargets($wikilinkTargets)
  })

  // Open the file named by a [[wikilink]] click
  async function openWikilink(targetName: string) {
    const targets = get(wikilinkTargets)
    const match = targets.find(t => t.name.toLowerCase() === targetName.toLowerCase())
    if (!match) return

    const existing = get(openTabs).find(t => t.path === match.path)
    if (existing) {
      activeTabId.set(existing.id)
      return
    }

    try {
      const content = await readFile(match.path)
      const fileName = match.path.split(/[\\/]/).at(-1) ?? match.name + '.md'
      const id = crypto.randomUUID()
      openTabs.update(tabs => [
        ...tabs,
        { id, path: match.path, name: fileName, content, savedContent: content, dirty: false, language: getLanguage(fileName) },
      ])
      activeTabId.set(id)
    } catch (e) {
      console.error('Failed to open wikilink:', e)
    }
  }

  function handleMouseDown(e: MouseEvent) {
    // Prevent focus steal when clicking a wikilink button
    if ((e.target as HTMLElement).classList.contains('wikilink')) {
      e.preventDefault()
    }
  }

  function handleClick(e: MouseEvent) {
    const el = e.target as HTMLElement
    if (!el.classList.contains('wikilink')) return
    e.preventDefault()
    const targetName = el.dataset.wikilink
    if (targetName) void openWikilink(targetName)
  }
</script>

<!-- No inert: wikilink clicks must reach the handler.
     onmousedown prevents focus steal for wikilink buttons specifically.
     The interactive elements are <button> elements rendered inside the HTML. -->
<div class="preview-pane">
  {#if !$activeTab}
    <div class="empty-state"><p>No file open.</p></div>
  {:else if !isMarkdown($activeTab.name)}
    <div class="empty-state"><p>Not a markdown file.</p></div>
  {:else}
    <div
      class="preview-content"
      role="document"
      onmousedown={handleMouseDown}
      onclick={handleClick}
      onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(e as unknown as MouseEvent) }}
    >
      {@html renderMarkdown($activeTab.content)}
    </div>
  {/if}
</div>

<style>
  .preview-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    background: var(--bg-panel);
    min-width: 0;
  }

  .empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
  }

  .empty-state p {
    font-size: 13px;
    color: var(--text-muted);
  }

  .preview-content {
    padding: 24px 32px;
    max-width: 800px;
    width: 100%;
    color: var(--text-primary);
    font-family: var(--font-family);
    font-size: var(--font-size);
    line-height: var(--line-height);
  }

  /* Headings */
  .preview-content :global(h1),
  .preview-content :global(h2),
  .preview-content :global(h3),
  .preview-content :global(h4),
  .preview-content :global(h5),
  .preview-content :global(h6) {
    color: var(--text-primary);
    margin: 1.4em 0 0.5em;
    line-height: 1.3;
    font-weight: 600;
  }
  .preview-content :global(h1) { font-size: 1.8em; border-bottom: 1px solid var(--border); padding-bottom: 0.3em; }
  .preview-content :global(h2) { font-size: 1.4em; border-bottom: 1px solid var(--border); padding-bottom: 0.2em; }
  .preview-content :global(h3) { font-size: 1.15em; }
  .preview-content :global(h4) { font-size: 1em; color: var(--text-secondary); }

  /* Paragraphs and spacing */
  .preview-content :global(p) { margin: 0.8em 0; }
  .preview-content :global(p:first-child) { margin-top: 0; }

  /* Links */
  .preview-content :global(a) { color: var(--accent); text-decoration: none; }
  .preview-content :global(a:hover) { text-decoration: underline; }

  /* Wikilinks */
  .preview-content :global(.wikilink) {
    background: none;
    border: none;
    color: var(--accent);
    cursor: pointer;
    font: inherit;
    padding: 0;
    text-decoration: underline;
    text-decoration-style: dotted;
  }
  .preview-content :global(.wikilink:hover) {
    text-decoration-style: solid;
  }
  .preview-content :global(.wikilink-broken) {
    color: #e06c75;
    text-decoration-color: #e06c75;
  }

  /* Inline code */
  .preview-content :global(code) {
    background: var(--bg-base);
    border: 1px solid var(--border);
    border-radius: 3px;
    padding: 1px 5px;
    font-size: 0.9em;
    color: #e06c75;
  }

  /* Code blocks */
  .preview-content :global(pre) {
    background: var(--bg-base);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 14px 16px;
    overflow-x: auto;
    margin: 1em 0;
  }
  .preview-content :global(pre code) {
    background: none;
    border: none;
    padding: 0;
    color: var(--text-primary);
    font-size: calc(var(--font-size) * 0.875);
  }

  /* Blockquote */
  .preview-content :global(blockquote) {
    border-left: 3px solid var(--accent);
    margin: 1em 0;
    padding: 4px 16px;
    color: var(--text-secondary);
    background: var(--bg-base);
    border-radius: 0 4px 4px 0;
  }
  .preview-content :global(blockquote p) { margin: 0.3em 0; }

  /* Lists */
  .preview-content :global(ul),
  .preview-content :global(ol) { padding-left: 1.6em; margin: 0.6em 0; }
  .preview-content :global(li) { margin: 0.25em 0; }
  .preview-content :global(li p) { margin: 0.2em 0; }

  /* Task lists */
  .preview-content :global(input[type="checkbox"]) {
    margin-right: 6px;
    accent-color: var(--accent);
  }

  /* Tables */
  .preview-content :global(table) {
    border-collapse: collapse;
    width: 100%;
    margin: 1em 0;
    font-size: calc(var(--font-size) * 0.875);
  }
  .preview-content :global(th),
  .preview-content :global(td) {
    border: 1px solid var(--border);
    padding: 6px 12px;
    text-align: left;
  }
  .preview-content :global(th) {
    background: var(--bg-hover);
    color: var(--text-secondary);
    font-weight: 600;
  }
  .preview-content :global(tr:nth-child(even) td) { background: #15161780; }

  /* Horizontal rule */
  .preview-content :global(hr) {
    border: none;
    border-top: 1px solid var(--border);
    margin: 1.5em 0;
  }

  /* Images */
  .preview-content :global(img) {
    max-width: 100%;
    border-radius: 4px;
  }

  /* Strong / em */
  .preview-content :global(strong) { color: var(--text-primary); font-weight: 600; }
  .preview-content :global(em) { color: var(--text-secondary); }
</style>
