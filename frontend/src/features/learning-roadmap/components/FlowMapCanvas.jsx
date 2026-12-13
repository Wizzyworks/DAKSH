import { useState } from 'react'
import {
  Video,
  Terminal,
  Trophy,
  Check,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Plus,
  ArrowLeft,
  Trash2,
  HelpCircle,
  FileText,
} from 'lucide-react'
import {
  ALL_TECH_BADGES,
  SERPENTINE_SEGMENTS,
  getBootcampNodeStatus,
  isBootcampTechUnlocked,
} from '../bootcampData'

function getNodeIcon(node, status) {
  if (status === 'completed') {
    return <Check className="w-5 h-5" strokeWidth={2.6} />
  }
  if (node.type === 'boss') {
    return <Trophy className="w-5 h-5" strokeWidth={2} />
  }
  if (node.type === 'lab' || node.type === 'challenge' || node.type === 'project') {
    return <Terminal className="w-5 h-5" strokeWidth={2} />
  }
  if (node.type === 'quiz') {
    return <HelpCircle className="w-5 h-5" strokeWidth={2} />
  }
  if (node.type === 'spec') {
    return <FileText className="w-5 h-5" strokeWidth={2} />
  }
  return <Video className="w-5 h-5" strokeWidth={1.9} />
}

export default function FlowMapCanvas({
  courseData,
  paths = [],
  activePathId,
  onSelectPath,
  steps = [],
  completedIds = [],
  fastTrack = false,
  onToggleFastTrack,
  onDemoProgress,
  onSelectStep,
  onAddActivity,
  onBackToOverview,
  onNavigateToHome,
  onDeletePath,
  onFitToast,
}) {
  const [zoomLevel, setZoomLevel] = useState(1)
  const [tooltip, setTooltip] = useState(null)

  const isBootcamp = Boolean(courseData?.isBootcampDefault)
  const safeSteps = Array.isArray(steps) ? steps : []

  // Status resolver for both default 12-node bootcamp and custom created courses
  const resolveStatus = (node, idx) => {
    if (isBootcamp) {
      return getBootcampNodeStatus(node.id, completedIds, fastTrack)
    }
    if (completedIds.includes(node.id) || node.status === 'completed') return 'completed'
    const firstIncompleteIdx = safeSteps.findIndex(
      (s) => !completedIds.includes(s.id) && s.status !== 'completed'
    )
    if (firstIncompleteIdx === idx) return 'active'
    return 'upcoming'
  }

  const completedCount = safeSteps.filter(
    (s) => completedIds.includes(s.id) || s.status === 'completed'
  ).length
  const totalCount = safeSteps.length || 1
  const progressPercent = Math.round((completedCount / totalCount) * 100)

  const totalXp = safeSteps.reduce((sum, n) => sum + (n.xp || 500), 0)
  const earnedXp = safeSteps.reduce(
    (sum, n) =>
      sum + (completedIds.includes(n.id) || n.status === 'completed' ? (n.xp || 500) : 0),
    0
  )

  const handleZoomIn = () => setZoomLevel((z) => Math.min(1.35, +(z + 0.12).toFixed(2)))
  const handleZoomOut = () => setZoomLevel((z) => Math.max(0.72, +(z - 0.12).toFixed(2)))
  const handleFitMap = () => {
    setZoomLevel(1)
    if (onFitToast) onFitToast('Map centered & fitted')
  }

  const handleMouseMove = (e, node) => {
    const pad = 16
    let x = e.clientX + pad
    let y = e.clientY + pad
    if (x + 280 > window.innerWidth) x = e.clientX - 280 - pad
    if (y + 120 > window.innerHeight) y = e.clientY - 120 - pad
    setTooltip({ node, x, y })
  }

  // Fallback serpentine coordinates for custom created courses (non-bootcamp)
  const COLS = 4
  const customPositions = safeSteps.map((step, idx) => {
    if (isBootcamp && step.pos) {
      return { ...step, index: idx }
    }
    const row = Math.floor(idx / COLS)
    const colInRow = idx % COLS
    const effectiveCol = row % 2 === 0 ? colInRow : COLS - 1 - colInRow
    const x = 160 + effectiveCol * 280
    const y = 125 + row * 205
    return {
      ...step,
      num: step.stepNumber || (idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`),
      shortTitle: step.shortTitle || step.title,
      meta: step.meta || step.duration || '25 mins',
      xp: step.xp || 500,
      pos: { x, y },
      row,
      index: idx,
    }
  })

  const customTotalRows = Math.max(1, Math.ceil(customPositions.length / COLS))
  const svgHeight = isBootcamp ? 660 : Math.max(440, 125 + (customTotalRows - 1) * 205 + 125)

  const customSegments = !isBootcamp
    ? customPositions.slice(0, -1).map((curr, idx) => {
        const next = customPositions[idx + 1]
        const sameRow = curr.row === next.row
        let d = ''
        if (sameRow) {
          const fromLeft = curr.pos.x < next.pos.x
          const startX = fromLeft ? curr.pos.x + 42 : curr.pos.x - 42
          const endX = fromLeft ? next.pos.x - 48 : next.pos.x + 48
          d = `M ${startX} ${curr.pos.y} L ${endX} ${next.pos.y}`
        } else {
          const isRightEdge = curr.pos.x > 600
          const startX = isRightEdge ? curr.pos.x + 42 : curr.pos.x - 42
          const endX = isRightEdge ? next.pos.x + 48 : next.pos.x - 48
          const curveX = isRightEdge ? curr.pos.x + 132 : curr.pos.x - 132
          d = `M ${startX} ${curr.pos.y} C ${curveX} ${curr.pos.y}, ${curveX} ${next.pos.y}, ${endX} ${next.pos.y}`
        }
        return { from: curr.id, to: next.id, d, fromIdx: idx, toIdx: idx + 1 }
      })
    : []

  const unlockedTechCount = isBootcamp
    ? ALL_TECH_BADGES.filter((t) => isBootcampTechUnlocked(t.nodeId, completedIds, fastTrack)).length
    : 0

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        maxWidth: '1440px',
        margin: '0 auto',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* 1. TOP NAVIGATION BAR */}
      <nav className="w-full pb-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-4">
          {onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="lh-obsidian-pill hover:opacity-90 transition-colors px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
              style={{ color: 'var(--text)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              <span>Pathways Overview</span>
            </button>
          )}
          {onNavigateToHome && (
            <button
              type="button"
              onClick={onNavigateToHome}
              className="text-xs sm:text-[13px] font-medium transition-colors cursor-pointer bg-transparent border-none"
              style={{ color: 'var(--text-muted)' }}
            >
              Dashboard Home
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isBootcamp && onDemoProgress && (
            <button
              type="button"
              onClick={onDemoProgress}
              className="lh-obsidian-pill hover:opacity-90 transition-colors px-3 py-1.5 rounded-full text-xs font-medium hidden sm:inline-flex items-center gap-1.5 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title="Simulate 50% course completion"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Demo Progress</span>
            </button>
          )}

          {onAddActivity && (
            <button
              type="button"
              onClick={onAddActivity}
              className="lh-obsidian-pill hover:opacity-90 transition-colors px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              style={{ color: 'var(--text)' }}
            >
              <Plus className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              <span>New Path</span>
            </button>
          )}

          {onDeletePath && (
            <button
              type="button"
              onClick={onDeletePath}
              className="transition-colors px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                background: 'rgba(239, 68, 68, 0.08)',
                color: 'var(--error)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
              }}
              title="Reset or delete this learning path"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Full Path</span>
            </button>
          )}
        </div>
      </nav>

      {/* SAVED PATHS SWITCHER (Shown when 2+ paths exist) */}
      {Array.isArray(paths) && paths.length > 1 && onSelectPath && (
        <div className="w-full mb-3 flex items-center gap-2 overflow-x-auto pb-1">
          <span
            className="text-[11px] font-medium shrink-0 mr-1"
            style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
          >
            SAVED PATHS ({paths.length}):
          </span>
          {paths.map((p) => {
            const isCurrent = p.id === activePathId
            const done = (p.completedIds || []).length
            const total = (p.steps || []).length || 1
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPath(p.id)}
                className="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all cursor-pointer"
                style={
                  isCurrent
                    ? {
                        background: 'var(--accent)',
                        color: 'var(--on-acc)',
                        border: 'none',
                      }
                    : {
                        background: 'var(--lh-pill-bg)',
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border)',
                      }
                }
              >
                <span className="truncate max-w-[220px]">{p.title}</span>
                <span
                  className="text-[10px] opacity-75"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {done}/{total}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* 2. HEADER CARD */}
      <section className="w-full mb-4">
        <div className="lh-obsidian-card rounded-2xl px-5 sm:px-6 py-4 sm:py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap mb-1.5">
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-widest uppercase"
                style={{
                  background: 'var(--primary-dim)',
                  border: '1px solid var(--border-accent)',
                  color: 'var(--accent)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                SERPENTINE FLOW MAP
              </span>
              <span style={{ color: 'var(--text-subtle)' }} className="text-xs">
                &bull;
              </span>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {completedCount} of {totalCount} Milestones Completed
              </span>
              {courseData?.metaSummary && (
                <>
                  <span style={{ color: 'var(--text-subtle)' }} className="text-xs hidden sm:inline">
                    &bull;
                  </span>
                  <span
                    className="text-xs hidden sm:inline"
                    style={{ color: 'var(--text-subtle)', fontFamily: 'var(--font-mono)' }}
                  >
                    {courseData.metaSummary}
                  </span>
                </>
              )}
            </div>
            <h1
              className="text-lg sm:text-xl lg:text-[22px] font-bold tracking-tight truncate m-0"
              style={{ color: 'var(--text)' }}
            >
              {courseData?.title || 'Complete Agentic AI Bootcamp: LangGraph & LangChain'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Fast-Track (Skip Python) Toggle Pill */}
            {isBootcamp && onToggleFastTrack && (
              <label className="lh-obsidian-pill px-3.5 py-1.5 rounded-full inline-flex items-center gap-2.5 cursor-pointer select-none">
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Fast-Track (Skip Python)
                </span>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={fastTrack}
                    onChange={(e) => onToggleFastTrack(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4 rounded-full bg-zinc-700 peer-checked:bg-emerald-500/80 transition-colors border border-white/10" />
                  <div className="absolute left-0.5 top-0.5 w-3 h-3 bg-white rounded-full transition-transform peer-checked:translate-x-4" />
                </div>
              </label>
            )}

            {/* Live Progress + XP Pill */}
            <div className="lh-obsidian-pill px-3.5 py-1.5 rounded-full inline-flex items-center gap-2.5 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>{progressPercent}% Complete</span>
              </span>
              <span className="w-px h-3" style={{ background: 'var(--border-strong)' }} />
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                {earnedXp.toLocaleString()} / {totalXp.toLocaleString()} XP
              </span>
            </div>

            {/* Working Zoom Controls */}
            <div className="lh-obsidian-pill p-1 rounded-full inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Zoom Out"
                className="w-7 h-7 rounded-full hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer bg-transparent border-none"
                style={{ color: 'var(--text-muted)' }}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom In"
                className="w-7 h-7 rounded-full hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer bg-transparent border-none"
                style={{ color: 'var(--text-muted)' }}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFitMap}
                className="px-2.5 h-7 rounded-full hover:bg-white/[0.08] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer bg-transparent border-none"
                style={{ color: 'var(--text)' }}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fit Map</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MAIN SERPENTINE FLOW CANVAS CARD */}
      <div className="relative flex-1 min-h-[600px] lg:min-h-[680px] lh-obsidian-card lh-dot-grid-bg rounded-2xl overflow-hidden flex flex-col">
        {/* Desktop / Tablet Serpentine Canvas Viewport */}
        <div className="hidden md:flex flex-1 items-center justify-center overflow-x-auto overflow-y-hidden px-6 pt-6 pb-28 relative">
          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center center',
              transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
              aspectRatio: isBootcamp ? '1160 / 660' : `1160 / ${svgHeight}`,
            }}
            className="relative w-full min-w-[780px] max-w-[1160px] mx-auto"
          >
            {/* Subtle Phase Watermark Labels */}
            {isBootcamp && (
              <div className="pointer-events-none select-none absolute inset-0">
                <span
                  className="absolute left-3 top-[6%] text-[10px] tracking-[0.22em] uppercase"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--lh-watermark)' }}
                >
                  PHASE 01 &middot; FOUNDATION
                </span>
                <span
                  className="absolute right-3 top-[38.5%] text-[10px] tracking-[0.22em] uppercase"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--lh-watermark)' }}
                >
                  PHASE 02 &middot; LANGCHAIN &amp; RAG
                </span>
                <span
                  className="absolute left-3 top-[69.5%] text-[10px] tracking-[0.22em] uppercase"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--lh-watermark)' }}
                >
                  PHASE 03 &middot; LANGGRAPH &amp; PRODUCTION
                </span>
              </div>
            )}

            {/* Serpentine SVG Flow Paths */}
            <svg
              viewBox={`0 0 1160 ${svgHeight}`}
              className="w-full h-full block overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <marker
                  id="lh-arrow-muted"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--lh-connector-muted)" />
                </marker>
                <marker
                  id="lh-arrow-white"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--lh-connector-active)" />
                </marker>
                <marker
                  id="lh-arrow-emerald"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#10B981" />
                </marker>
                <marker
                  id="lh-arrow-bypass"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--lh-bypass)" />
                </marker>
              </defs>

              {/* Connector Segments */}
              <g>
                {(isBootcamp ? SERPENTINE_SEGMENTS : customSegments).map((seg, idx) => {
                  const fromNode = customPositions.find((n) => n.id === seg.from)
                  const toNode = customPositions.find((n) => n.id === seg.to)
                  const fromStatus = fromNode ? resolveStatus(fromNode, seg.fromIdx ?? idx) : 'upcoming'
                  const toStatus = toNode ? resolveStatus(toNode, seg.toIdx ?? idx + 1) : 'upcoming'

                  const isBypassedSeg =
                    isBootcamp &&
                    fastTrack &&
                    (seg.from === 2 || seg.to === 2) &&
                    !completedIds.includes(2)

                  if (isBypassedSeg) {
                    return (
                      <path
                        key={`seg-${idx}`}
                        d={seg.d}
                        fill="none"
                        stroke="var(--lh-connector-muted)"
                        strokeOpacity="0.45"
                        strokeWidth="1.8"
                        strokeDasharray="5 6"
                        strokeLinecap="round"
                      />
                    )
                  }

                  if (fromStatus === 'completed' && toStatus === 'completed') {
                    return (
                      <path
                        key={`seg-${idx}`}
                        d={seg.d}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        markerEnd="url(#lh-arrow-emerald)"
                        style={{ filter: 'drop-shadow(0 0 5px rgba(16, 185, 129, 0.5))' }}
                      />
                    )
                  }

                  if (fromStatus === 'completed' && toStatus === 'active') {
                    return (
                      <path
                        key={`seg-${idx}`}
                        d={seg.d}
                        fill="none"
                        stroke="var(--lh-connector-active)"
                        strokeWidth="2.2"
                        strokeDasharray="6 6"
                        strokeLinecap="round"
                        markerEnd="url(#lh-arrow-white)"
                      />
                    )
                  }

                  return (
                    <path
                      key={`seg-${idx}`}
                      d={seg.d}
                      fill="none"
                      stroke="var(--lh-connector-muted)"
                      strokeWidth="1.8"
                      strokeDasharray="5 6"
                      strokeLinecap="round"
                      markerEnd="url(#lh-arrow-muted)"
                    />
                  )
                })}
              </g>

              {/* Fast-Track Bypass Bridge (01 -> 03) */}
              {isBootcamp && (
                <g
                  className="transition-opacity duration-500 pointer-events-none"
                  style={{ opacity: fastTrack ? 1 : 0 }}
                >
                  <path
                    d="M 185 88 Q 440 8 695 88"
                    stroke="var(--lh-bypass)"
                    strokeWidth="2.2"
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                    markerEnd="url(#lh-arrow-bypass)"
                    className="lh-animate-dash"
                  />
                  <g transform="translate(366, 22)">
                    <rect
                      x="0"
                      y="0"
                      width="148"
                      height="22"
                      rx="11"
                      fill="var(--lh-card-bg)"
                      stroke="var(--lh-bypass)"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    <text
                      x="74"
                      y="14.5"
                      textAnchor="middle"
                      fill="var(--lh-bypass)"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="var(--font-mono)"
                    >
                      FAST-TRACK BYPASS
                    </text>
                  </g>
                </g>
              )}
            </svg>

            {/* Interactive Milestone Nodes Overlay */}
            <div className="absolute inset-0 pointer-events-none">
              {customPositions.map((node, idx) => {
                const status = resolveStatus(node, idx)
                const leftPct = (node.pos.x / 1160) * 100
                const topPct = (node.pos.y / svgHeight) * 100
                const isLab = node.type === 'lab' || node.type === 'challenge' || node.type === 'project'
                const shapeClass = isLab ? 'rounded-2xl' : 'rounded-full'

                let boxStyle = {
                  background: 'var(--lh-node-bg)',
                  border: '1px solid var(--lh-node-border)',
                  color: 'var(--text-muted)',
                }
                let badgeStyle = {
                  background: 'var(--surface-soft)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                }
                let extraClasses = ''

                if (status === 'completed') {
                  boxStyle = {
                    background: 'var(--lh-node-completed-bg)',
                    border: '2px solid #10B981',
                    color: '#10B981',
                    boxShadow: '0 0 24px rgba(16, 185, 129, 0.22)',
                  }
                  badgeStyle = {
                    background: '#10B981',
                    color: '#000000',
                    border: 'none',
                  }
                } else if (status === 'active') {
                  boxStyle = {
                    background: 'var(--lh-node-active-bg)',
                    border: '2px solid var(--accent)',
                    color: 'var(--accent)',
                  }
                  badgeStyle = {
                    background: 'var(--accent)',
                    color: 'var(--on-acc)',
                    border: 'none',
                  }
                  extraClasses = `lh-node-active-pulse ${
                    node.type === 'boss' ? 'ring-2 ring-amber-400/60' : ''
                  }`
                } else if (status === 'skipped') {
                  boxStyle = {
                    background: 'var(--lh-card-bg)',
                    border: '1px dashed var(--border-strong)',
                    color: 'var(--text-subtle)',
                    opacity: 0.5,
                  }
                  badgeStyle = {
                    background: 'var(--surface-soft)',
                    color: 'var(--text-subtle)',
                    border: 'none',
                  }
                } else if (node.type === 'boss') {
                  boxStyle = {
                    background: 'var(--lh-node-boss-bg)',
                    border: '1px solid rgba(245, 158, 11, 0.5)',
                    color: '#F59E0B',
                  }
                  badgeStyle = {
                    background: 'rgba(245, 158, 11, 0.18)',
                    color: '#FBBF24',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                  }
                  extraClasses = 'lh-node-boss-glow'
                }

                return (
                  <div
                    key={node.id}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectStep(node)}
                      onMouseEnter={(e) => handleMouseMove(e, node)}
                      onMouseMove={(e) => handleMouseMove(e, node)}
                      onMouseLeave={() => setTooltip(null)}
                      style={boxStyle}
                      className={`relative w-[68px] h-[68px] ${shapeClass} ${extraClasses} flex items-center justify-center transition-all duration-200 hover:scale-105 focus:outline-none cursor-pointer`}
                    >
                      {getNodeIcon(node, status)}
                      <span
                        style={{ ...badgeStyle, fontFamily: 'var(--font-mono)' }}
                        className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                      >
                        {node.num}
                      </span>
                      {status === 'skipped' && (
                        <span
                          style={{ fontFamily: 'var(--font-mono)' }}
                          className="absolute -bottom-2 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[8px] font-bold tracking-wider text-zinc-400"
                        >
                          SKIPPED
                        </span>
                      )}
                    </button>

                    <div className="mt-3 w-[165px] text-center pointer-events-none select-none">
                      <div
                        className={`text-[12px] font-semibold leading-snug ${
                          status === 'skipped' ? 'line-through opacity-55' : ''
                        }`}
                        style={{
                          color:
                            status === 'active' || status === 'completed'
                              ? 'var(--text)'
                              : node.type === 'boss'
                              ? '#F59E0B'
                              : 'var(--text-muted)',
                        }}
                      >
                        {node.shortTitle}
                      </div>
                      <div
                        className="text-[10px] mt-0.5"
                        style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
                      >
                        {node.meta}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Mobile Responsive Vertical Timeline (< md) */}
        <div className="md:hidden p-4 pb-28 space-y-3 overflow-y-auto">
          {customPositions.map((node, idx) => {
            const status = resolveStatus(node, idx)
            const isLab = node.type === 'lab' || node.type === 'challenge' || node.type === 'project'
            const shapeClass = isLab ? 'rounded-2xl' : 'rounded-full'

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectStep(node)}
                className="w-full text-left rounded-xl p-3.5 lh-obsidian-card transition-all flex items-center gap-3.5 cursor-pointer"
                style={{
                  borderColor:
                    status === 'completed'
                      ? 'rgba(16, 185, 129, 0.45)'
                      : status === 'active'
                      ? 'var(--accent)'
                      : node.type === 'boss'
                      ? 'rgba(245, 158, 11, 0.35)'
                      : 'var(--border)',
                  opacity: status === 'skipped' ? 0.55 : 1,
                }}
              >
                <div
                  className={`w-11 h-11 shrink-0 ${shapeClass} flex items-center justify-center relative`}
                  style={{
                    background:
                      status === 'completed'
                        ? 'var(--lh-node-completed-bg)'
                        : status === 'active'
                        ? 'var(--lh-node-active-bg)'
                        : 'var(--lh-node-bg)',
                    border:
                      status === 'completed'
                        ? '1.5px solid #10B981'
                        : status === 'active'
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border)',
                    color:
                      status === 'completed'
                        ? '#10B981'
                        : status === 'active'
                        ? 'var(--accent)'
                        : 'var(--text-muted)',
                  }}
                >
                  {getNodeIcon(node, status)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[10px]"
                      style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}
                    >
                      {node.num}
                    </span>
                    <span
                      className="text-[10px] truncate"
                      style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-subtle)' }}
                    >
                      {node.meta}
                    </span>
                  </div>
                  <div className="text-xs font-semibold truncate mt-0.5" style={{ color: 'var(--text)' }}>
                    {node.title}
                  </div>
                </div>
                <span
                  className="text-[10px] shrink-0"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    color: status === 'completed' ? '#10B981' : 'var(--text-subtle)',
                  }}
                >
                  +{node.xp} XP
                </span>
              </button>
            )
          })}
        </div>

        {/* 4. BOTTOM FLOATING BAR: TECH STACK DOCK */}
        {isBootcamp && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex items-end justify-start gap-3 z-20">
            <div
              className="pointer-events-auto max-w-[calc(100%-160px)] sm:max-w-[74%] lh-obsidian-pill backdrop-blur-xl rounded-2xl px-3.5 py-2 shadow-2xl"
              style={{ background: 'var(--surface-glass)' }}
            >
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    Tech Stack Unlocked
                  </span>
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      background: 'var(--surface-soft)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {unlockedTechCount}/{ALL_TECH_BADGES.length}
                  </span>
                </div>
                <span className="w-px h-4 shrink-0" style={{ background: 'var(--border-strong)' }} />
                <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                  {ALL_TECH_BADGES.map((t) => {
                    const unlocked = isBootcampTechUnlocked(t.nodeId, completedIds, fastTrack)
                    const targetNode = customPositions.find((n) => n.id === t.nodeId)
                    return (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => targetNode && onSelectStep(targetNode)}
                        className="shrink-0 px-2 py-0.5 rounded-md text-[10px] transition-all cursor-pointer"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          background: unlocked ? 'rgba(16, 185, 129, 0.14)' : 'var(--surface-soft)',
                          border: unlocked
                            ? '1px solid rgba(16, 185, 129, 0.4)'
                            : '1px solid var(--border)',
                          color: unlocked ? '#10B981' : 'var(--text-muted)',
                        }}
                      >
                        {t.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* HOVER TOOLTIP */}
      {tooltip && (
        <div
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            background: 'var(--surface-card)',
            border: '1px solid var(--border-strong)',
          }}
          className="fixed z-50 pointer-events-none max-w-xs backdrop-blur-xl rounded-xl p-3 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span
              className="text-[10px] uppercase tracking-wider"
              style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}
            >
              NODE {tooltip.node.num} &bull; {tooltip.node.meta}
            </span>
            <span
              className="text-[10px] text-emerald-400 font-semibold"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              +{tooltip.node.xp} XP
            </span>
          </div>
          <div className="text-xs font-semibold leading-snug mb-1.5" style={{ color: 'var(--text)' }}>
            {tooltip.node.title}
          </div>
          <div className="flex flex-wrap gap-1">
            {tooltip.node.tech && tooltip.node.tech.length > 0 ? (
              tooltip.node.tech.map((t) => (
                <span
                  key={t}
                  className="px-1.5 py-0.5 rounded text-[10px]"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    background: 'var(--surface-soft)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {t}
                </span>
              ))
            ) : (
              <span className="text-[10px]" style={{ color: 'var(--text-subtle)' }}>
                {tooltip.node.type === 'boss'
                  ? 'Hands-on Boss Project'
                  : 'Core Curriculum Milestone'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
