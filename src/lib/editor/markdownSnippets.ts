import { type CompletionContext, type CompletionResult } from '@codemirror/autocomplete'

export const SNIPPETS: Record<string, string> = {
  '/todo':   '- [ ] ',
  '/table':  '| Column 1 | Column 2 | Column 3 |\n|---|---|---|\n| Value | Value | Value |',
  '/code':   '```\ntext\n```',
  '/link':   '[Label](url)',
  '/img':    '![Alt](image-url)',
  '/readme': '# Project Name\n\n## Purpose\n\n## Features\n\n## Setup\n\n## Usage\n\n## Notes',
  '/uat':    '# Assignment Title\n\n## Overview\n\n## Requirements\n\n## Steps Completed\n\n## Screenshots\n\n## Challenges\n\n## Final Notes',
  '/json':   '{\n  \n}',
}

export function snippetCompletionSource(context: CompletionContext): CompletionResult | null {
  const match = context.matchBefore(/\/\w*/)
  if (!match) return null

  const options = Object.entries(SNIPPETS)
    .filter(([label]) => label.startsWith(match.text))
    .map(([label, snippet]) => {
      const firstLine = snippet.split('\n')[0]
      const detail = firstLine.length > 35 ? firstLine.slice(0, 35) + '…'
        : snippet.includes('\n') ? firstLine + '…'
        : firstLine
      return { label, detail, apply: snippet }
    })

  if (options.length === 0) return null

  return { from: match.from, options, validFor: /^\/\w*$/ }
}
