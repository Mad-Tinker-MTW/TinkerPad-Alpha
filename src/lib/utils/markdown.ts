import MarkdownIt from 'markdown-it'
import type { WikilinkTarget } from '../types/app'

// Known file stems for wikilink broken-link detection.
// Populated via setWikilinkTargets() when a workspace folder is opened.
let wikilinkStemsLower: Set<string> = new Set()

export function setWikilinkTargets(targets: WikilinkTarget[]): void {
  wikilinkStemsLower = new Set(targets.map(t => t.name.toLowerCase()))
}

// markdown-it inline rule: [[target]] -> clickable button
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function wikilinkPlugin(md: MarkdownIt): void {
  md.inline.ruler.push('wikilink', function (state: any, silent: boolean): boolean {
    const src: string = state.src
    const pos: number = state.pos

    if (src.charCodeAt(pos) !== 0x5b || src.charCodeAt(pos + 1) !== 0x5b) return false

    const start = pos + 2
    const end = src.indexOf(']]', start)
    if (end < 0 || end === start) return false

    const target = src.slice(start, end).trim()
    if (!target || target.includes('\n')) return false

    if (!silent) {
      const token = state.push('wikilink', '', 0)
      token.content = target
    }

    state.pos = end + 2
    return true
  })

  md.renderer.rules['wikilink'] = function (tokens: any[], idx: number): string {
    const target: string = tokens[idx].content
    const escaped = md.utils.escapeHtml(target)
    const isBroken = wikilinkStemsLower.size > 0 && !wikilinkStemsLower.has(target.toLowerCase())
    const cls = isBroken ? 'wikilink wikilink-broken' : 'wikilink'
    return `<button class="${cls}" data-wikilink="${escaped}" tabindex="-1" type="button">${escaped}</button>`
  }
}

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
}).use(wikilinkPlugin)

export function renderMarkdown(content: string): string {
  return md.render(content)
}
