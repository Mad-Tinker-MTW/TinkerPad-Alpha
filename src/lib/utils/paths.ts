export function getFileName(path: string): string {
  return path.replace(/\\/g, '/').split('/').pop() ?? path
}

export function getExtension(filename: string): string {
  const i = filename.lastIndexOf('.')
  return i >= 0 ? filename.slice(i) : ''
}
