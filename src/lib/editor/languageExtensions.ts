import { type Extension } from '@codemirror/state'
import { markdown } from '@codemirror/lang-markdown'
import { snippetCompletionSource } from './markdownSnippets'
import { wikilinkCompletionSource } from './wikilinkAutocomplete'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { python } from '@codemirror/lang-python'
import { rust } from '@codemirror/lang-rust'
import { cpp } from '@codemirror/lang-cpp'
import { makeLangSource } from './languageKeywords'
import { emmetExtension } from './emmetExtension'

export function getLanguageExtension(lang: string): Extension {
  switch (lang) {
    case 'markdown': {
      const l = markdown()
      return [
        l,
        l.language.data.of({ autocomplete: snippetCompletionSource }),
        l.language.data.of({ autocomplete: wikilinkCompletionSource }),
      ]
    }
    case 'javascript': {
      const l = javascript()
      return [l, l.language.data.of({ autocomplete: makeLangSource('javascript') })]
    }
    case 'typescript': {
      const l = javascript({ typescript: true })
      return [l, l.language.data.of({ autocomplete: makeLangSource('typescript') })]
    }
    case 'python': {
      const l = python()
      return [l, l.language.data.of({ autocomplete: makeLangSource('python') })]
    }
    case 'rust': {
      const l = rust()
      return [l, l.language.data.of({ autocomplete: makeLangSource('rust') })]
    }
    case 'c': {
      const l = cpp()
      return [l, l.language.data.of({ autocomplete: makeLangSource('c') })]
    }
    case 'cpp': {
      const l = cpp()
      return [l, l.language.data.of({ autocomplete: makeLangSource('cpp') })]
    }
    case 'html': {
      const l = html()
      return [l, l.language.data.of({ autocomplete: makeLangSource('html') }), emmetExtension('markup')]
    }
    case 'css': {
      const l = css()
      return [l, l.language.data.of({ autocomplete: makeLangSource('css') }), emmetExtension('stylesheet')]
    }
    case 'json': return json()
    default: return []
  }
}
