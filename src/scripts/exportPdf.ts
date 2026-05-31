import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const [htmlPath, pdfPath] = process.argv.slice(2)

if (!htmlPath || !pdfPath) {
  process.stderr.write('Usage: bun exportPdf.ts <html-path> <pdf-path>\n')
  process.exit(1)
}

const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/')

const candidates = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
]

const browserExe = candidates.find(p => existsSync(p))
if (!browserExe) {
  process.stderr.write('No supported browser found (Edge or Chrome required)\n')
  process.exit(1)
}

process.stderr.write(`[exportPdf] using: ${browserExe}\n`)
process.stderr.write(`[exportPdf] output: ${pdfPath}\n`)

const child = spawn(browserExe, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--force-color-profile=srgb',
  '--default-background-color=ffffffff',
  `--print-to-pdf=${pdfPath}`,
  '--print-to-pdf-no-header',
  '--no-pdf-header-footer',
  fileUrl,
], { stdio: ['ignore', 'pipe', 'pipe'] })

child.stdout.on('data', (d: Buffer) => process.stderr.write(d))
child.stderr.on('data', (d: Buffer) => process.stderr.write(d))

const code = await new Promise<number>((resolve) => child.on('close', resolve))

if (code !== 0) {
  process.stderr.write(`[exportPdf] browser exited with code ${code}\n`)
  process.exit(1)
}

if (!existsSync(pdfPath)) {
  process.stderr.write(`[exportPdf] PDF not created at ${pdfPath}\n`)
  process.exit(1)
}

process.exit(0)
