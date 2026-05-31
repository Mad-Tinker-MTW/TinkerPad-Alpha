import { type CompletionContext, type CompletionResult, type Completion } from '@codemirror/autocomplete'

const PYTHON: string[] = [
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await',
  'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is',
  'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try',
  'while', 'with', 'yield',
  'print', 'len', 'range', 'type', 'str', 'int', 'float', 'list',
  'dict', 'tuple', 'set', 'bool', 'open', 'input', 'super', 'self',
]

const JS: string[] = [
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for',
  'while', 'do', 'switch', 'case', 'break', 'continue', 'class',
  'extends', 'import', 'export', 'default', 'from', 'async', 'await',
  'try', 'catch', 'finally', 'throw', 'new', 'this', 'typeof',
  'instanceof', 'console', 'document', 'window', 'Promise', 'Array',
  'Object', 'String', 'Number', 'Boolean', 'Map', 'Set', 'fetch',
  'setTimeout', 'setInterval',
]

const RUST: string[] = [
  'fn', 'let', 'mut', 'const', 'static', 'struct', 'enum', 'impl',
  'trait', 'use', 'mod', 'pub', 'super', 'self', 'Self', 'crate',
  'where', 'type', 'async', 'await', 'move', 'match', 'if', 'else',
  'loop', 'while', 'for', 'in', 'return', 'break', 'continue',
  'true', 'false', 'Some', 'None', 'Ok', 'Err', 'Vec', 'String',
  'str', 'i32', 'u32', 'i64', 'u64', 'f32', 'f64', 'bool',
  'println!', 'eprintln!', 'format!', 'vec!',
]

const C: string[] = [
  'int', 'char', 'float', 'double', 'long', 'short', 'void', 'unsigned',
  'signed', 'const', 'static', 'extern', 'auto', 'register', 'volatile',
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break',
  'continue', 'return', 'goto', 'struct', 'union', 'enum', 'typedef',
  'sizeof', 'NULL', 'true', 'false',
  'printf', 'scanf', 'malloc', 'free', 'strlen', 'strcmp', 'strcpy',
]

const CPP: string[] = [
  ...C,
  'class', 'namespace', 'template', 'typename', 'virtual', 'override',
  'public', 'private', 'protected', 'new', 'delete', 'this', 'try',
  'catch', 'throw', 'using', 'inline', 'explicit', 'operator',
  'bool', 'string', 'vector', 'map', 'set', 'cout', 'cin', 'endl',
  'nullptr',
]

const HTML: string[] = [
  'div', 'span', 'class', 'id', 'href', 'src', 'alt', 'type', 'name',
  'value', 'style', 'onclick', 'input', 'button', 'form', 'action',
  'method', 'placeholder', 'required', 'disabled', 'checked',
]

const CSS: string[] = [
  'display', 'flex', 'grid', 'block', 'inline', 'none', 'position',
  'absolute', 'relative', 'fixed', 'sticky', 'color', 'background',
  'background-color', 'margin', 'padding', 'width', 'height',
  'max-width', 'min-width', 'border', 'border-radius', 'font-size',
  'font-weight', 'font-family', 'line-height', 'text-align', 'overflow',
  'hidden', 'auto', 'scroll', 'z-index', 'opacity', 'cursor', 'pointer',
  'flex-direction', 'align-items', 'justify-content', 'gap', 'row',
  'column', 'center', 'space-between', 'flex-wrap', 'wrap',
]

const KEYWORDS: Record<string, string[]> = {
  python: PYTHON,
  javascript: JS,
  typescript: JS,
  rust: RUST,
  c: C,
  cpp: CPP,
  html: HTML,
  css: CSS,
}

function docIdentifiers(doc: string, exclude: string): Completion[] {
  const seen = new Set<string>()
  const result: Completion[] = []
  for (const m of doc.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]{2,})\b/g)) {
    const word = m[1]
    if (word !== exclude && !seen.has(word)) {
      seen.add(word)
      result.push({ label: word, type: 'variable' })
    }
  }
  return result
}

export function makeLangSource(lang: string): (ctx: CompletionContext) => CompletionResult | null {
  const keywords = KEYWORDS[lang] ?? []
  const keywordSet = new Set(keywords)
  const keywordCompletions: Completion[] = keywords.map(kw => ({ label: kw, type: 'keyword' }))

  return (context: CompletionContext): CompletionResult | null => {
    const word = context.matchBefore(/\w+/)
    if (!word || (word.from === word.to && !context.explicit)) return null
    if (word.text.length < 2) return null

    const idents = docIdentifiers(context.state.doc.toString(), word.text)
      .filter(c => !keywordSet.has(c.label))

    return {
      from: word.from,
      options: [...keywordCompletions, ...idents],
      validFor: /^\w+$/,
    }
  }
}
