import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  RotateCcw,
  Play,
  ExternalLink,
} from 'lucide-react'

function getYouTubeEmbedUrl(url) {
  if (!url) return null
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/)
  return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1&rel=0` : null
}

const DEFAULT_NOTE =
  'Key takeaway: LangGraph models agentic workflows as stateful graphs with nodes, conditional edges, persistence checkpointers, and human-in-the-loop interrupts.'

export default function VideoClassroomView({
  step,
  courseTitle,
  onBackToMap,
  onCompleteLecture,
}) {
  const [isPlayingEmbed, setIsPlayingEmbed] = useState(false)
  const notesStorageKey = step?.id ? `daksh-learning-notes-${step.id}` : null

  const [notes, setNotes] = useState(() => {
    if (notesStorageKey) {
      try {
        const saved = localStorage.getItem(notesStorageKey)
        if (saved !== null) return saved
      } catch {
        // ignore storage errors
      }
    }
    return DEFAULT_NOTE
  })

  useEffect(() => {
    if (!notesStorageKey) return
    try {
      localStorage.setItem(notesStorageKey, notes)
    } catch {
      // ignore storage errors
    }
  }, [notes, notesStorageKey])

  const embedUrl = getYouTubeEmbedUrl(step?.url)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        maxWidth: '1100px',
        margin: '0 auto',
        fontFamily: 'var(--font-sans)',
        gap: '16px',
      }}
    >
      {/* Top Header & Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <button
          type="button"
          onClick={onBackToMap}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '9999px',
            border: '1px solid var(--border)',
            background: 'var(--surface-card)',
            color: 'var(--text)',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={14} />
          <span>Back to Roadmap</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '9999px',
              background: 'var(--primary-dim)',
              color: 'var(--accent)',
            }}
          >
            STAGE {step?.stepNumber || '01'}
          </span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>
            {step?.title}
          </span>
        </div>

        <motion.button
          type="button"
          onClick={() => onCompleteLecture(step.id)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 18px',
            borderRadius: '9999px',
            background: 'var(--gradient-primary)',
            color: 'var(--on-acc)',
            border: 'none',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 14px -2px var(--primary-glow)',
          }}
        >
          <CheckCircle2 size={15} />
          <span>Mark as Completed (+100 XP)</span>
        </motion.button>
      </div>

      {/* Main Split Grid */}
      <div className="lh-classroom-grid">
        {/* Left: Video Player Shell */}
        <div
          style={{
            background: 'var(--surface-card)',
            borderRadius: '24px',
            border: '1px solid var(--border)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 16:9 Video Canvas */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              paddingBottom: '56.25%',
              background: '#0A0A0A',
            }}
          >
            {isPlayingEmbed && embedUrl ? (
              <iframe
                src={embedUrl}
                title={step?.title || 'Lecture video'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  border: 'none',
                }}
              />
            ) : (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  padding: '20px',
                  textAlign: 'center',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (embedUrl) setIsPlayingEmbed(true)
                  }}
                  aria-label="Play lecture"
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: '#FFFFFF',
                    color: '#000000',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    marginBottom: '12px',
                    boxShadow: '0 6px 24px rgba(255, 255, 255, 0.22)',
                  }}
                >
                  <Play size={24} fill="#000000" style={{ marginLeft: '3px' }} />
                </button>
                <h3 style={{ fontSize: '16px', fontWeight: 600, margin: '0 0 4px 0', color: '#FFFFFF' }}>
                  {step?.title}
                </h3>
                <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.68)', margin: 0 }}>
                  Duration: {step?.duration || '24:18 mins'}
                  {embedUrl ? ' - Click play to stream' : ''}
                </p>
              </div>
            )}
          </div>

          {/* Fallback external lecture link */}
          <div
            style={{
              padding: '10px 18px',
              background: 'var(--surface-soft)',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11.5px',
              color: 'var(--text-muted)',
            }}
          >
            <span>Having playback issues?</span>
            <a
              href={step?.url || 'https://www.youtube.com'}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--accent)',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>Watch on YouTube</span>
              <ExternalLink size={12} />
            </a>
          </div>

          {/* Under-video Controls & Retention Badge */}
          <div
            style={{
              padding: '14px 18px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--success)',
                padding: '3px 10px',
                borderRadius: '9999px',
                background: 'var(--success-dim)',
              }}
            >
              <RotateCcw size={12} />
              <span>SuperMemo SM-2 Active Recall Ready</span>
            </span>

            <span style={{ fontSize: '12px', color: 'var(--text-subtle)', fontFamily: 'var(--font-mono)' }}>
              Course: {courseTitle}
            </span>
          </div>
        </div>

        {/* Right: Study Notes Panel */}
        <div
          style={{
            background: 'var(--surface-card)',
            borderRadius: '24px',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minHeight: '420px',
            maxHeight: '520px',
          }}
        >
          <div
            style={{
              padding: '13px 16px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                color: 'var(--text)',
                fontWeight: 600,
                fontSize: '13px',
              }}
            >
              <FileText size={14} style={{ color: 'var(--accent)' }} />
              <span>Study Notes</span>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-subtle)', fontFamily: 'var(--font-mono)' }}>
              STAGE {step?.stepNumber || '01'}
            </span>
          </div>

          <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Take timestamped notes here..."
              style={{
                width: '100%',
                flex: 1,
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                padding: '12px',
                fontSize: '13px',
                color: 'var(--text)',
                lineHeight: 1.5,
                resize: 'none',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-subtle)', marginTop: '8px', textAlign: 'right' }}>
              Auto-saved locally in your browser
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
