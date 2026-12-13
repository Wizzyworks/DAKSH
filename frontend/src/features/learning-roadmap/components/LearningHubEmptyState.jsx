import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Layers,
  Plus,
  Zap,
  RotateCcw,
  BookOpen,
} from 'lucide-react'

export default function LearningHubEmptyState({
  paths = [],
  activePathId,
  onSelectPath,
  onCreatePath,
  onNavigateToHome,
  hasActiveCourse,
  onResumePath,
  onLoadBootcamp,
}) {
  const highlights = [
    { icon: Zap, label: 'Adaptive', desc: 'Custom pace' },
    { icon: RotateCcw, label: 'Spaced Recall', desc: '7-14-21-30d' },
    { icon: BookOpen, label: 'Structured', desc: 'Curated lectures' },
  ]

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        padding: '8px 16px 40px',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Top-Corner Back Button */}
      {onNavigateToHome && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={onNavigateToHome}
            className="btn btn-outline btn-sm"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '99px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              background: 'var(--surface-card)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <ArrowLeft size={13} />
            <span>Back to Dashboard</span>
          </button>

          {hasActiveCourse && onResumePath && (
            <button
              type="button"
              onClick={onResumePath}
              className="btn btn-outline btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '99px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                background: 'var(--surface-card)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <span>Resume Active Flow Map</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      )}

      <div
        style={{
          maxWidth: '620px',
          margin: '0 auto',
          paddingTop: '12px',
        }}
      >
        {/* 1. Header Section */}
        <div style={{ marginBottom: '22px', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '9999px',
              background: 'var(--primary-dim)',
              border: '1px solid var(--border-accent)',
              marginBottom: '10px',
            }}
          >
            <Layers size={12} style={{ color: 'var(--accent)' }} />
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 600,
                color: 'var(--accent)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontFamily: 'var(--font-mono)',
              }}
            >
              STRUCTURED LEARNING ROADMAP
            </span>
          </div>

          <h1
            style={{
              fontSize: '28px',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text)',
              margin: '0 0 6px 0',
              lineHeight: 1.2,
            }}
          >
            My Learning Hub
          </h1>

          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--text-muted)',
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            Personalized competency tracks calibrated to your placement and technical goals.
          </p>
        </div>

        {/* 2. Soft Floating Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: 'var(--surface-card)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid var(--border)',
            borderRadius: '26px',
            padding: '28px 26px 24px',
            boxShadow: 'var(--shadow-lg)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Soft ambient background glow */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '-50px',
              right: '-50px',
              width: '200px',
              height: '200px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, var(--primary-glow) 0%, transparent 70%)',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />

          <div
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            {/* Organic Concentric Rings */}
            <div
              style={{
                position: 'relative',
                width: '72px',
                height: '72px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-6px',
                  borderRadius: '50%',
                  border: '1px dashed var(--border-accent)',
                  opacity: 0.6,
                  animation: 'lh-spin 24s linear infinite',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  background: 'var(--primary-dim)',
                  border: '1px solid var(--border-strong)',
                }}
              />
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: 'var(--gradient-primary)',
                  color: 'var(--on-acc)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 18px -3px var(--primary-glow)',
                }}
              >
                <Compass size={22} />
              </div>
            </div>

            <h2
              style={{
                fontSize: '20px',
                fontWeight: 700,
                letterSpacing: '-0.015em',
                color: 'var(--text)',
                margin: '0 0 8px 0',
                lineHeight: 1.3,
              }}
            >
              Ready to start your learning journey?
            </h2>

            <p
              style={{
                fontSize: '13.5px',
                color: 'var(--text-muted)',
                lineHeight: 1.55,
                maxWidth: '470px',
                margin: '0 0 22px 0',
              }}
            >
              Follow the 12-milestone <strong style={{ color: 'var(--text)' }}>Complete Agentic AI Bootcamp: LangGraph &amp; LangChain</strong> roadmap or build your own custom curriculum with curated lectures and study notes.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', marginBottom: '22px' }}>
              {onResumePath && (
                <motion.button
                  type="button"
                  onClick={onResumePath}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '11px 24px',
                    borderRadius: '9999px',
                    background: 'var(--gradient-primary)',
                    color: 'var(--on-acc)',
                    border: 'none',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                    cursor: 'pointer',
                    boxShadow: '0 6px 20px -3px var(--primary-glow), var(--shadow-sm)',
                  }}
                >
                  <Compass size={16} />
                  <span>Open Active Roadmap</span>
                </motion.button>
              )}

              <motion.button
                type="button"
                onClick={onCreatePath}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 24px',
                  borderRadius: '9999px',
                  background: onResumePath ? 'var(--surface-soft)' : 'var(--gradient-primary)',
                  color: onResumePath ? 'var(--text)' : 'var(--on-acc)',
                  border: onResumePath ? '1px solid var(--border-strong)' : 'none',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>Create Custom Path</span>
              </motion.button>
            </div>

            {/* Saved Paths List */}
            {Array.isArray(paths) && paths.length > 0 && onSelectPath && (
              <div
                style={{
                  width: '100%',
                  textAlign: 'left',
                  marginBottom: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    color: 'var(--text-subtle)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  SAVED LEARNING PATHS ({paths.length})
                </div>
                {paths.map((p) => {
                  const done = (p.completedIds || []).length
                  const total = (p.steps || []).length || 1
                  const pct = Math.round((done / total) * 100)
                  const isActive = p.id === activePathId
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPath(p.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '11px 14px',
                        borderRadius: '14px',
                        background: isActive ? 'var(--primary-dim)' : 'var(--surface-soft)',
                        border: isActive
                          ? '1px solid var(--border-accent)'
                          : '1px solid var(--border)',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 600,
                            color: 'var(--text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {p.title}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-muted)',
                            fontFamily: 'var(--font-mono)',
                            marginTop: '2px',
                          }}
                        >
                          {done}/{total} Milestones • {pct}% Complete
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 600,
                          color: 'var(--accent)',
                          flexShrink: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <span>Open</span>
                        <ArrowRight size={13} />
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                paddingTop: '16px',
                borderTop: '1px solid var(--border)',
              }}
            >
              {highlights.map((item, idx) => {
                const Icon = item.icon
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      background: 'var(--surface-soft)',
                      border: '1px solid var(--border)',
                      fontSize: '11.5px',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        background: 'var(--primary-dim)',
                        color: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={11} />
                    </div>
                    <div>
                      <span style={{ fontWeight: 600, color: 'var(--text)' }}>{item.label}:</span>{' '}
                      <span>{item.desc}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
