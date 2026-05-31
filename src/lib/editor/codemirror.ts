import { EditorView, keymap } from '@codemirror/view'
import { EditorState, Compartment, type Extension } from '@codemirror/state'
import { indentWithTab } from '@codemirror/commands'
import { openSearchPanel } from '@codemirror/search'
import { basicSetup } from 'codemirror'
import { oneDark } from '@codemirror/theme-one-dark'

// Static theme: layout, colors, search panel. Font properties live in fontCompartment.
const tinkerpadBase = EditorView.theme({
  '&': { height: '100%', backgroundColor: '#111213' },
  '.cm-scroller': { overflow: 'auto' },
  '.cm-content': { caretColor: '#c0392b', padding: '8px 0' },
  '.cm-line': { padding: '0 16px' },
  '.cm-cursor': { borderLeftColor: '#c0392b' },
  '.cm-gutters': { backgroundColor: '#111213', borderRight: '1px solid #2a2b2c' },
  '.cm-activeLineGutter': { backgroundColor: '#1a1b1c' },
  '.cm-activeLine': { backgroundColor: '#1a1b1c80' },
  // Search panel
  '.cm-panels': { backgroundColor: '#1a1b1c', borderTop: '1px solid #2a2b2c', color: '#e8e8e8' },
  '.cm-textfield': {
    backgroundColor: '#111213',
    border: '1px solid #2a2b2c',
    color: '#e8e8e8',
    borderRadius: '3px',
    padding: '2px 6px',
    fontSize: '12px',
    fontFamily: "'Consolas', 'Cascadia Code', monospace",
    outline: 'none',
  },
  '.cm-textfield:focus': { borderColor: '#c0392b' },
  '.cm-button': {
    backgroundColor: '#222324',
    border: '1px solid #2a2b2c',
    color: '#888',
    borderRadius: '3px',
    padding: '2px 8px',
    fontSize: '12px',
    fontFamily: "'Consolas', 'Cascadia Code', monospace",
    cursor: 'pointer',
  },
  '.cm-button:hover': { color: '#e8e8e8', borderColor: '#555' },
  '.cm-search': { padding: '6px 10px', gap: '6px', flexWrap: 'wrap' },
  '.cm-search label': { fontSize: '12px', color: '#888', gap: '4px' },
})

// Each editor instance owns its compartment so multiple editors can have different fonts.
export function makeFontExtension(fontSize: number, fontFamily: string, lineHeight: string): Extension {
  const cssFamily = fontFamily === 'monospace' ? fontFamily : `'${fontFamily}', monospace`
  return EditorView.theme({
    '.cm-scroller': {
      fontFamily: cssFamily,
      fontSize: `${fontSize}px`,
      lineHeight,
    },
  })
}

export interface EditorHandle {
  view: EditorView
  setContent(content: string): void
  setFontSettings(fontSize: number, fontFamily: string, lineHeight: string): void
}

export function createEditor(
  parent: HTMLElement,
  content: string,
  extensions: Extension[],
  onChange: (content: string) => void,
  fontSettings: { fontSize: number; fontFamily: string; lineHeight: string } = { fontSize: 14, fontFamily: 'Consolas', lineHeight: '1.6' }
): EditorHandle {
  let settingContent = false
  const fontCompartment = new Compartment()

  const updateListener = EditorView.updateListener.of(update => {
    if (update.docChanged && !settingContent) {
      onChange(update.state.doc.toString())
    }
  })

  const view = new EditorView({
    state: EditorState.create({
      doc: content,
      extensions: [
        basicSetup,
        oneDark,
        tinkerpadBase,
        fontCompartment.of(makeFontExtension(fontSettings.fontSize, fontSettings.fontFamily, fontSettings.lineHeight)),
        keymap.of([
          indentWithTab,
          {
            key: 'Ctrl-h',
            run: (view) => {
              openSearchPanel(view)
              // Focus the replace field after the panel renders
              setTimeout(() => {
                const replace = view.dom.querySelector<HTMLInputElement>('[name="replace"]')
                replace?.focus()
              }, 50)
              return true
            },
          },
        ]),
        updateListener,
        ...extensions,
      ],
    }),
    parent,
  })

  function setContent(newContent: string) {
    settingContent = true
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: newContent },
    })
    settingContent = false
  }

  function setFontSettings(fontSize: number, fontFamily: string, lineHeight: string) {
    view.dispatch({
      effects: fontCompartment.reconfigure(makeFontExtension(fontSize, fontFamily, lineHeight)),
    })
  }

  return { view, setContent, setFontSettings }
}
