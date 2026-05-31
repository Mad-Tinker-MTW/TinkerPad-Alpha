<div class="welcome">
  <div class="welcome-inner">
    <header class="welcome-header">
      <h1 class="title">TinkerPad</h1>
      <span class="subtitle">Alpha <span class="version">v0.1.0</span></span>
    </header>

    <section class="shortcuts">
      <h2 class="section-title">Keyboard Shortcuts</h2>
      <div class="shortcut-grid">
        <div class="shortcut-group">
          <div class="group-label">Files</div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>O</kbd><span>Open Folder</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>N</kbd><span>New File</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>W</kbd><span>Close Tab</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>Tab</kbd><span>Next Tab</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>S</kbd><span>Save</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>S</kbd><span>Save All</span></div>
        </div>

        <div class="shortcut-group">
          <div class="group-label">View</div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>\</kbd><span>Toggle Preview</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>F</kbd><span>Focus Mode</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>`</kbd><span>Toggle Sidebar</span></div>
        </div>

        <div class="shortcut-group">
          <div class="group-label">Search</div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>F</kbd><span>Find in File</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>H</kbd><span>Replace in File</span></div>
        </div>

        <div class="shortcut-group">
          <div class="group-label">Workspace</div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>W</kbd><span>Switch Workspace</span></div>
          <div class="shortcut-row"><kbd>Ctrl</kbd><kbd>,</kbd><span>Settings</span></div>
        </div>
      </div>
    </section>

    <footer class="welcome-footer">
      <p>Press <kbd>Ctrl</kbd><kbd>O</kbd> to open a folder, or select a workspace from the status bar.</p>
    </footer>
  </div>
</div>

<style>
  .welcome {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-base);
    overflow-y: auto;
    padding: 32px 16px;
  }

  .welcome-inner {
    width: 100%;
    max-width: 560px;
    display: flex;
    flex-direction: column;
    gap: 32px;
  }

  .welcome-header {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .title {
    font-size: 28px;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.02em;
    line-height: 1;
  }

  .subtitle {
    font-size: 13px;
    color: var(--text-muted);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .version {
    color: var(--accent);
  }

  .section-title {
    font-size: 10px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 12px;
  }

  .shortcut-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px 32px;
  }

  .shortcut-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .group-label {
    font-size: 10px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 4px;
  }

  .shortcut-row {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: var(--text-secondary);
  }

  .shortcut-row span {
    margin-left: 6px;
    color: var(--text-secondary);
  }

  kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 3px;
    padding: 1px 5px;
    font-size: 11px;
    font-family: inherit;
    color: var(--text-secondary);
    line-height: 1.4;
    min-width: 20px;
  }

  .welcome-footer {
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }

  .welcome-footer p {
    font-size: 12px;
    color: var(--text-muted);
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }
</style>
