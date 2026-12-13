import { useState, useId } from 'react'

export default function SpiderwebRadarChart({
  size = 340,
  competencies = [],
  targetLabel = 'Target Benchmark',
  candidateLabel = 'Your Verified Level',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const rawId = useId()
  const gradId = `radar-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const items = Array.isArray(competencies) ? competencies : []
  const count = items.length || 1
  const center = size / 2
  const radius = size * 0.31
  const labelRadius = size * 0.42
  const rings = [25, 50, 75, 100]

  const getPoint = (index, valuePct, rScale = radius) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2
    const r = (Math.max(0, Math.min(100, valuePct)) / 100) * rScale
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
      angle,
    }
  }

  const buildPolygonPoints = (values) =>
    values
      .map((val, i) => {
        const pt = getPoint(i, val)
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
      })
      .join(' ')

  const benchmarkPoints = buildPolygonPoints(items.map((c) => c.benchmark ?? 80))
  const candidatePoints = buildPolygonPoints(items.map((c) => c.candidateScore ?? 0))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: `${size}px` }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Concentric Web Rings */}
          {rings.map((ringPct) => {
            const ringPts = buildPolygonPoints(items.map(() => ringPct))
            return (
              <polygon
                key={ringPct}
                points={ringPts}
                fill="none"
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray={ringPct === 100 ? 'none' : '3 3'}
              />
            )
          })}

          {/* Axis Spokes */}
          {items.map((item, idx) => {
            const outer = getPoint(idx, 100)
            return (
              <line
                key={`axis-${item.name}`}
                x1={center}
                y1={center}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--border)"
                strokeWidth="1"
              />
            )
          })}

          {/* Target Benchmark Polygon (Sky Blue Dashed) */}
          {items.length >= 3 && (
            <polygon
              points={benchmarkPoints}
              fill="rgba(56, 189, 248, 0.08)"
              stroke="#38BDF8"
              strokeWidth="1.7"
              strokeDasharray="5 4"
            />
          )}

          {/* Candidate Verified Polygon (Emerald-Cyan Gradient) */}
          {items.length >= 3 && (
            <polygon
              points={candidatePoints}
              fill={`url(#${gradId})`}
              stroke="#10B981"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points (Emerald if meets benchmark, Amber if gap) */}
          {items.map((item, idx) => {
            const score = item.candidateScore ?? 0
            const benchmark = item.benchmark ?? 80
            const isStrong = score >= benchmark
            const ptColor = isStrong ? '#10B981' : '#F59E0B'
            const pt = getPoint(idx, score)
            const isHovered = hoveredIdx === idx
            return (
              <g
                key={`pt-${item.name}`}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={10}
                    fill={ptColor}
                    fillOpacity="0.22"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4.5}
                  fill={ptColor}
                  stroke="var(--surface)"
                  strokeWidth="2"
                />
              </g>
            )
          })}

          {/* Axis Labels */}
          {items.map((item, idx) => {
            const pt = getPoint(idx, 100, labelRadius)
            const cos = Math.cos(pt.angle)
            const textAnchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end'
            const isHovered = hoveredIdx === idx
            const isStrong = (item.candidateScore ?? 0) >= (item.benchmark ?? 80)
            return (
              <text
                key={`lbl-${item.name}`}
                x={pt.x}
                y={pt.y}
                textAnchor={textAnchor}
                dominantBaseline="middle"
                style={{
                  fontSize: '10.5px',
                  fontWeight: isHovered ? 700 : 600,
                  fill: isHovered
                    ? isStrong
                      ? '#10B981'
                      : '#F59E0B'
                    : 'var(--text-muted)',
                  fontFamily: 'var(--font-sans, Plus Jakarta Sans, sans-serif)',
                  cursor: 'pointer',
                  transition: 'fill 150ms ease',
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {item.name}
              </text>
            )
          })}
        </svg>

        {/* Hover Pill */}
        {hoveredIdx !== null && items[hoveredIdx] && (
          <div
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '7px 11px',
              fontSize: '11px',
              boxShadow: 'var(--shadow-md)',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: '2px' }}>
              {items[hoveredIdx].name}
            </div>
            <div style={{ fontFamily: 'monospace', display: 'flex', gap: '8px' }}>
              <span
                style={{
                  color:
                    items[hoveredIdx].candidateScore >= items[hoveredIdx].benchmark
                      ? '#10B981'
                      : '#F59E0B',
                  fontWeight: 700,
                }}
              >
                You: {items[hoveredIdx].candidateScore}%
              </span>
              <span style={{ color: '#38BDF8', fontWeight: 600 }}>
                Target: {items[hoveredIdx].benchmark}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Color-Coded Legend */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          marginTop: '10px',
          fontSize: '11.5px',
          color: 'var(--text-muted)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: '12px',
              height: '3px',
              borderRadius: '2px',
              background: '#10B981',
              display: 'inline-block',
            }}
          />
          <span>{candidateLabel}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: '12px',
              height: '0px',
              borderTop: '2px dashed #38BDF8',
              display: 'inline-block',
            }}
          />
          <span>{targetLabel}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: '#F59E0B',
              display: 'inline-block',
            }}
          />
          <span>Focus Gap</span>
        </span>
      </div>
    </div>
  )
}
