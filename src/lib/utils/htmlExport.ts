import { renderMarkdown } from './markdown'

function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function buildHtmlDocument(title: string, markdownContent: string): string {
  const content = markdownContent.replace(/<!--[\s\S]*?-->/g, '')
  const body = renderMarkdown(content)
  const safeTitle = escapeHtmlAttr(title)

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    html { background: #ffffff; color-scheme: light; }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    @media print { *, *::before, *::after { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } html, body { background: #ffffff !important; } }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 16px;
      line-height: 1.7;
      color: #1a1a1a;
      background: #ffffff;
      padding: 48px 24px;
    }

    .content { max-width: 800px; margin: 0 auto; }

    h1, h2, h3, h4, h5, h6 {
      margin: 1.5em 0 0.5em;
      line-height: 1.3;
      font-weight: 600;
      color: #111111;
    }
    h1 { font-size: 2em;    border-bottom: 1px solid #e0e0e0; padding-bottom: 0.3em; }
    h2 { font-size: 1.5em;  border-bottom: 1px solid #e0e0e0; padding-bottom: 0.2em; }
    h3 { font-size: 1.25em; }
    h4 { font-size: 1em;    color: #444444; }
    h1:first-child, h2:first-child, h3:first-child { margin-top: 0; }

    p { margin: 0.8em 0; }
    p:first-child { margin-top: 0; }

    a { color: #0066cc; text-decoration: none; }
    a:hover { text-decoration: underline; }

    code {
      background: #f0f0f0;
      border: 1px solid #ddd;
      border-radius: 3px;
      padding: 1px 5px;
      font-family: 'Consolas', 'Cascadia Code', 'Fira Code', 'Courier New', monospace;
      font-size: 0.9em;
      color: #c0392b;
    }

    pre {
      background: #f6f6f6;
      border: 1px solid #ddd;
      border-radius: 4px;
      padding: 16px 18px;
      overflow-x: auto;
      margin: 1em 0;
      line-height: 1.5;
    }

    pre code {
      background: none;
      border: none;
      padding: 0;
      font-size: 14px;
      color: #1a1a1a;
    }

    blockquote {
      border-left: 4px solid #cccccc;
      margin: 1em 0;
      padding: 6px 18px;
      color: #555555;
      background: #f9f9f9;
      border-radius: 0 4px 4px 0;
    }
    blockquote p { margin: 0.3em 0; }

    ul, ol { padding-left: 1.6em; margin: 0.6em 0; }
    li { margin: 0.25em 0; }
    li p { margin: 0.2em 0; }

    table {
      border-collapse: collapse;
      width: 100%;
      margin: 1em 0;
      font-size: 15px;
    }
    th, td {
      border: 1px solid #cccccc;
      padding: 8px 14px;
      text-align: left;
    }
    th { background: #f0f0f0; font-weight: 600; }
    tr:nth-child(even) td { background: #fafafa; }

    hr { border: none; border-top: 1px solid #e0e0e0; margin: 2em 0; }

    img { max-width: 100%; border-radius: 4px; }

    strong { font-weight: 600; }
    em { font-style: italic; }

    input[type="checkbox"] { margin-right: 6px; }
  </style>
</head>
<body>
  <div class="content">
${body}  </div>
</body>
</html>`
}

export function htmlDefaultName(tabName: string): string {
  const dotIdx = tabName.lastIndexOf('.')
  const base = dotIdx > 0 ? tabName.slice(0, dotIdx) : tabName
  return base + '.html'
}

export function pdfDefaultName(tabName: string): string {
  const dotIdx = tabName.lastIndexOf('.')
  const base = dotIdx > 0 ? tabName.slice(0, dotIdx) : tabName
  return base + '.pdf'
}
