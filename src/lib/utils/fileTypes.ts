export const SUPPORTED_EXTENSIONS = [
  '.md', '.txt', '.json', '.csv', '.log',
  '.yaml', '.yml', '.toml', '.ini',
  '.html', '.css', '.js', '.ts',
  '.py', '.cpp', '.c', '.h', '.hpp',
  '.rs', '.java'
]

export const MARKDOWN_EXTENSIONS = ['.md']

export function getLanguage(filename: string): string {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase()
  const map: Record<string, string> = {
    '.md': 'markdown', '.json': 'json',
    '.js': 'javascript', '.ts': 'typescript',
    '.py': 'python', '.rs': 'rust',
    '.html': 'html', '.css': 'css',
    '.cpp': 'cpp', '.c': 'c', '.h': 'cpp',
  }
  return map[ext] ?? 'text'
}

export function isSupported(filename: string): boolean {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase()
  return SUPPORTED_EXTENSIONS.includes(ext)
}

export function isMarkdown(filename: string): boolean {
  return filename.toLowerCase().endsWith('.md')
}
