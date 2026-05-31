import { keymap } from '@codemirror/view'
import { Prec, type Extension } from '@codemirror/state'
import { expand } from '@emmetio/expand-abbreviation'

type EmmetSyntax = 'markup' | 'stylesheet'

// Maps the emmet syntax string to what @emmetio/expand-abbreviation expects
const SYNTAX_ARG: Record<EmmetSyntax, string | undefined> = {
  markup: undefined,  // html is the default
  stylesheet: 'css',
}

function tryEmmet(view: import('@codemirror/view').EditorView, syntax: EmmetSyntax): boolean {
  const { state } = view
  const { from, to, head } = state.selection.main

  // Do not intercept Tab when there is an active selection — user wants to indent
  if (from !== to) return false

  const line = state.doc.lineAt(head)
  const before = state.doc.sliceString(line.from, head)

  // Grab the last non-whitespace run as the abbreviation candidate
  const match = before.match(/(\S+)$/)
  if (!match) return false
  const abbr = match[1]
  if (!abbr) return false

  let expanded: string
  try {
    expanded = expand(abbr, SYNTAX_ARG[syntax])
  } catch {
    return false
  }

  // No-op if emmet returned nothing or the same text
  if (!expanded || expanded === abbr) return false

  const abbrFrom = head - abbr.length

  // Cursor placement: for markup, land inside the first empty element pair.
  // For stylesheet, land at end of the inserted text.
  let cursor = abbrFrom + expanded.length
  if (syntax === 'markup') {
    const inner = expanded.match(/>(<\/)/)
    if (inner && inner.index !== undefined) {
      cursor = abbrFrom + inner.index + 1
    }
  }

  view.dispatch({
    changes: { from: abbrFrom, to: head, insert: expanded },
    selection: { anchor: cursor },
  })

  return true
}

export function emmetExtension(syntax: EmmetSyntax): Extension {
  // Prec.high ensures this keymap runs before indentWithTab from basicSetup
  return Prec.high(
    keymap.of([
      { key: 'Tab', run: (view) => tryEmmet(view, syntax) },
    ])
  )
}
