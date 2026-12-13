import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import './learningHub.css'
import {
  DEFAULT_BOOTCAMP_COURSE,
  BOOTCAMP_NODES,
  getBootcampNodeStatus,
} from './bootcampData'
import LearningHubEmptyState from './components/LearningHubEmptyState'
import SetuAiWidget from './components/SetuAiWidget'
import CreatePathModal from './components/CreatePathModal'
import GenerationSequence from './components/GenerationSequence'
import FlowMapCanvas from './components/FlowMapCanvas'
import StepDetailDrawer from './components/StepDetailDrawer'
import VideoClassroomView from './components/VideoClassroomView'

const PATHS_STORAGE_KEY = 'daksh_learning_paths_v2'
const ACTIVE_PATH_ID_KEY = 'daksh_active_learning_path_id_v2'
const LEGACY_BOOTCAMP_KEY = 'serpentine_agentic_ai_v1'
const LEGACY_CUSTOM_COURSE_KEY = 'daksh-active-course'
const LEGACY_CUSTOM_STEPS_KEY = 'daksh-learning-steps'

function createDefaultBootcampEntry(completedIds = [1], fastTrack = false) {
  return {
    ...DEFAULT_BOOTCAMP_COURSE,
    steps: BOOTCAMP_NODES,
    completedIds,
    fastTrack,
  }
}

function getInitialPathsState() {
  try {
    // 1. Check new multi-path storage
    const savedPathsStr = localStorage.getItem(PATHS_STORAGE_KEY)
    const savedActiveId = localStorage.getItem(ACTIVE_PATH_ID_KEY)

    if (savedPathsStr) {
      const parsedPaths = JSON.parse(savedPathsStr)
      if (Array.isArray(parsedPaths) && parsedPaths.length > 0) {
        const hasBootcamp = parsedPaths.some((p) => p.id === DEFAULT_BOOTCAMP_COURSE.id)
        const normalizedPaths = hasBootcamp
          ? parsedPaths
          : [createDefaultBootcampEntry(), ...parsedPaths]
        const activeId = normalizedPaths.some((p) => p.id === savedActiveId)
          ? savedActiveId
          : normalizedPaths[0].id
        return { paths: normalizedPaths, activePathId: activeId }
      }
    }

    // 2. Migrate any legacy progress/custom course into multi-path list
    let bootcampCompleted = [1]
    let bootcampFastTrack = false
    const legacyBootcampStr = localStorage.getItem(LEGACY_BOOTCAMP_KEY)
    if (legacyBootcampStr) {
      try {
        const parsed = JSON.parse(legacyBootcampStr)
        if (Array.isArray(parsed.completedIds)) bootcampCompleted = parsed.completedIds
        bootcampFastTrack = Boolean(parsed.fastTrack)
      } catch {
        // ignore
      }
    }

    const initialPaths = [createDefaultBootcampEntry(bootcampCompleted, bootcampFastTrack)]
    let activeId = DEFAULT_BOOTCAMP_COURSE.id

    const legacyCourseStr = localStorage.getItem(LEGACY_CUSTOM_COURSE_KEY)
    const legacyStepsStr = localStorage.getItem(LEGACY_CUSTOM_STEPS_KEY)
    if (legacyCourseStr && legacyStepsStr) {
      try {
        const legacyCourse = JSON.parse(legacyCourseStr)
        const legacySteps = JSON.parse(legacyStepsStr)
        if (
          legacyCourse &&
          !legacyCourse.isBootcampDefault &&
          Array.isArray(legacySteps) &&
          legacySteps.length > 0
        ) {
          const customCompleted = legacySteps
            .filter((s) => s.status === 'completed')
            .map((s) => s.id)
          const customEntry = {
            ...legacyCourse,
            isBootcampDefault: false,
            steps: legacySteps,
            completedIds: customCompleted,
            fastTrack: false,
          }
          initialPaths.push(customEntry)
          activeId = customEntry.id
        }
      } catch {
        // ignore
      }
    }

    return { paths: initialPaths, activePathId: activeId }
  } catch (e) {
    console.warn('Error reading learning hub paths:', e)
  }

  return {
    paths: [createDefaultBootcampEntry()],
    activePathId: DEFAULT_BOOTCAMP_COURSE.id,
  }
}

export default function LearningRoadmapView({ onNavigateToActive, onNavigateToHome }) {
  const initial = getInitialPathsState()
  const [paths, setPaths] = useState(initial.paths)
  const [activePathId, setActivePathId] = useState(initial.activePathId)
  const [currentScreen, setCurrentScreen] = useState('flow-map')

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedDrawerStep, setSelectedDrawerStep] = useState(null)
  const [activeClassroomStep, setActiveClassroomStep] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [toastText, setToastText] = useState('')
  const [pendingNodeQuery, setPendingNodeQuery] = useState(null)

  const activePath = paths.find((p) => p.id === activePathId) || paths[0]
  const steps = activePath?.steps || []
  const completedIds = activePath?.completedIds || []
  const fastTrack = Boolean(activePath?.fastTrack)

  const showToast = useCallback((text) => {
    setToastText(text)
    setTimeout(() => {
      setToastText((curr) => (curr === text ? '' : curr))
    }, 2400)
  }, [])

  // Persist all paths & activePathId
  useEffect(() => {
    try {
      localStorage.setItem(PATHS_STORAGE_KEY, JSON.stringify(paths))
      localStorage.setItem(ACTIVE_PATH_ID_KEY, activePathId)
      const bootcamp = paths.find((p) => p.isBootcampDefault)
      if (bootcamp) {
        localStorage.setItem(
          LEGACY_BOOTCAMP_KEY,
          JSON.stringify({
            completedIds: bootcamp.completedIds,
            fastTrack: Boolean(bootcamp.fastTrack),
          })
        )
      }
    } catch (e) {
      console.warn('Failed to persist learning paths:', e)
    }
  }, [paths, activePathId])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowDeleteModal(false)
        setSelectedDrawerStep(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const updateActivePath = useCallback(
    (updater) => {
      setPaths((prev) =>
        prev.map((p) => (p.id === activePathId ? updater(p) : p))
      )
    },
    [activePathId]
  )

  const handleOpenCreateModal = () => setIsCreateModalOpen(true)

  const handleSelectPath = (pathId) => {
    setActivePathId(pathId)
    setSelectedDrawerStep(null)
    setActiveClassroomStep(null)
    setCurrentScreen('flow-map')
  }

  // Add a newly generated path WITHOUT removing existing paths
  const handleGenerateMap = (compiledCourse) => {
    const lectures = Array.isArray(compiledCourse?.lectures) ? compiledCourse.lectures : []
    const initialSteps = lectures.map((lec, idx) => ({
      id: lec.id,
      num: idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`,
      stepNumber: idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`,
      title: lec.title,
      shortTitle: lec.title,
      meta: lec.duration || '25 mins',
      duration: lec.duration || '25 mins',
      url: lec.url,
      type: idx === lectures.length - 1 && lectures.length > 2 ? 'boss' : 'core',
      xp: 500,
      status: idx === 0 ? 'current' : 'upcoming',
      desc: `Custom learning milestone for ${compiledCourse.title}.`,
      topics: [`Watch & review: ${lec.title}`, 'Capture structured takeaways in Study Notes'],
      tech: [],
    }))

    const newPathEntry = {
      ...compiledCourse,
      isBootcampDefault: false,
      metaSummary: `${lectures.length} Lectures • ${compiledCourse.durationLabel || `${compiledCourse.weeks || 6} Weeks`}`,
      steps: initialSteps,
      completedIds: [],
      fastTrack: false,
    }

    setPaths((prev) => [...prev, newPathEntry])
    setActivePathId(newPathEntry.id)
    setSelectedDrawerStep(null)
    setIsCreateModalOpen(false)
    setCurrentScreen('generating')
  }

  const handleGenerationComplete = useCallback(() => {
    setCurrentScreen('flow-map')
  }, [])

  const handleToggleFastTrack = (enabled) => {
    updateActivePath((p) => ({ ...p, fastTrack: enabled }))
    showToast(enabled ? 'Fast-Track enabled: Python bypassed' : 'Fast-Track disabled')
  }

  const handleDemoProgress = () => {
    updateActivePath((p) => ({ ...p, completedIds: [1, 2, 3, 4, 5, 6] }))
    showToast('Demo Progress applied (50% complete)')
  }

  const handleToggleComplete = (nodeId) => {
    updateActivePath((p) => {
      const prevIds = p.completedIds || []
      const exists = prevIds.includes(nodeId)
      const nextIds = exists ? prevIds.filter((id) => id !== nodeId) : [...prevIds, nodeId]
      if (!exists) {
        const label =
          typeof nodeId === 'number' ? String(nodeId).padStart(2, '0') : 'milestone'
        showToast(`Milestone ${label} completed!`)
      }
      return {
        ...p,
        completedIds: nextIds,
        steps: p.isBootcampDefault
          ? p.steps
          : p.steps.map((s) =>
              s.id === nodeId
                ? { ...s, status: exists ? 'upcoming' : 'completed' }
                : s
            ),
      }
    })
  }

  const handleCompleteLecture = (stepId) => {
    updateActivePath((p) => {
      const prevIds = p.completedIds || []
      const nextIds = prevIds.includes(stepId) ? prevIds : [...prevIds, stepId]
      return {
        ...p,
        completedIds: nextIds,
        steps: p.isBootcampDefault
          ? p.steps
          : p.steps.map((s) => (s.id === stepId ? { ...s, status: 'completed' } : s)),
      }
    })
    setSelectedDrawerStep(null)
    setActiveClassroomStep(null)
    setCurrentScreen('flow-map')
    showToast('Milestone marked as completed!')
  }

  const handleDeleteSingleStep = (stepId) => {
    if (!activePath || activePath.isBootcampDefault) return
    const remaining = (activePath.steps || [])
      .filter((s) => s.id !== stepId)
      .map((s, idx) => ({
        ...s,
        num: idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`,
        stepNumber: idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`,
      }))

    setSelectedDrawerStep(null)

    if (remaining.length === 0) {
      const remainingPaths = paths.filter((p) => p.id !== activePath.id)
      const nextPaths =
        remainingPaths.length > 0 ? remainingPaths : [createDefaultBootcampEntry()]
      setPaths(nextPaths)
      setActivePathId(nextPaths[0].id)
      showToast('Empty custom path removed')
    } else {
      updateActivePath((p) => ({
        ...p,
        steps: remaining,
        completedIds: (p.completedIds || []).filter((id) => id !== stepId),
      }))
      showToast('Milestone removed from roadmap')
    }
  }

  const handleConfirmResetOrDelete = () => {
    if (activePath?.isBootcampDefault) {
      updateActivePath((p) => ({ ...p, completedIds: [1], fastTrack: false }))
      setShowDeleteModal(false)
      setSelectedDrawerStep(null)
      showToast('Bootcamp progress reset to Node 01')
    } else {
      const remainingPaths = paths.filter((p) => p.id !== activePath.id)
      const nextPaths =
        remainingPaths.length > 0 ? remainingPaths : [createDefaultBootcampEntry()]
      setPaths(nextPaths)
      setActivePathId(nextPaths[0].id)
      setShowDeleteModal(false)
      setSelectedDrawerStep(null)
      setCurrentScreen('flow-map')
      showToast('Custom path deleted. Switched to saved roadmap.')
    }
  }

  const resolveDrawerStatus = (node) => {
    if (!node) return 'upcoming'
    if (activePath?.isBootcampDefault) {
      return getBootcampNodeStatus(node.id, completedIds, fastTrack)
    }
    if (completedIds.includes(node.id) || node.status === 'completed') return 'completed'
    const firstIncomplete = steps.find(
      (s) => !completedIds.includes(s.id) && s.status !== 'completed'
    )
    if (firstIncomplete && firstIncomplete.id === node.id) return 'active'
    return 'upcoming'
  }

  const handleOpenClassroom = (stepNode) => {
    setActiveClassroomStep(stepNode)
    setSelectedDrawerStep(null)
    setCurrentScreen('classroom')
  }

  const handleAskSetuAboutNode = (node) => {
    setSelectedDrawerStep(null)
    setPendingNodeQuery({ node, ts: Date.now() })
  }

  const clearPendingNodeQuery = useCallback(() => {
    setPendingNodeQuery(null)
  }, [])

  return (
    <div
      className="learning-hub-content-container"
      style={{
        position: 'relative',
        minHeight: '100%',
        width: '100%',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Subtle Toast Notification */}
      {toastText && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[80] px-4 py-2 rounded-full text-xs font-medium shadow-2xl pointer-events-none"
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--border-strong)',
            color: 'var(--text)',
          }}
        >
          {toastText}
        </div>
      )}

      <AnimatePresence mode="wait">
        {currentScreen === 'empty' && (
          <motion.div
            key="empty-state"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <LearningHubEmptyState
              paths={paths}
              activePathId={activePath?.id}
              onSelectPath={handleSelectPath}
              onCreatePath={handleOpenCreateModal}
              onNavigateToHome={onNavigateToHome || onNavigateToActive}
              onResumePath={() => setCurrentScreen('flow-map')}
            />
          </motion.div>
        )}

        {currentScreen === 'generating' && (
          <motion.div
            key="generating-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <GenerationSequence
              courseData={activePath}
              onComplete={handleGenerationComplete}
            />
          </motion.div>
        )}

        {currentScreen === 'flow-map' && (
          <motion.div
            key="flow-map-state"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <FlowMapCanvas
              courseData={activePath}
              paths={paths}
              activePathId={activePath?.id}
              onSelectPath={handleSelectPath}
              steps={steps}
              completedIds={completedIds}
              fastTrack={fastTrack}
              onToggleFastTrack={handleToggleFastTrack}
              onDemoProgress={handleDemoProgress}
              onSelectStep={(node) => setSelectedDrawerStep(node)}
              onAddActivity={handleOpenCreateModal}
              onBackToOverview={() => setCurrentScreen('empty')}
              onNavigateToHome={onNavigateToHome || onNavigateToActive}
              onDeletePath={() => setShowDeleteModal(true)}
              onFitToast={showToast}
            />
          </motion.div>
        )}

        {currentScreen === 'classroom' && (
          <motion.div
            key="classroom-state"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <VideoClassroomView
              step={activeClassroomStep}
              courseTitle={activePath?.title}
              onBackToMap={() => setCurrentScreen('flow-map')}
              onCompleteLecture={handleCompleteLecture}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset / Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="lh-obsidian-card rounded-2xl max-w-sm w-full p-5 shadow-2xl"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <h3 className="text-sm font-bold mb-1.5 m-0" style={{ color: 'var(--text)' }}>
              {activePath?.isBootcampDefault
                ? 'Reset Bootcamp Progress?'
                : 'Delete This Custom Path?'}
            </h3>
            <p className="text-xs leading-relaxed mb-5 m-0" style={{ color: 'var(--text-muted)' }}>
              {activePath?.isBootcampDefault
                ? 'This will reset your Agentic AI Bootcamp milestone progress back to Node 01. Your other saved paths will remain untouched.'
                : `This will delete "${activePath?.title}". All your other saved paths (including the Agentic AI Bootcamp) will remain intact.`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium lh-obsidian-pill cursor-pointer"
                style={{ color: 'var(--text)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetOrDelete}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  background: 'rgba(239, 68, 68, 0.18)',
                  color: 'var(--error)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                }}
              >
                {activePath?.isBootcampDefault ? 'Reset Progress' : 'Delete Path'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Path Modal */}
      <CreatePathModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onGenerateMap={handleGenerateMap}
      />

      {/* Right-Side Slide-Over Node Inspector Drawer */}
      <StepDetailDrawer
        selectedStep={selectedDrawerStep}
        status={resolveDrawerStatus(selectedDrawerStep)}
        fastTrack={fastTrack}
        onClose={() => setSelectedDrawerStep(null)}
        onToggleComplete={handleToggleComplete}
        onOpenClassroom={handleOpenClassroom}
        onAskSetuAboutNode={handleAskSetuAboutNode}
        onDeleteStep={!activePath?.isBootcampDefault ? handleDeleteSingleStep : undefined}
      />

      {/* Bottom-Right Floating SETU AI Co-Pilot */}
      <SetuAiWidget
        pendingNodeQuery={pendingNodeQuery}
        onClearPendingNodeQuery={clearPendingNodeQuery}
      />
    </div>
  )
}
