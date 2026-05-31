<script lang="ts">
  import { onMount, onDestroy } from 'svelte'
  import { get } from 'svelte/store'
  import { createEditor, type EditorHandle } from '../editor/codemirror'
  import { getLanguageExtension } from '../editor/languageExtensions'
  import { activeTab, activeTabId, openTabs } from '../stores/fileStore'
  import { settings } from '../stores/settingsStore'
  import { activeEditorView, pendingScrollLine } from '../stores/editorStore'
  import { EditorView } from '@codemirror/view'

  let container: HTMLDivElement
  let editor: EditorHandle | null = null
  let mountedTabId: string | null = null
  let isMounted = false
  // Prevent unsubContent from calling setContent while handleChange is writing to the store.
  // Without this, Svelte 5 may defer the derived re-computation so tab.content still holds the
  // pre-keystroke value when unsubContent fires, causing each typed character to be reverted.
  let isHandlingChange = false

  function handleChange(content: string) {
    const tabId = mountedTabId
    if (!tabId) return
    isHandlingChange = true
    openTabs.update(tabs =>
      tabs.map(t =>
        t.id === tabId ? { ...t, content, dirty: content !== t.savedContent } : t
      )
    )
    isHandlingChange = false
  }

  function applyScrollLine(view: EditorView, line: number) {
    try {
      const docLine = view.state.doc.line(line)
      view.dispatch({
        selection: { anchor: docLine.from },
        effects: EditorView.scrollIntoView(docLine.from, { y: 'center' }),
      })
    } catch {
      // line number out of range — ignore
    }
    pendingScrollLine.set(null)
  }

  function loadTab(tabId: string | null) {
    editor?.view.destroy()
    editor = null
    activeEditorView.set(null)
    mountedTabId = tabId
    if (!tabId || !container) return
    const tab = get(activeTab)
    if (!tab) return
    const s = get(settings)
    editor = createEditor(
      container,
      tab.content,
      [getLanguageExtension(tab.language)],
      handleChange,
      { fontSize: s.fontSize, fontFamily: s.fontFamily, lineHeight: s.lineHeight }
    )
    activeEditorView.set(editor.view)
    const c = container
    const editorRef = editor
    setTimeout(() => {
      c.querySelector<HTMLElement>('.cm-content')?.focus()
      const line = get(pendingScrollLine)
      if (line !== null) applyScrollLine(editorRef.view, line)
    }, 100)
  }

  // Rebuild editor when the active tab switches
  const unsubId = activeTabId.subscribe(tabId => {
    if (!isMounted) return
    if (tabId === mountedTabId) return
    loadTab(tabId)
  })

  // Sync editor content when the tab's content changes externally (e.g. save revert).
  // Skip when handleChange triggered the store update — the editor already has that content.
  const unsubContent = activeTab.subscribe(tab => {
    if (!isMounted || !editor || !tab || tab.id !== mountedTabId || isHandlingChange) return
    const current = editor.view.state.doc.toString()
    if (current !== tab.content) editor.setContent(tab.content)
  })

  // Reconfigure font compartment whenever display settings change.
  const unsubSettings = settings.subscribe(s => {
    editor?.setFontSettings(s.fontSize, s.fontFamily, s.lineHeight)
  })

  // Apply any pending scroll-to-line request when editor is already mounted.
  const unsubScroll = pendingScrollLine.subscribe(line => {
    if (!isMounted || !editor || line === null) return
    applyScrollLine(editor.view, line)
  })

  onMount(() => {
    isMounted = true
    loadTab(get(activeTabId))
  })

  onDestroy(() => {
    unsubId()
    unsubContent()
    unsubSettings()
    unsubScroll()
    editor?.view.destroy()
    activeEditorView.set(null)
  })
</script>

<div class="editor-pane" role="presentation" onclick={() => container?.querySelector<HTMLElement>('.cm-content')?.focus()}>
  <!-- Container is always in the DOM so CodeMirror has a stable mount point -->
  <div bind:this={container} class="cm-container"></div>

  {#if !$activeTabId}
    <div class="empty-overlay">
      <p>Open a file to start editing.</p>
    </div>
  {/if}
</div>

<style>
  .editor-pane {
    position: relative;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    background: #111213;
  }

  /* split mode: right border between editor and preview */
  :global(.editor-content .editor-pane + *) {
    border-left: 1px solid var(--border);
  }

  /*
   * absolute + inset:0 gives the container an explicit computed height equal to
   * the parent's height. This is required so that .cm-editor { height: 100% }
   * resolves correctly. Using flex:1 alone leaves height "indefinite" in CSS
   * terms, causing height:100% on children to collapse to zero.
   */
  .cm-container {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  .cm-container :global(.cm-editor) {
    height: 100%;
  }

  .empty-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #111213;
    pointer-events: none;
  }

  .empty-overlay p {
    font-size: 13px;
    color: var(--text-muted);
  }
</style>
