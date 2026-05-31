<script lang="ts">
  import { onMount } from 'svelte'

  interface Props {
    x: number
    y: number
    isDir: boolean
    onrename: () => void
    ondelete: () => void
    oncopypath: () => void
    onopeninexplorer: () => void
    onnewfile: () => void
    onnewfolder: () => void
    onclose: () => void
  }

  let {
    x, y, isDir,
    onrename, ondelete, oncopypath, onopeninexplorer,
    onnewfile, onnewfolder, onclose,
  }: Props = $props()

  let menuEl = $state<HTMLDivElement | undefined>(undefined)

  // Keep menu inside viewport
  let left = $derived(Math.min(x, window.innerWidth - 164))
  let top = $derived(Math.min(y, window.innerHeight - (isDir ? 196 : 132)))

  onMount(() => {
    // Auto-focus the first item
    menuEl?.querySelector<HTMLElement>('button.ctx-item')?.focus()

    function onKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.stopPropagation(); onclose(); return }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation()
        const items = Array.from(menuEl?.querySelectorAll<HTMLElement>('button.ctx-item') ?? [])
        if (items.length === 0) return
        const idx = items.indexOf(document.activeElement as HTMLElement)
        if (e.key === 'ArrowDown') items[(idx + 1) % items.length]?.focus()
        else items[(idx - 1 + items.length) % items.length]?.focus()
      }
    }
    function onPointerDown(e: PointerEvent) {
      if (menuEl && !menuEl.contains(e.target as Node)) onclose()
    }
    document.addEventListener('keydown', onKeydown, { capture: true })
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeydown, { capture: true })
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  })

  function act(fn: () => void) {
    fn()
    onclose()
  }
</script>

<div class="ctx-menu" style="left:{left}px;top:{top}px" bind:this={menuEl} role="menu">
  {#if isDir}
    <button class="ctx-item" onclick={() => act(onnewfile)}>New File</button>
    <button class="ctx-item" onclick={() => act(onnewfolder)}>New Folder</button>
    <div class="ctx-sep" role="separator"></div>
  {/if}
  <button class="ctx-item" onclick={() => act(onrename)}>Rename</button>
  <button class="ctx-item danger" onclick={() => act(ondelete)}>Delete</button>
  <div class="ctx-sep" role="separator"></div>
  <button class="ctx-item" onclick={() => act(oncopypath)}>Copy Path</button>
  <button class="ctx-item" onclick={() => act(onopeninexplorer)}>Open in Explorer</button>
</div>

<style>
  .ctx-menu {
    position: fixed;
    z-index: 9999;
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 4px 0;
    min-width: 152px;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
    font-size: 13px;
  }

  .ctx-item {
    display: block;
    width: 100%;
    background: none;
    border: none;
    color: var(--text-primary);
    font-family: inherit;
    font-size: inherit;
    padding: 6px 14px;
    text-align: left;
    cursor: pointer;
    white-space: nowrap;
  }

  .ctx-item:hover { background: var(--bg-hover); }
  .ctx-item.danger { color: var(--accent); }

  .ctx-sep {
    border-top: 1px solid var(--border);
    margin: 4px 0;
  }
</style>
