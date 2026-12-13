import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

function renderInlineTokens(text, keyPrefix) {
  const parts = []
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g
  let lastIndex = 0
  let match
  let idx = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          style={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '0.8rem',
            background: 'var(--setu-bg-surface-2)',
            border: '1px solid var(--setu-border-subtle)',
            color: 'var(--setu-text-primary)',
            padding: '0.08rem 0.36rem',
            borderRadius: '0.35rem',
          }}
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={`${keyPrefix}-b-${idx}`}>{token.slice(2, -2)}</strong>)
    }
    lastIndex = match.index + token.length
    idx++
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts
}

function CodeBlock({ meta, code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {})
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div
      className="my-3.5 rounded-xl overflow-hidden"
      style={{
        background: 'var(--setu-bg-code)',
        border: '1px solid var(--setu-border-subtle)',
      }}
    >
      <div
        className="px-3.5 py-2 flex items-center justify-between"
        style={{
          background: 'var(--setu-bg-code-bar)',
          borderBottom: '1px solid var(--setu-border-subtle)',
        }}
      >
        <span
          className="text-[11px] font-mono"
          style={{ color: 'var(--setu-text-secondary)' }}
        >
          {meta || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-transparent border-none cursor-pointer"
          style={{ color: copied ? '#10B981' : 'var(--setu-text-secondary)' }}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        className="p-3.5 text-[12.5px] font-mono leading-relaxed overflow-x-auto m-0"
        style={{ color: 'var(--setu-text-body)' }}
      >
        <code>{code}</code>
      </pre>
    </div>
  )
}

export default function SetuMarkdown({ content = '', isStreaming = false }) {
  // Split fenced code blocks cleanly
  const segments = []
  const fenceRegex = /```([^\n]*)\n([\s\S]*?)(?:```|$)/g
  let lastIndex = 0
  let match

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) })
    }
    segments.push({
      type: 'code',
      meta: (match[1] || 'code').trim(),
      code: match[2].replace(/\n$/, ''),
    })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'text', value: content.slice(lastIndex) })
  }

  const elements = []

  segments.forEach((seg, sIdx) => {
    if (seg.type === 'code') {
      elements.push(<CodeBlock key={`cb-${sIdx}`} meta={seg.meta} code={seg.code} />)
      return
    }

    const lines = seg.value.split('\n')
    let listType = null
    let listItems = []

    const flushList = (keySuffix) => {
      if (!listItems.length) return
      if (listType === 'ul') {
        elements.push(<ul key={`ul-${sIdx}-${keySuffix}`}>{listItems}</ul>)
      } else {
        elements.push(<ol key={`ol-${sIdx}-${keySuffix}`}>{listItems}</ol>)
      }
      listItems = []
      listType = null
    }

    lines.forEach((line, lIdx) => {
      const trimmed = line.trim()
      if (trimmed.startsWith('### ')) {
        flushList(lIdx)
        elements.push(<h3 key={`h3-${sIdx}-${lIdx}`}>{renderInlineTokens(trimmed.slice(4), `h-${sIdx}-${lIdx}`)}</h3>)
      } else if (trimmed.startsWith('- ')) {
        if (listType && listType !== 'ul') flushList(lIdx)
        listType = 'ul'
        listItems.push(
          <li key={`li-${sIdx}-${lIdx}`}>{renderInlineTokens(trimmed.slice(2), `li-${sIdx}-${lIdx}`)}</li>
        )
      } else if (/^\d+\.\s/.test(trimmed)) {
        if (listType && listType !== 'ol') flushList(lIdx)
        listType = 'ol'
        listItems.push(
          <li key={`li-${sIdx}-${lIdx}`}>
            {renderInlineTokens(trimmed.replace(/^\d+\.\s/, ''), `li-${sIdx}-${lIdx}`)}
          </li>
        )
      } else if (trimmed === '') {
        flushList(lIdx)
      } else {
        flushList(lIdx)
        elements.push(
          <p key={`p-${sIdx}-${lIdx}`}>{renderInlineTokens(trimmed, `p-${sIdx}-${lIdx}`)}</p>
        )
      }
    })

    flushList('end')
  })

  return (
    <div className="setu-prose">
      {elements}
      {isStreaming && <span className="setu-stream-cursor" />}
    </div>
  )
}
