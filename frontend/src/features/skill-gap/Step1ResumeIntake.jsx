import { motion } from 'framer-motion'
import { UploadCloud, CheckCircle, ArrowRight, Trash2, RefreshCw, FileText } from 'lucide-react'

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function Step1ResumeIntake({
  setResumeSource,
  customResumeFile,
  setCustomResumeFile,
  onNext,
}) {
  const openFilePicker = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.pdf,.docx,.txt'
    input.onchange = (evt) => {
      const file = evt.target.files?.[0]
      if (file) {
        setCustomResumeFile(file)
        if (setResumeSource) setResumeSource('custom')
      }
    }
    input.click()
  }

  const handleRemoveFile = (e) => {
    e.stopPropagation()
    setCustomResumeFile(null)
    if (setResumeSource) setResumeSource('custom')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer?.files?.[0]
    if (file) {
      setCustomResumeFile(file)
      if (setResumeSource) setResumeSource('custom')
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 4px', fontFamily: 'Outfit, sans-serif' }}>
          Step 1: Upload Candidate CV
        </h3>
        <p style={{ fontSize: '13.5px', color: 'var(--text-muted)' }}>
          Upload your latest resume (PDF, DOCX, or TXT) to initialize the competency scanner.
        </p>
      </div>

      <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto 24px' }}>
        <div
          onClick={!customResumeFile ? openFilePicker : undefined}
          style={{
            background: 'var(--surface-glass)',
            border: customResumeFile ? '2px solid var(--primary)' : '1px solid var(--border)',
            borderRadius: 'var(--radius-xl)',
            padding: '28px',
            cursor: customResumeFile ? 'default' : 'pointer',
            transition: 'all 0.2s ease',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'var(--surface-soft)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <UploadCloud size={20} color="var(--primary)" />
              </div>
              <div>
                <h4 style={{ fontSize: '15px', fontWeight: 800, margin: 0 }}>Upload CV</h4>
                <span style={{ fontSize: '11.5px', color: 'var(--text-subtle)' }}>PDF, DOCX, TXT format (Max 5MB)</span>
              </div>
            </div>

            {customResumeFile && <CheckCircle size={20} color="var(--primary)" />}
          </div>

          <div
            onClick={openFilePicker}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            style={{
              border: '2px dashed var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '40px 24px',
              minHeight: '190px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              background: 'var(--surface-soft)',
              marginBottom: '18px',
              cursor: 'pointer',
            }}
          >
            {customResumeFile ? (
              <>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <FileText size={22} color="var(--primary)" />
                </div>
                <p style={{ fontSize: '14px', fontWeight: 700, margin: 0, color: 'var(--text)', wordBreak: 'break-word' }}>
                  {customResumeFile.name}
                </p>
                <p style={{ fontSize: '11.5px', color: '#10B981', fontWeight: 600, margin: '6px 0 14px' }}>
                  {formatFileSize(customResumeFile.size)} • Ready for multi-signal extraction
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      openFilePicker()
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '9999px',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      color: 'var(--text)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <RefreshCw size={13} />
                    <span>Replace CV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '9999px',
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#EF4444',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={13} />
                    <span>Delete CV</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <UploadCloud size={30} color="var(--text-muted)" style={{ marginBottom: '10px' }} />
                <p style={{ fontSize: '13.5px', fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                  Click or Drag CV Here
                </p>
                <p style={{ fontSize: '11.5px', color: 'var(--text-subtle)', margin: '6px 0 0' }}>
                  Browse local files to upload your resume
                </p>
              </>
            )}
          </div>

          <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', margin: 0 }}>
            Upload your latest resume with your skills, projects, internships, or certifications.
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
        <button
          type="button"
          onClick={onNext}
          className="btn btn-primary"
          style={{
            padding: '12px 28px',
            borderRadius: '99px',
            fontSize: '14px',
            fontWeight: 800,
            gap: '8px',
            boxShadow: '0 4px 16px var(--primary-glow)',
            cursor: 'pointer',
          }}
        >
          <span>Continue to Step 2: Target Benchmark</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </motion.div>
  )
}
