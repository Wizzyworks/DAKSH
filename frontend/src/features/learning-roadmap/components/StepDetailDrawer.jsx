import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Check, Bot, Play, Trash2 } from 'lucide-react'

export default function StepDetailDrawer({
  selectedStep,
  status = 'upcoming',
  fastTrack = false,
  onClose,
  onToggleComplete,
  onOpenClassroom,
  onAskSetuAboutNode,
  onDeleteStep,
}) {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)

  useEffect(() => {
    setShowConfirmDelete(false)
  }, [selectedStep?.id])

  if (!selectedStep) return null

  const isCompleted = status === 'completed'
  const isActive = status === 'active'
  const isSkipped = status === 'skipped'
  const isBoss = selectedStep.type === 'boss'
  const isLab =
    selectedStep.type === 'lab' ||
    selectedStep.type === 'challenge' ||
    selectedStep.type === 'project'

  const topics = Array.isArray(selectedStep.topics) ? selectedStep.topics : []
  const tech = Array.isArray(selectedStep.tech) ? selectedStep.tech : []
  const xp = selectedStep.xp || 500

  return (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 70,
          pointerEvents: 'none',
          fontFamily: 'var(--font-sans)',
        }}
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(2px)',
            WebkitBackdropFilter: 'blur(2px)',
            pointerEvents: 'auto',
          }}
        />

        {/* Slide-Over Inspector Drawer */}
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            maxWidth: '430px',
            background: 'var(--lh-card-bg)',
            borderLeft: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-xl)',
            display: 'flex',
            flexDirection: 'column',
            pointerEvents: 'auto',
          }}
        >
          {/* Drawer Header */}
          <div
            className="px-6 py-5 flex items-start justify-between gap-4"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span
                  className="px-2 py-0.5 rounded-md text-[11px] font-semibold"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    background: 'var(--surface-soft)',
                    color: 'var(--text)',
                  }}
                >
                  {selectedStep.num || selectedStep.stepNumber || '01'}
                </span>
                {selectedStep.phase && (
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}
                  >
                    {selectedStep.phase}
                  </span>
                )}
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                  style={
                    isBoss
                      ? {
                          background: 'rgba(245, 158, 11, 0.15)',
                          color: '#FBBF24',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                        }
                      : isLab
                      ? {
                          background: 'var(--primary-dim)',
                          color: 'var(--text)',
                          border: '1px solid var(--border-strong)',
                        }
                      : {
                          background: 'var(--surface-soft)',
                          color: 'var(--text-muted)',
                          border: '1px solid var(--border)',
                        }
                  }
                >
                  {isBoss ? 'Boss Project' : isLab ? 'Hands-on Lab' : 'Core Module'}
                </span>
              </div>

              <h2 className="text-lg font-bold leading-snug m-0" style={{ color: 'var(--text)' }}>
                {selectedStep.title}
              </h2>
              <p
                className="text-xs mt-1 m-0"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}
              >
                {selectedStep.meta || selectedStep.duration || '25 mins'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onDeleteStep && (
                <button
                  type="button"
                  onClick={() => setShowConfirmDelete(true)}
                  aria-label="Delete step"
                  className="p-2 rounded-full transition-colors cursor-pointer"
                  style={{
                    color: 'var(--error)',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspector"
                className="p-2 rounded-full transition-colors cursor-pointer bg-transparent border-none"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Status & XP Strip */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--surface-soft)', border: '1px solid var(--border)' }}
              >
                <div
                  className="text-[10px] uppercase tracking-wider"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
                >
                  Status
                </div>
                <div
                  className="text-xs font-semibold mt-1"
                  style={{
                    color: isCompleted
                      ? '#10B981'
                      : isActive
                      ? 'var(--text)'
                      : isSkipped
                      ? '#67E8F9'
                      : 'var(--text-muted)',
                  }}
                >
                  {isCompleted
                    ? 'Completed'
                    : isActive
                    ? 'Active / Next Up'
                    : isSkipped
                    ? 'Skipped (Fast-Track)'
                    : 'Upcoming'}
                </div>
              </div>

              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--surface-soft)', border: '1px solid var(--border)' }}
              >
                <div
                  className="text-[10px] uppercase tracking-wider"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
                >
                  Milestone Reward
                </div>
                <div
                  className="text-xs font-semibold mt-1 text-emerald-400"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  +{xp} XP
                </div>
              </div>
            </div>

            {/* Overview */}
            <div>
              <h3
                className="text-[11px] uppercase tracking-wider mb-2 m-0"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
              >
                Overview
              </h3>
              <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--text-muted)' }}>
                {selectedStep.desc ||
                  'Complete this milestone to build practical mastery and unlock the next stage in your learning roadmap.'}
              </p>
            </div>

            {/* Curriculum Topics */}
            {topics.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3
                    className="text-[11px] uppercase tracking-wider m-0"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
                  >
                    Curriculum Topics
                  </h3>
                  <span
                    className="text-[11px]"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
                  >
                    {topics.length} topics
                  </span>
                </div>
                <ul className="space-y-2 list-none p-0 m-0">
                  {topics.map((topic, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl text-xs"
                      style={{
                        background: 'var(--surface-soft)',
                        border: '1px solid var(--border)',
                        color: 'var(--text)',
                      }}
                    >
                      <span
                        className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          background: isCompleted ? 'rgba(16, 185, 129, 0.2)' : 'var(--surface)',
                          color: isCompleted ? '#10B981' : 'var(--text-subtle)',
                        }}
                      >
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                      <span className="leading-snug">{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tech Stack Unlocked */}
            <div>
              <h3
                className="text-[11px] uppercase tracking-wider mb-2.5 m-0"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
              >
                Tech Stack Unlocked
              </h3>
              <div className="flex flex-wrap gap-2">
                {tech.length > 0 ? (
                  tech.map((t) => {
                    const unlocked = isCompleted || (selectedStep.id === 2 && fastTrack)
                    return (
                      <span
                        key={t}
                        className="px-2.5 py-1 rounded-lg text-xs"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          background: unlocked ? 'rgba(16, 185, 129, 0.15)' : 'var(--surface-soft)',
                          border: unlocked
                            ? '1px solid rgba(16, 185, 129, 0.35)'
                            : '1px solid var(--border)',
                          color: unlocked ? '#10B981' : 'var(--text-muted)',
                        }}
                      >
                        {t}
                      </span>
                    )
                  })
                ) : (
                  <span className="text-xs" style={{ color: 'var(--text-subtle)' }}>
                    Applies concepts from previous stack badges.
                  </span>
                )}
              </div>
            </div>

            {showConfirmDelete && onDeleteStep && (
              <div
                className="p-3.5 rounded-xl"
                style={{
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                }}
              >
                <p className="text-xs font-semibold m-0 mb-2.5" style={{ color: 'var(--text)' }}>
                  Delete this milestone from your custom roadmap?
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowConfirmDelete(false)}
                    className="px-3 py-1 rounded-full text-xs lh-obsidian-pill cursor-pointer"
                    style={{ color: 'var(--text)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfirmDelete(false)
                      onDeleteStep(selectedStep.id)
                    }}
                    className="px-3 py-1 rounded-full text-xs font-semibold border-none cursor-pointer"
                    style={{ background: 'var(--error)', color: '#FFFFFF' }}
                  >
                    Yes, Delete
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer Actions */}
          <div
            className="px-6 py-4 space-y-2.5"
            style={{
              borderTop: '1px solid var(--border)',
              background: 'var(--lh-canvas-bg)',
            }}
          >
            <button
              type="button"
              onClick={() => onToggleComplete(selectedStep.id)}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
              style={
                isCompleted
                  ? {
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#10B981',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                    }
                  : {
                      background: 'var(--accent)',
                      color: 'var(--on-acc)',
                      border: 'none',
                    }
              }
            >
              {isCompleted ? (
                <>
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                  <span>Completed (Click to Undo)</span>
                </>
              ) : (
                <span>Mark as Completed (+{xp} XP)</span>
              )}
            </button>

            {onOpenClassroom && (
              <button
                type="button"
                onClick={() => onOpenClassroom(selectedStep)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  background: 'var(--surface-soft)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Open Lecture Classroom &amp; Notes</span>
              </button>
            )}

            {onAskSetuAboutNode && (
              <button
                type="button"
                onClick={() => onAskSetuAboutNode(selectedStep)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                }}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Ask SETU AI about this node</span>
              </button>
            )}
          </div>
        </motion.aside>
      </div>
    </AnimatePresence>
  )
}
