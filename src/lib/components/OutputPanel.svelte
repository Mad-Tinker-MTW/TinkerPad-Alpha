<script lang="ts">
  import { runOutput, runLoading } from '../stores/outputStore'
  import { outputPanelOpen } from '../stores/uiStore'
</script>

{#if $outputPanelOpen}
  <div class="output-panel">
    <div class="output-header">
      <span class="output-title">Output</span>
      {#if $runLoading}
        <span class="running">Running...</span>
      {/if}
      <div class="output-actions">
        <button class="action-btn" onclick={() => runOutput.set(null)} title="Clear output">Clear</button>
        <button class="action-btn" onclick={() => outputPanelOpen.set(false)} title="Close panel">✕</button>
      </div>
    </div>

    <div class="output-body">
      {#if $runLoading && !$runOutput}
        <span class="empty">Running...</span>
      {:else if $runOutput}
        <div class="cmd-line">$ {$runOutput.commandRun}</div>
        {#if $runOutput.stdout}
          <pre class="stdout">{$runOutput.stdout}</pre>
        {/if}
        {#if $runOutput.stderr}
          <pre class="stderr">{$runOutput.stderr}</pre>
        {/if}
        <div class="exit-line" class:success={$runOutput.exitCode === 0} class:failure={$runOutput.exitCode !== 0}>
          Exited with code {$runOutput.exitCode}
        </div>
      {:else}
        <span class="empty">No output. Run a file with Ctrl+Shift+R.</span>
      {/if}
    </div>
  </div>
{/if}

<style>
  .output-panel {
    flex-shrink: 0;
    height: 200px;
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--border);
    background: var(--bg-panel);
    font-family: 'Consolas', 'Cascadia Code', monospace;
    font-size: 12px;
  }

  .output-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .output-title {
    font-size: 11px;
    font-family: inherit;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .running {
    font-size: 11px;
    color: var(--accent);
    font-family: inherit;
  }

  .output-actions {
    margin-left: auto;
    display: flex;
    gap: 4px;
  }

  .action-btn {
    background: none;
    border: none;
    color: var(--text-secondary);
    font-size: 11px;
    font-family: inherit;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 3px;
  }

  .action-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  .output-body {
    flex: 1;
    overflow-y: auto;
    padding: 6px 10px;
  }

  .cmd-line {
    color: var(--text-muted);
    margin-bottom: 6px;
    white-space: pre-wrap;
    word-break: break-all;
  }

  .stdout {
    color: var(--text-primary);
    white-space: pre-wrap;
    word-break: break-word;
    margin: 0 0 6px;
    font-family: inherit;
    font-size: inherit;
  }

  .stderr {
    color: var(--accent);
    white-space: pre-wrap;
    word-break: break-word;
    margin: 0 0 6px;
    font-family: inherit;
    font-size: inherit;
  }

  .exit-line {
    font-size: 11px;
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px solid var(--border);
  }

  .exit-line.success { color: #4caf50; }
  .exit-line.failure { color: var(--accent); }

  .empty {
    color: var(--text-muted);
    font-size: 11px;
  }
</style>
