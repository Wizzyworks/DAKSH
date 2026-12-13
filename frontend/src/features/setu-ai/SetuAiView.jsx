import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Bot,
  Clock,
  ChevronDown,
  Plus,
  Search,
  X,
  Trash2,
  GitBranch,
  Code2,
  BarChart2,
  Activity,
  Paperclip,
  Mic,
  ArrowUp,
  Square,
  Copy,
  RotateCcw,
  Bookmark,
  ThumbsUp,
  ThumbsDown,
  FileText,
  Check,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { setuAiApi } from '../../services/setuAiApi'
import './setuAi.css'
import {
  SETU_MODES,
  INITIAL_CONTEXT_SOURCES,
  STARTER_PROMPTS,
  INITIAL_THREADS,
  generateSimulatedReply,
} from './setuAiData'
import SetuMarkdown from './SetuMarkdown'

const THREADS_STORAGE_KEY = 'daksh_setu_threads_v1'
const NOTES_STORAGE_KEY = 'daksh_setu_saved_notes_v1'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isUuid = (val) => UUID_RE.test(String(val || ''))

const STARTER_ICONS = {
  langgraph: GitBranch,
  dsa: Code2,
  gaps: BarChart2,
  sse: Activity,
}

function loadInitialThreads() {
  try {
    const saved = localStorage.getItem(THREADS_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(INITIAL_THREADS))
}

function loadInitialNotes() {
  try {
    const saved = localStorage.getItem(NOTES_STORAGE_KEY)
    if (saved) return JSON.parse(saved)
  } catch {
    // ignore
  }
  return {}
}

export default function SetuAiView() {
  const { user } = useAuth()
  const rawName =
    user?.profile?.first_name ||
    user?.name ||
    user?.profile?.full_name ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Candidate'
  const firstToken = String(rawName).trim().split(/[\s._-]+/)[0] || 'Candidate'
  const displayName = firstToken.charAt(0).toUpperCase() + firstToken.slice(1)

  const [threads, setThreads] = useState(loadInitialThreads)
  const [activeThreadId, setActiveThreadId] = useState(null)
  const [modeId, setModeId] = useState('socratic')
  const [contextSources, setContextSources] = useState(INITIAL_CONTEXT_SOURCES)
  const [savedNotes, setSavedNotes] = useState(loadInitialNotes)
  const [feedback, setFeedback] = useState({})

  const [historyOpen, setHistoryOpen] = useState(false)
  const [historySearch, setHistorySearch] = useState('')
  const [modeMenuOpen, setModeMenuOpen] = useState(false)
  const [contextMenuOpen, setContextMenuOpen] = useState(false)

  const [promptText, setPromptText] = useState('')
  const [attachedFile, setAttachedFile] = useState(null)
  const [isListening, setIsListening] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [toastText, setToastText] = useState('')

  const streamTimerRef = useRef(null)
  const textareaRef = useRef(null)
  const chatScrollerRef = useRef(null)
  const modeContainerRef = useRef(null)
  const contextContainerRef = useRef(null)

  const activeThread = threads.find((t) => t.id === activeThreadId) || null
  const currentMode = SETU_MODES.find((m) => m.id === modeId) || SETU_MODES[0]
  const anyContextEnabled = contextSources.some((c) => c.enabled)

  const showToast = useCallback((text) => {
    setToastText(text)
    setTimeout(() => {
      setToastText((curr) => (curr === text ? '' : curr))
    }, 2100)
  }, [])

  // Load backend conversations if available (falls back silently to local threads)
  useEffect(() => {
    let active = true
    setuAiApi
      .getThreads()
      .then((res) => {
        if (!active || !Array.isArray(res?.threads) || res.threads.length === 0) return
        setThreads((prev) => {
          const backendIds = new Set(res.threads.map((t) => t.id))
          const localOnly = prev.filter((t) => !backendIds.has(t.id) && !isUuid(t.id))
          return [...res.threads, ...localOnly]
        })
      })
      .catch(() => {
        // Offline or backend not running — keep local threads silently
      })
    return () => {
      active = false
    }
  }, [])

  // Persist threads & notes locally
  useEffect(() => {
    try {
      localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads))
    } catch {
      // ignore
    }
  }, [threads])

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(savedNotes))
    } catch {
      // ignore
    }
  }, [savedNotes])

  // Auto-scroll chat feed
  useEffect(() => {
    if (chatScrollerRef.current) {
      chatScrollerRef.current.scrollTop = chatScrollerRef.current.scrollHeight
    }
  }, [activeThread?.messages?.length, isStreaming, activeThreadId])

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current)
    }
  }, [])

  const stopStreaming = useCallback(() => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current)
      streamTimerRef.current = null
    }
    setIsStreaming(false)
  }, [])

  const startNewChat = useCallback(() => {
    stopStreaming()
    setActiveThreadId(null)
    setHistoryOpen(false)
    setTimeout(() => textareaRef.current?.focus(), 40)
  }, [stopStreaming])

  // Keyboard shortcuts & click-outside popovers
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        startNewChat()
      }
      if (e.key === 'Escape') {
        setHistoryOpen(false)
        setModeMenuOpen(false)
        setContextMenuOpen(false)
      }
    }
    const onMouseDown = (e) => {
      if (modeContainerRef.current && !modeContainerRef.current.contains(e.target)) {
        setModeMenuOpen(false)
      }
      if (contextContainerRef.current && !contextContainerRef.current.contains(e.target)) {
        setContextMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [startNewChat])

  const streamReplyIntoThread = (threadId, aiMsgId, fullText) => {
    stopStreaming()
    setIsStreaming(true)
    const tokens = fullText.match(/(\S+\s*|\n)/g) || [fullText]
    let i = 0

    streamTimerRef.current = setInterval(() => {
      if (i >= tokens.length) {
        stopStreaming()
        return
      }
      const chunk = tokens.slice(i, i + 3).join('')
      i += 3
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === aiMsgId ? { ...m, content: m.content + chunk } : m
                ),
              }
            : t
        )
      )
    }, 24)
  }

  const handleSendPrompt = async (overrideText = null) => {
    if (isStreaming) {
      stopStreaming()
      return
    }

    const text = (overrideText !== null ? overrideText : promptText).trim()
    if (!text) return

    const existingThreadId = activeThreadId
    const localThreadId = existingThreadId || `t_${Date.now()}`
    const localUserId = `u_${Date.now()}`
    const localAiId = `a_${Date.now() + 1}`
    const attachmentName = attachedFile || ''

    const activeContextLabels = contextSources
      .filter((c) => c.enabled)
      .map((c) => c.label.replace('Skill Gap: ', ''))

    const userMsg = {
      id: localUserId,
      role: 'user',
      content: text,
      file: attachmentName || null,
    }

    const aiMsg = {
      id: localAiId,
      role: 'ai',
      contextNote: activeContextLabels.length
        ? `Synced DAKSH Context: ${activeContextLabels.join(', ')}`
        : null,
      content: '',
      checkpoint: null,
    }

    if (existingThreadId === null) {
      const newThread = {
        id: localThreadId,
        title: text.length > 36 ? `${text.slice(0, 36)}...` : text,
        group: 'Today',
        messages: [userMsg, aiMsg],
      }
      setThreads((prev) => [newThread, ...prev])
      setActiveThreadId(localThreadId)
    } else {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === localThreadId
            ? { ...t, messages: [...t.messages, userMsg, aiMsg] }
            : t
        )
      )
    }

    setPromptText('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    setAttachedFile(null)
    setIsStreaming(true)

    try {
      const res = await setuAiApi.sendMessage({
        threadId: isUuid(existingThreadId) ? existingThreadId : null,
        message: text,
        mode: modeId,
        contextSources: activeContextLabels,
        attachmentName,
      })

      const serverThreadId = res?.thread_id || localThreadId
      const serverUserMsg = res?.user_message
      const serverAiMsg = res?.ai_message

      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== localThreadId) return t
          return {
            ...t,
            id: serverThreadId,
            title: res?.thread_title || t.title,
            messages: t.messages.map((m) => {
              if (m.id === localUserId && serverUserMsg) {
                return { ...m, id: serverUserMsg.id }
              }
              if (m.id === localAiId && serverAiMsg) {
                return {
                  ...m,
                  id: serverAiMsg.id,
                  contextNote: serverAiMsg.contextNote || m.contextNote,
                  checkpoint: serverAiMsg.checkpoint || null,
                }
              }
              return m
            }),
          }
        })
      )
      setActiveThreadId((curr) => (curr === localThreadId ? serverThreadId : curr))

      const finalAiId = serverAiMsg?.id || localAiId
      const finalContent = serverAiMsg?.content || generateSimulatedReply(text, modeId, contextSources).content
      streamReplyIntoThread(serverThreadId, finalAiId, finalContent)
    } catch {
      // Fallback gracefully to local reply if backend is unavailable
      const reply = generateSimulatedReply(text, modeId, contextSources)
      setThreads((prev) =>
        prev.map((t) =>
          t.id === localThreadId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === localAiId
                    ? {
                        ...m,
                        contextNote: reply.contextNote,
                        checkpoint: reply.checkpoint || null,
                      }
                    : m
                ),
              }
            : t
        )
      )
      streamReplyIntoThread(localThreadId, localAiId, reply.content)
    }
  }

  const handleRegenerate = async (msgId) => {
    if (!activeThread) return
    const idx = activeThread.messages.findIndex((m) => m.id === msgId)
    if (idx <= 0) return
    const prevUserMsg = activeThread.messages[idx - 1]
    const activeContextLabels = contextSources
      .filter((c) => c.enabled)
      .map((c) => c.label.replace('Skill Gap: ', ''))

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId ? { ...m, content: '', checkpoint: null } : m
              ),
            }
          : t
      )
    )
    setIsStreaming(true)

    try {
      if (isUuid(activeThread.id) && isUuid(msgId)) {
        const res = await setuAiApi.sendMessage({
          threadId: activeThread.id,
          message: prevUserMsg.content,
          mode: modeId,
          contextSources: activeContextLabels,
          regenerateMessageId: msgId,
        })
        const serverAi = res?.ai_message
        if (serverAi) {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === activeThread.id
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === msgId
                        ? {
                            ...m,
                            contextNote: serverAi.contextNote || m.contextNote,
                            checkpoint: serverAi.checkpoint || null,
                          }
                        : m
                    ),
                  }
                : t
            )
          )
          streamReplyIntoThread(activeThread.id, msgId, serverAi.content)
          return
        }
      }
      throw new Error('Fallback to local')
    } catch {
      const reply = generateSimulatedReply(prevUserMsg.content, modeId, contextSources)
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === msgId
                    ? {
                        ...m,
                        content: '',
                        contextNote: reply.contextNote,
                        checkpoint: reply.checkpoint || null,
                      }
                    : m
                ),
              }
            : t
        )
      )
      streamReplyIntoThread(activeThread.id, msgId, reply.content)
    }
  }

  const handleRevealCheckpoint = (msgId, part) => {
    if (!activeThread) return
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.map((m) => {
                if (m.id !== msgId || !m.checkpoint) return m
                return {
                  ...m,
                  checkpoint: {
                    ...m.checkpoint,
                    hintShown: part === 'hint' ? !m.checkpoint.hintShown : m.checkpoint.hintShown,
                    solutionShown:
                      part === 'solution'
                        ? !m.checkpoint.solutionShown
                        : m.checkpoint.solutionShown,
                  },
                }
              }),
            }
          : t
      )
    )
  }

  const handleDeleteThread = (id) => {
    setThreads((prev) => prev.filter((t) => t.id !== id))
    if (activeThreadId === id) {
      stopStreaming()
      setActiveThreadId(null)
    }
    if (isUuid(id)) {
      setuAiApi.deleteThread(id).catch(() => {})
    }
    showToast('Conversation removed')
  }

  const handleAttachFile = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.py,.js,.jsx,.ts,.tsx,.pdf,.md,.txt'
    input.onchange = (e) => {
      const f = e.target.files?.[0]
      if (f) {
        setAttachedFile(f.name)
        showToast(`Attached ${f.name}`)
      }
    }
    input.click()
  }

  const handleVoiceInput = () => {
    if (isListening) return
    setIsListening(true)
    showToast('Listening...')
    setTimeout(() => {
      setIsListening(false)
      setPromptText('Explain how LangGraph checkpointing persists state across turns.')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
        textareaRef.current.focus()
      }
    }, 1500)
  }

  const handleCopyMessage = (content) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(content).catch(() => {})
    }
    showToast('Response copied')
  }

  const renderComposer = () => {
    const hasText = promptText.trim().length > 0
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSendPrompt()
        }}
        className="setu-composer-box rounded-2xl px-3.5 pt-3 pb-2.5 flex flex-col gap-2"
      >
        {attachedFile && (
          <div className="flex items-center gap-2 pb-0.5">
            <div
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs"
              style={{
                background: 'var(--setu-bg-surface-2)',
                border: '1px solid var(--setu-border-subtle)',
                color: 'var(--setu-text-primary)',
              }}
            >
              <FileText className="w-3.5 h-3.5" style={{ color: 'var(--setu-text-secondary)' }} />
              <span className="font-mono text-[11px]">{attachedFile}</span>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                title="Remove file"
                className="bg-transparent border-none cursor-pointer p-0 ml-0.5 flex items-center"
                style={{ color: 'var(--setu-text-muted)' }}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={promptText}
          onChange={(e) => {
            setPromptText(e.target.value)
            e.target.style.height = 'auto'
            e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSendPrompt()
            }
          }}
          placeholder="Ask SETU AI about your roadmap, DSA, or system design..."
          className="w-full bg-transparent text-[14.5px] focus:outline-none focus-visible:outline-none focus:ring-0 resize-none max-h-40 leading-relaxed py-0.5 border-none"
          style={{ color: 'var(--setu-text-primary)', outline: 'none', boxShadow: 'none' }}
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAttachFile}
              title="Attach file"
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors bg-transparent border-none cursor-pointer"
              style={{ color: 'var(--setu-text-secondary)' }}
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = modeId === 'socratic' ? 'direct' : 'socratic'
                setModeId(next)
                showToast(next === 'socratic' ? 'Socratic Mentor enabled' : 'Technical Direct enabled')
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer"
              style={{
                background: 'var(--setu-bg-surface-2)',
                border: '1px solid var(--setu-border-default)',
                color: 'var(--setu-text-primary)',
              }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  modeId === 'socratic' ? 'bg-[#10B981]' : 'bg-zinc-500'
                }`}
              />
              <span>{modeId === 'socratic' ? 'Socratic: On' : 'Socratic: Off'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleVoiceInput}
              title="Voice input"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors bg-transparent border-none cursor-pointer ${
                isListening ? 'setu-mic-active text-emerald-400' : ''
              }`}
              style={{ color: isListening ? '#10B981' : 'var(--setu-text-secondary)' }}
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="submit"
              aria-label={isStreaming ? 'Stop generating' : 'Send message'}
              title={isStreaming ? 'Stop generating' : 'Send message'}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all border-none cursor-pointer"
              style={
                isStreaming || hasText
                  ? {
                      backgroundColor: 'var(--setu-cta-bg)',
                      color: 'var(--setu-cta-text)',
                      opacity: 1,
                    }
                  : {
                      backgroundColor: 'var(--setu-bg-surface-2)',
                      color: 'var(--setu-text-muted)',
                      opacity: 0.75,
                    }
              }
            >
              {isStreaming ? (
                <Square className="w-3.5 h-3.5" fill="currentColor" />
              ) : (
                <ArrowUp className="w-4 h-4" strokeWidth={2.3} />
              )}
            </button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <div
      className="setu-ai-workspace relative flex flex-col w-full flex-1 overflow-hidden"
      style={{
        height: '100%',
        minHeight: 0,
        backgroundColor: 'var(--setu-bg-main)',
        color: 'var(--setu-text-primary)',
        fontFamily: 'var(--font-sans, Plus Jakarta Sans, sans-serif)',
      }}
    >
      {/* MINIMAL TOP HEADER BAR (56px) */}
      <header
        className="h-14 shrink-0 px-4 sm:px-5 flex items-center justify-between gap-3 z-20"
        style={{
          borderBottom: '1px solid var(--setu-border-subtle)',
          backgroundColor: 'var(--setu-bg-main)',
        }}
      >
        {/* Left: History Drawer Toggle + Mode Selector */}
        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={() => setHistoryOpen((o) => !o)}
            title="Chat History"
            className="p-2 rounded-lg transition-colors bg-transparent border-none cursor-pointer"
            style={{ color: historyOpen ? 'var(--setu-text-primary)' : 'var(--setu-text-secondary)' }}
          >
            <Clock className="w-4 h-4" />
          </button>

          <div ref={modeContainerRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setContextMenuOpen(false)
                setModeMenuOpen((o) => !o)
              }}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-colors bg-transparent border-none cursor-pointer"
              style={{ color: 'var(--setu-text-primary)' }}
            >
              <span className="text-sm font-semibold tracking-tight">SETU AI</span>
              <span
                className="text-[11px] font-medium px-2 py-0.5 rounded-md"
                style={{
                  background: 'var(--setu-bg-surface-2)',
                  border: '1px solid var(--setu-border-subtle)',
                  color: 'var(--setu-text-secondary)',
                }}
              >
                {currentMode.tag}
              </span>
              <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--setu-text-muted)' }} />
            </button>

            {modeMenuOpen && (
              <div
                className="absolute top-11 left-0 w-72 p-1.5 rounded-2xl shadow-2xl z-30"
                style={{
                  background: 'var(--setu-bg-surface)',
                  border: '1px solid var(--setu-border-default)',
                }}
              >
                {SETU_MODES.map((m) => {
                  const active = m.id === modeId
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setModeId(m.id)
                        setModeMenuOpen(false)
                        showToast(`Mode switched to ${m.name}`)
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl flex items-start justify-between gap-2 transition-colors border-none cursor-pointer"
                      style={{
                        background: active ? 'var(--setu-bg-surface-2)' : 'transparent',
                      }}
                    >
                      <div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--setu-text-primary)' }}>
                          {m.name}
                        </div>
                        <div className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--setu-text-muted)' }}>
                          {m.desc}
                        </div>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--setu-text-primary)' }} />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Context Sync Pill + New Chat */}
        <div className="flex items-center gap-2.5 relative">
          <div ref={contextContainerRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setModeMenuOpen(false)
                setContextMenuOpen((o) => !o)
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer"
              style={{
                background: 'var(--setu-bg-surface)',
                border: '1px solid var(--setu-border-default)',
                color: 'var(--setu-text-secondary)',
              }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  anyContextEnabled ? 'bg-[#10B981]' : 'bg-zinc-500'
                }`}
              />
              <span>Context: Roadmap &amp; Skill Gaps</span>
            </button>

            {contextMenuOpen && (
              <div
                className="absolute top-11 right-0 w-80 p-3.5 rounded-2xl shadow-2xl z-30"
                style={{
                  background: 'var(--setu-bg-surface)',
                  border: '1px solid var(--setu-border-default)',
                }}
              >
                <div
                  className="flex items-center justify-between pb-2.5 mb-2.5"
                  style={{ borderBottom: '1px solid var(--setu-border-subtle)' }}
                >
                  <span className="text-xs font-semibold" style={{ color: 'var(--setu-text-primary)' }}>
                    Synced DAKSH Profile
                  </span>
                  <span className="text-[10px] font-mono uppercase" style={{ color: 'var(--setu-text-muted)' }}>
                    Live
                  </span>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div
                    className="p-2.5 rounded-xl"
                    style={{
                      background: 'var(--setu-bg-card)',
                      border: '1px solid var(--setu-border-subtle)',
                    }}
                  >
                    <div
                      className="text-[10px] font-mono uppercase mb-0.5"
                      style={{ color: 'var(--setu-text-muted)' }}
                    >
                      Active Track
                    </div>
                    <div className="font-medium" style={{ color: 'var(--setu-text-primary)' }}>
                      Agentic AI &amp; Full Stack
                    </div>
                  </div>
                  <div className="space-y-2">
                    {contextSources.map((src) => (
                      <label
                        key={src.id}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer"
                      >
                        <span className="text-xs" style={{ color: 'var(--setu-text-body)' }}>
                          {src.label}
                        </span>
                        <input
                          type="checkbox"
                          checked={src.enabled}
                          onChange={() =>
                            setContextSources((prev) =>
                              prev.map((item) =>
                                item.id === src.id ? { ...item, enabled: !item.enabled } : item
                              )
                            )
                          }
                          className="accent-emerald-500 rounded cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={startNewChat}
            title="New Chat (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer"
            style={{
              background: 'var(--setu-bg-surface-2)',
              border: '1px solid var(--setu-border-default)',
              color: 'var(--setu-text-primary)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>
      </header>

      {/* SLIDE-OVER CHAT HISTORY DRAWER */}
      {historyOpen && (
        <div
          onClick={() => setHistoryOpen(false)}
          className="absolute inset-0 top-14 z-20 bg-black/45 backdrop-blur-[1px]"
        />
      )}

      <div
        className={`absolute top-14 bottom-0 left-0 z-30 w-[280px] shadow-2xl transform transition-transform duration-200 ease-out flex flex-col ${
          historyOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background: 'var(--setu-bg-drawer)',
          borderRight: '1px solid var(--setu-border-default)',
        }}
      >
        <div
          className="p-3 flex items-center gap-2"
          style={{ borderBottom: '1px solid var(--setu-border-subtle)' }}
        >
          <div
            className="flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
            style={{
              background: 'var(--setu-bg-surface)',
              border: '1px solid var(--setu-border-subtle)',
            }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--setu-text-muted)' }} />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search conversations..."
              className="w-full bg-transparent text-xs focus:outline-none border-none"
              style={{ color: 'var(--setu-text-primary)' }}
            />
          </div>
          <button
            type="button"
            onClick={() => setHistoryOpen(false)}
            title="Close history"
            className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
            style={{ color: 'var(--setu-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
          {['Today', 'Previous 7 Days'].map((grp) => {
            const q = historySearch.trim().toLowerCase()
            const items = threads.filter(
              (t) => t.group === grp && (!q || t.title.toLowerCase().includes(q))
            )
            if (!items.length) return null
            return (
              <div key={grp}>
                <div className="px-2 pb-1.5 text-[11px] font-medium" style={{ color: 'var(--setu-text-muted)' }}>
                  {grp}
                </div>
                <div className="space-y-0.5">
                  {items.map((t) => {
                    const active = t.id === activeThreadId
                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          stopStreaming()
                          setActiveThreadId(t.id)
                          setHistoryOpen(false)
                        }}
                        className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-colors"
                        style={{
                          background: active ? 'var(--setu-bg-surface-2)' : 'transparent',
                          color: active ? 'var(--setu-text-primary)' : 'var(--setu-text-secondary)',
                          fontWeight: active ? 500 : 400,
                        }}
                      >
                        <span className="truncate">{t.title}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteThread(t.id)
                          }}
                          title="Delete conversation"
                          className="opacity-0 group-hover:opacity-100 p-1 rounded bg-transparent border-none cursor-pointer text-zinc-500 hover:text-red-400 transition-opacity shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* MAIN STAGE: WELCOME OR ACTIVE THREAD */}
      <main className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
        {!activeThread ? (
          <section className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-8 overflow-y-auto">
            <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center mb-5 shadow-lg"
                style={{
                  background: 'var(--setu-bg-surface-2)',
                  border: '1px solid var(--setu-border-default)',
                  color: 'var(--setu-text-primary)',
                }}
              >
                <Bot className="w-5 h-5" strokeWidth={1.75} />
              </div>

              <h1
                className="text-2xl sm:text-[30px] font-semibold tracking-tight text-center mb-1.5 m-0"
                style={{ color: 'var(--setu-text-primary)' }}
              >
                What are we working on, {displayName}?
              </h1>
              <p
                className="text-[13.5px] text-center mb-7 m-0"
                style={{ color: 'var(--setu-text-muted)' }}
              >
                Socratic placement mentor connected to your DAKSH roadmap and skill gaps.
              </p>

              <div className="w-full">{renderComposer()}</div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                {STARTER_PROMPTS.map((item) => {
                  const Icon = STARTER_ICONS[item.id] || Code2
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSendPrompt(item.prompt)}
                      className="setu-starter-card text-left rounded-xl p-3.5 flex items-start gap-3 cursor-pointer"
                    >
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          background: 'var(--setu-bg-surface-2)',
                          border: '1px solid var(--setu-border-subtle)',
                          color: 'var(--setu-text-secondary)',
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className="text-[13px] font-medium leading-snug"
                          style={{ color: 'var(--setu-text-primary)' }}
                        >
                          {item.title}
                        </div>
                        <div
                          className="text-[11.5px] mt-0.5 leading-snug"
                          style={{ color: 'var(--setu-text-muted)' }}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
        ) : (
          <section className="flex-1 min-h-0 flex flex-col relative">
            <div ref={chatScrollerRef} className="flex-1 overflow-y-auto px-4 sm:px-6 pt-6 pb-44">
              <div className="max-w-3xl mx-auto space-y-7">
                {activeThread.messages.map((msg, idx) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div
                          className="max-w-[78%] rounded-2xl rounded-br-md px-4 py-3 text-[14.5px] leading-relaxed"
                          style={{
                            background: 'var(--setu-bg-bubble)',
                            border: '1px solid var(--setu-border-subtle)',
                            color: 'var(--setu-text-primary)',
                          }}
                        >
                          {msg.file && (
                            <div
                              className="mb-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono"
                              style={{
                                background: 'var(--setu-bg-surface-2)',
                                border: '1px solid var(--setu-border-subtle)',
                                color: 'var(--setu-text-secondary)',
                              }}
                            >
                              <FileText className="w-3 h-3" />
                              <span>{msg.file}</span>
                            </div>
                          )}
                          <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                        </div>
                      </div>
                    )
                  }

                  const isLastStreaming = isStreaming && idx === activeThread.messages.length - 1
                  const isSaved =
                    savedNotes[msg.id] !== undefined
                      ? Boolean(savedNotes[msg.id])
                      : Boolean(msg.is_saved)
                  const fb =
                    feedback[msg.id] !== undefined ? feedback[msg.id] : msg.feedback

                  return (
                    <div key={msg.id} className="flex items-start gap-3.5">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          background: 'var(--setu-bg-surface-2)',
                          border: '1px solid var(--setu-border-default)',
                          color: 'var(--setu-text-primary)',
                        }}
                      >
                        <Bot className="w-3.5 h-3.5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        {msg.contextNote && (
                          <details className="mb-2.5 group">
                            <summary
                              className="inline-flex items-center gap-1.5 text-[11.5px] font-medium cursor-pointer select-none list-none"
                              style={{ color: 'var(--setu-text-muted)' }}
                            >
                              <span>Context referenced</span>
                              <ChevronDown className="w-3 h-3 transition-transform group-open:rotate-180" />
                            </summary>
                            <div
                              className="mt-1.5 pl-3 text-[11.5px]"
                              style={{
                                borderLeft: '1px solid var(--setu-border-default)',
                                color: 'var(--setu-text-secondary)',
                              }}
                            >
                              {msg.contextNote}
                            </div>
                          </details>
                        )}

                        <SetuMarkdown content={msg.content} isStreaming={isLastStreaming} />

                        {/* Socratic Checkpoint Box */}
                        {!isLastStreaming && msg.checkpoint && (
                          <div
                            className="mt-4 rounded-xl p-4"
                            style={{
                              background: 'var(--setu-bg-card)',
                              border: '1px solid var(--setu-border-subtle)',
                              borderLeft: '2px solid rgba(16, 185, 129, 0.75)',
                            }}
                          >
                            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-1.5">
                              Socratic Checkpoint
                            </div>
                            <p
                              className="text-[13.5px] leading-relaxed font-medium m-0"
                              style={{ color: 'var(--setu-text-primary)' }}
                            >
                              {msg.checkpoint.question}
                            </p>
                            <div className="mt-3 flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleRevealCheckpoint(msg.id, 'hint')}
                                className="px-3 py-1 rounded-full text-xs font-medium cursor-pointer"
                                style={{
                                  background: 'var(--setu-bg-surface-2)',
                                  border: '1px solid var(--setu-border-default)',
                                  color: 'var(--setu-text-secondary)',
                                }}
                              >
                                {msg.checkpoint.hintShown ? 'Hide hint' : 'Need a hint'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRevealCheckpoint(msg.id, 'solution')}
                                className="px-3 py-1 rounded-full text-xs font-medium cursor-pointer"
                                style={{
                                  background: 'var(--setu-bg-surface-2)',
                                  border: '1px solid var(--setu-border-default)',
                                  color: 'var(--setu-text-secondary)',
                                }}
                              >
                                {msg.checkpoint.solutionShown
                                  ? 'Hide full solution'
                                  : 'Reveal full solution'}
                              </button>
                            </div>

                            {msg.checkpoint.hintShown && (
                              <div
                                className="mt-3 pt-3 text-xs leading-relaxed"
                                style={{
                                  borderTop: '1px solid var(--setu-border-subtle)',
                                  color: 'var(--setu-text-body)',
                                }}
                              >
                                <strong style={{ color: 'var(--setu-text-primary)' }}>Hint: </strong>
                                {msg.checkpoint.hint}
                              </div>
                            )}

                            {msg.checkpoint.solutionShown && (
                              <div
                                className="mt-3 pt-3"
                                style={{ borderTop: '1px solid var(--setu-border-subtle)' }}
                              >
                                <SetuMarkdown content={msg.checkpoint.solution} />
                              </div>
                            )}
                          </div>
                        )}

                        {/* Message Footer Actions */}
                        {!isLastStreaming && (
                          <div className="mt-3 flex items-center gap-1" style={{ color: 'var(--setu-text-muted)' }}>
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.content)}
                              title="Copy response"
                              className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
                              style={{ color: 'var(--setu-text-muted)' }}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRegenerate(msg.id)}
                              title="Regenerate"
                              className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
                              style={{ color: 'var(--setu-text-muted)' }}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextVal = !isSaved
                                setSavedNotes((prev) => ({ ...prev, [msg.id]: nextVal }))
                                if (isUuid(msg.id)) {
                                  setuAiApi.updateMessage(msg.id, { is_saved: nextVal }).catch(() => {})
                                }
                                showToast(nextVal ? 'Saved to DAKSH Notes' : 'Removed from Notes')
                              }}
                              title={isSaved ? 'Saved to Notes' : 'Save to Notes'}
                              className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
                              style={{ color: isSaved ? '#10B981' : 'var(--setu-text-muted)' }}
                            >
                              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextFb = fb === 'up' ? null : 'up'
                                setFeedback((prev) => ({ ...prev, [msg.id]: nextFb }))
                                if (isUuid(msg.id)) {
                                  setuAiApi.updateMessage(msg.id, { feedback: nextFb }).catch(() => {})
                                }
                                showToast('Feedback recorded')
                              }}
                              title="Helpful"
                              className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
                              style={{ color: fb === 'up' ? 'var(--setu-text-primary)' : 'var(--setu-text-muted)' }}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextFb = fb === 'down' ? null : 'down'
                                setFeedback((prev) => ({ ...prev, [msg.id]: nextFb }))
                                if (isUuid(msg.id)) {
                                  setuAiApi.updateMessage(msg.id, { feedback: nextFb }).catch(() => {})
                                }
                                showToast('Feedback recorded')
                              }}
                              title="Not helpful"
                              className="p-1.5 rounded-lg bg-transparent border-none cursor-pointer"
                              style={{ color: fb === 'down' ? 'var(--setu-text-primary)' : 'var(--setu-text-muted)' }}
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Floating Bottom Composer Dock */}
            <div
              className="absolute inset-x-0 bottom-0 pt-10 pb-3 px-4 sm:px-6 pointer-events-none"
              style={{ background: 'var(--setu-grad-bottom)' }}
            >
              <div className="max-w-3xl mx-auto pointer-events-auto">
                {renderComposer()}
                <p className="text-[11px] text-center mt-2 mb-0" style={{ color: 'var(--setu-text-faint)' }}>
                  SETU AI uses your DAKSH learning profile to guide responses. Verify critical code before deploying.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Subtle Toast */}
      {toastText && (
        <div
          className="fixed bottom-5 right-5 z-50 px-3.5 py-2 rounded-xl text-xs font-medium shadow-2xl pointer-events-none"
          style={{
            background: 'var(--setu-bg-surface-2)',
            border: '1px solid var(--setu-border-default)',
            color: 'var(--setu-text-primary)',
          }}
        >
          {toastText}
        </div>
      )}
    </div>
  )
}
