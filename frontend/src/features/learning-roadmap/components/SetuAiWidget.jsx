import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X } from 'lucide-react'

const PRESET_PROMPTS = [
  { key: 'skip', label: 'Should I skip Python?' },
  { key: 'agents', label: 'Agents vs Agentic AI' },
  { key: 'capstone', label: 'Suggest capstone architecture' },
]

export default function SetuAiWidget({ pendingNodeQuery, onClearPendingNodeQuery }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: "Hi! I'm SETU AI. Ask me anything about the LangGraph & LangChain bootcamp, or pick a quick prompt below.",
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen])

  useEffect(() => {
    if (!pendingNodeQuery) return
    const { node } = pendingNodeQuery
    setIsOpen(true)
    const userText = `Tell me how to approach Node ${node.num}: ${node.title}`
    const topicHint =
      node.topics && node.topics.length > 0
        ? node.topics.slice(0, 2).join(' and ')
        : 'core concepts and hands-on practice'
    const replyText = `For ${node.title} (${node.meta}), focus on mastering: ${topicHint}. ${
      node.type === 'boss'
        ? 'This is a Boss Project - build a working prototype and trace it before moving on.'
        : 'Once you finish this milestone, mark it complete to unlock the next node in the flow.'
    }`

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, sender: 'user', text: userText },
      { id: `${Date.now()}-a`, sender: 'ai', text: replyText },
    ])
    if (onClearPendingNodeQuery) onClearPendingNodeQuery()
  }, [pendingNodeQuery, onClearPendingNodeQuery])

  const handlePreset = (key) => {
    let userText = ''
    let replyText = ''

    if (key === 'skip') {
      userText = 'Should I skip Python?'
      replyText =
        'If you are already comfortable with Python OOP, decorators, generators, and Pandas, toggle Fast-Track (Skip Python) in the header! It bypasses 11h 41m and jumps you straight from Node 01 to Node 03: Pydantic & Structured Data.'
    } else if (key === 'agents') {
      userText = 'Agents vs Agentic AI summary'
      replyText =
        'AI Agents use an LLM + tools in a loop to complete a specific task. Agentic AI goes further - orchestrating stateful, multi-step, multi-agent workflows (via LangGraph) with persistence, memory, guardrails, and human-in-the-loop control.'
    } else if (key === 'capstone') {
      userText = 'Suggest capstone architecture'
      replyText =
        'For Node 12 (Final Boss), use a LangGraph Supervisor routing between a Research Agent (Web Search + FAISS RAG) and a Writer Agent (Pydantic structured output), wrapped in FastAPI with LangSmith tracing enabled.'
    }

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, sender: 'user', text: userText },
      { id: `${Date.now()}-a`, sender: 'ai', text: replyText },
    ])
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const q = inputValue.trim()
    if (!q) return
    setInputValue('')

    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, sender: 'user', text: q }])

    setTimeout(() => {
      const lower = q.toLowerCase()
      let reply = ''
      if (lower.includes('python') || lower.includes('skip')) {
        reply =
          'If you already know Python OOP, decorators, and Pandas, toggle Fast-Track (Skip Python) in the header to jump straight from Node 01 to Node 03: Pydantic & Structured Data.'
      } else if (lower.includes('langgraph') || lower.includes('mcp')) {
        reply =
          'LangGraph (Node 09) handles cyclic stateful agent workflows, while MCP (Node 11) standardizes how your agents connect to external tools and context sources.'
      } else if (lower.includes('rag') || lower.includes('faiss') || lower.includes('chroma')) {
        reply =
          'Embeddings & Vector RAG (Node 06) covers FAISS and ChromaDB retrieval chains, and Node 10 expands into Agentic RAG and vectorless retrieval patterns.'
      } else {
        reply =
          'Great question! Check the corresponding milestone in the Serpentine Flow Map - click any node to inspect its curriculum topics, XP reward, and unlocked tech stack.'
      }

      setMessages((prev) => [...prev, { id: `${Date.now()}-a`, sender: 'ai', text: reply }])
    }, 220)
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '24px',
        zIndex: 50,
        fontFamily: 'var(--font-sans)',
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              bottom: '56px',
              right: '0',
              width: '370px',
              maxWidth: 'calc(100vw - 32px)',
              maxHeight: '500px',
              height: '450px',
              background: 'var(--surface-card)',
              border: '1px solid var(--border-strong)',
              borderRadius: '18px',
              boxShadow: 'var(--shadow-xl)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface-soft)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ background: 'var(--accent)', color: 'var(--on-acc)' }}
                >
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                    <span>SETU AI Co-Pilot</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Agentic AI Bootcamp Tutor
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close SETU AI"
                className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.sender === 'user'
                      ? 'ml-8 rounded-xl p-2.5 font-medium leading-relaxed'
                      : 'mr-4 rounded-xl p-3 leading-relaxed'
                  }
                  style={
                    msg.sender === 'user'
                      ? { background: 'var(--accent)', color: 'var(--on-acc)' }
                      : {
                          background: 'var(--surface-soft)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }
                  }
                >
                  {msg.text}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            <div
              className="px-4 py-2 flex flex-wrap gap-1.5"
              style={{
                borderTop: '1px solid var(--border)',
                background: 'var(--lh-canvas-bg)',
              }}
            >
              {PRESET_PROMPTS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => handlePreset(p.key)}
                  className="text-[11px] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                  style={{
                    background: 'var(--surface-soft)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="p-2.5 flex items-center gap-2"
              style={{
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
              }}
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about LangGraph, RAG, MCP..."
                className="flex-1 bg-transparent text-xs px-2 py-1.5 focus:outline-none border-none"
                style={{ color: 'var(--text)' }}
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border-none cursor-pointer"
                style={{ background: 'var(--accent)', color: 'var(--on-acc)' }}
              >
                Send
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <motion.button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        whileHover={{ scale: 1.04, y: -1 }}
        whileTap={{ scale: 0.96 }}
        className="backdrop-blur-xl rounded-full pl-2.5 pr-4 py-2 shadow-2xl transition-all inline-flex items-center gap-2.5 cursor-pointer"
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text)',
        }}
      >
        <div
          className="relative w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: 'var(--accent)', color: 'var(--on-acc)' }}
        >
          <span
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400"
            style={{ border: '2px solid var(--surface-card)' }}
          />
          <Bot className="w-4 h-4" strokeWidth={2.2} />
        </div>
        <div className="text-left leading-tight">
          <div className="text-xs font-bold tracking-wide" style={{ color: 'var(--text)' }}>
            SETU AI
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {isOpen ? 'Close' : 'Ask Co-Pilot'}
          </div>
        </div>
      </motion.button>
    </div>
  )
}
