import { useState, useEffect } from 'react'
import {
  ArrowRight,
  Target,
  Check,
  AlertTriangle,
  Star,
  Pencil,
  Compass,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import SpiderwebRadarChart from './SpiderwebRadarChart'

const TRACKED_ROLES = [
  {
    id: 'fullstack',
    title: 'Full Stack Developer',
    readiness: 78,
    isPrimary: true,
    competencies: [
      { name: 'Core JS & Async', benchmark: 85, candidateScore: 92, status: 'strong' },
      { name: 'Problem Solving', benchmark: 85, candidateScore: 90, status: 'strong' },
      { name: 'State Management', benchmark: 85, candidateScore: 81, status: 'strong' },
      { name: 'Backend APIs', benchmark: 85, candidateScore: 76, status: 'gap' },
      { name: 'System Design', benchmark: 80, candidateScore: 68, status: 'gap' },
      { name: 'DevOps & CI/CD', benchmark: 75, candidateScore: 62, status: 'gap' },
    ],
    lowestGap: 'DevOps & CI/CD (62%)',
  },
  {
    id: 'backend',
    title: 'Backend Engineer',
    readiness: 64,
    isPrimary: false,
    competencies: [
      { name: 'Node.js & Python', benchmark: 85, candidateScore: 85, status: 'strong' },
      { name: 'SQL & Indexing', benchmark: 85, candidateScore: 78, status: 'gap' },
      { name: 'Redis Caching', benchmark: 80, candidateScore: 50, status: 'gap' },
      { name: 'Kafka Queues', benchmark: 75, candidateScore: 40, status: 'gap' },
      { name: 'System Architecture', benchmark: 85, candidateScore: 65, status: 'gap' },
    ],
    lowestGap: 'Kafka Queues (40%)',
  },
]

export default function HomeView({ onNavigateToActive, onNavigateToLearning }) {
  const { user, updateDisplayName } = useAuth()
  const [activeRoleId, setActiveRoleId] = useState('fullstack')
  const currentRole = TRACKED_ROLES.find((r) => r.id === activeRoleId) || TRACKED_ROLES[0]

  const resolvedName =
    user?.name ||
    user?.profile?.full_name ||
    user?.profile?.first_name ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Candidate'

  const [isEditingName, setIsEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(resolvedName)

  useEffect(() => {
    setNameDraft(resolvedName)
  }, [resolvedName])

  const handleSaveName = (e) => {
    e.preventDefault()
    const trimmed = nameDraft.trim()
    if (trimmed && updateDisplayName) {
      updateDisplayName(trimmed)
    }
    setIsEditingName(false)
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 clamp(8px, 2vw, 20px)' }}>
      {/* 1. Header Banner */}
      <div style={{ marginBottom: '24px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: '9999px',
            background: 'var(--surface-soft)',
            color: 'var(--text)',
            fontSize: '11.5px',
            fontWeight: 600,
            marginBottom: '10px',
            border: '1px solid var(--border)',
          }}
        >
          <Compass size={12} />
          <span>Competency Command Center</span>
        </div>

        {/* Dynamic User Greeting & Inline Name Editor */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '6px',
          }}
        >
          {isEditingName ? (
            <form
              onSubmit={handleSaveName}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                autoFocus
                placeholder="Enter your name"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--text)',
                  borderRadius: '10px',
                  padding: '6px 12px',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: 'var(--text)',
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '7px 14px',
                  borderRadius: '9999px',
                  background: 'var(--text)',
                  color: 'var(--bg)',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(resolvedName)
                  setIsEditingName(false)
                }}
                aria-label="Cancel name edit"
                style={{
                  padding: '7px',
                  borderRadius: '9999px',
                  background: 'var(--surface-soft)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
              </button>
            </form>
          ) : (
            <>
              <h1
                style={{
                  fontSize: 'clamp(22px, 2.5vw, 28px)',
                  fontWeight: 800,
                  color: 'var(--text)',
                  margin: 0,
                  letterSpacing: '-0.025em',
                }}
              >
                Welcome back, {resolvedName}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(resolvedName)
                  setIsEditingName(true)
                }}
                title="Change display name"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  background: 'var(--surface-soft)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Pencil size={11} />
                <span>Edit Name</span>
              </button>
            </>
          )}
        </div>

        <p
          style={{
            fontSize: '13.5px',
            color: 'var(--text-muted)',
            margin: 0,
            maxWidth: '640px',
            lineHeight: 1.55,
          }}
        >
          Career Readiness &amp; Competency Hub — real-time skill telemetry synced across resume scans, diagnostic arena benchmarks, and learning hub sprints.
        </p>
      </div>

      {/* 2. Target Role Switcher Tabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '22px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginRight: '4px' }}>
          Target Track:
        </span>
        {TRACKED_ROLES.map((role) => {
          const isActive = role.id === activeRoleId
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => setActiveRoleId(role.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '6px 14px',
                borderRadius: '9999px',
                fontSize: '12px',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                border: isActive ? '1px solid var(--text)' : '1px solid var(--border)',
                background: isActive ? 'var(--text)' : 'var(--surface)',
                color: isActive ? 'var(--bg)' : 'var(--text-muted)',
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 180ms ease-out',
              }}
            >
              <Target size={13} />
              <span>{role.title}</span>
              <span style={{ fontFamily: 'monospace', fontSize: '11.5px', opacity: 0.85 }}>
                ({role.readiness}%)
              </span>
              {role.isPrimary && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    opacity: 0.9,
                  }}
                >
                  <Star size={10} fill="currentColor" />
                  <span>Primary</span>
                </span>
              )}
            </button>
          )
        })}

        <button
          type="button"
          onClick={onNavigateToActive}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 12px',
            borderRadius: '9999px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            border: '1px dashed var(--border)',
            background: 'transparent',
            color: 'var(--text-muted)',
            transition: 'color 180ms ease, border-color 180ms ease',
          }}
        >
          + Analyze New Role
        </button>
      </div>

      {/* 3. Hero Spiderweb Radar & Readiness Overview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '28px',
          padding: 'clamp(20px, 3vw, 32px)',
          marginBottom: '28px',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '20px',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        {/* Left: Dynamic Monochrome Spiderweb Chart */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}
          >
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text)' }}>
              Competency Spiderweb
            </span>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                fontFamily: 'monospace',
              }}
            >
              Live {currentRole.competencies.length}-Axis Evaluation
            </span>
          </div>
          <SpiderwebRadarChart
            size={340}
            competencies={currentRole.competencies}
            targetLabel={`${currentRole.title} Target`}
            candidateLabel={`${resolvedName}'s Verified Level`}
          />
        </div>

        {/* Right: Readiness Score & Action Sprint */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginBottom: '22px' }}>
              <div
                style={{
                  fontSize: '46px',
                  fontWeight: 800,
                  color: 'var(--text)',
                  lineHeight: 1,
                  fontFamily: 'monospace',
                  letterSpacing: '-0.03em',
                }}
              >
                {currentRole.readiness}%
              </div>
              <div>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: 'var(--text)',
                    display: 'block',
                  }}
                >
                  Readiness Score
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Benchmark for {currentRole.title}
                </span>
              </div>
            </div>

            {/* Verified Strengths */}
            <div style={{ marginBottom: '18px' }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Verified Strengths
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {currentRole.competencies
                  .filter((c) => c.candidateScore >= c.benchmark)
                  .map((c) => (
                    <span
                      key={c.name}
                      style={{
                        fontSize: '12px',
                        padding: '5px 11px',
                        borderRadius: '8px',
                        background: 'var(--surface-soft)',
                        color: 'var(--text)',
                        fontWeight: 600,
                        border: '1px solid var(--border)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Check size={12} strokeWidth={2.6} />
                      <span>{c.name}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}>
                        ({c.candidateScore}%)
                      </span>
                    </span>
                  ))}
              </div>
            </div>

            {/* Target Gaps */}
            <div>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Target Gaps to Address
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {currentRole.competencies
                  .filter((c) => c.candidateScore < c.benchmark)
                  .map((c) => (
                    <span
                      key={c.name}
                      style={{
                        fontSize: '12px',
                        padding: '5px 11px',
                        borderRadius: '8px',
                        background: 'transparent',
                        color: 'var(--text-muted)',
                        fontWeight: 500,
                        border: '1px dashed var(--border)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <AlertTriangle size={12} />
                      <span>{c.name}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: '11px', opacity: 0.85 }}>
                        ({c.candidateScore}%)
                      </span>
                    </span>
                  ))}
              </div>
            </div>
          </div>

          {/* Action Bridge: Connect to Learning Hub */}
          <div
            style={{
              padding: '16px 18px',
              borderRadius: '14px',
              background: 'var(--surface-soft)',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text)' }}>
                Recommended: Boost {currentRole.lowestGap}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px', lineHeight: 1.45 }}>
                Complete targeted sprint modules to calibrate and expand your competency score.
              </div>
            </div>

            <button
              type="button"
              onClick={onNavigateToLearning || onNavigateToActive}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '9999px',
                background: 'var(--text)',
                color: 'var(--bg)',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>Start Sprint</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
