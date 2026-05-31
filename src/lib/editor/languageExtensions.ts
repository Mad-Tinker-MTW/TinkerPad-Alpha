import { type Extension } from '@codemirror/state'
import { markdown } from '@codemirror/lang-markdown'
import { snippetCompletionSource } from './markdownSnippets'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { python } from '@codemirror/lang-python'
import { rust } from '@codemirror/lang-rust'
import { cpp } from '@codemirror/lang-cpp'

export function getLanguageExtension(lang: string): Extension {
  switch (lang) {
    case 'markdown': {
      const mdLang = markdown()
      return [mdLang, mdLang.language.data.of({ autocomplete: snippetCompletionSource })]
    }
    case 'javascript': return javascript()
    case 'typescript': return javascript({ typescript: true })
    case 'json': return json()
    case 'html': return html()
    case 'css': return css()
    case 'python': return python()
    case 'rust': return rust()
    case 'cpp':
    case 'c': return cpp()
    default: return []
  }
}
