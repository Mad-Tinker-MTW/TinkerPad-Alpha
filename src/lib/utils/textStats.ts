export function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

export function getLineCount(text: string): number {
  return text.split('\n').length
}

export function getCharCount(text: string): number {
  return text.length
}
