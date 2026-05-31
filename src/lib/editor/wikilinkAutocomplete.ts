import { get } from 'svelte/store'
import type { CompletionContext, CompletionResult } from '@codemirror/autocomplete'
import { wikilinkTargets } from '../stores/workspaceStore'

export function wikilinkCompletionSource(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos)
  const textBefore = line.text.slice(0, context.pos - line.from)

  // Trigger after [[ with optional partial name typed
  const match = textBefore.match(/\[\[([^\]]*)$/)
  if (!match) return null

  const partial = match[1]
  const targets = get(wikilinkTargets)
  if (targets.length === 0) return null

  return {
    from: context.pos - partial.length,
    options: targets.map(t => ({
      label: t.name,
      type: 'variable',
      // Close the wikilink bracket when applying
      apply: t.name + ']]',
    })),
    validFor: /^[^\]]*$/,
  }
}
