import { useState, useRef, useEffect, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

import Header from './components/Header'
import HistoryPanel from './components/HistoryPanel'
import ClaudeUpload from './components/ClaudeUpload'
import ProcessingAnimation from './components/ProcessingAnimation'
import ResultSummary from './components/ResultSummary'
import RisksBlock from './components/RisksBlock'

import { useHistory } from './hooks/useHistory'
import { analyzeContract, readFileAsBase64, AnalysisError } from './api/claude'
import type { AnalysisResult } from './api/claude'
import { contracts, getRiskCounts } from './data/contracts'
import type { Document } from './types'

// ─── State machine ────────────────────────────────────────────────

type AppState = 'idle' | 'processing' | 'result'

// ─── Helpers ──────────────────────────────────────────────────────

function resultToDocument(result: AnalysisResult, file: File): Document {
  return {
    id: `custom-${Date.now()}`,
    title: result.title,
    docType: result.docType,
    pages: result.pages ?? Math.max(1, Math.ceil(file.size / 4096)),
    uploadedAt: new Date().toISOString(),
    status: 'reviewed',
    summary: {
      ...result.summary,
      currency: result.summary.currency ?? 'RUB',
    },
    history: [
      {
        id: 'h-auto-1',
        timestamp: new Date().toISOString(),
        event: 'AI-анализ завершён',
        actor: 'Claude claude-opus-4-6',
        note: `Файл: ${file.name}`,
      },
    ],
    aiGenerated: result.aiGenerated,
  }
}

// ─── Motion variants ──────────────────────────────────────────────

// ease-in for exits: things leaving accelerate out
const EASE_IN  = [0.4, 0, 1, 1] as const
const EASE_OUT = [0.22, 1, 0.36, 1] as const

// idle → processing: idle exits with y↑, processing enters from y↓
const idlePanel = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } },
  exit:    { opacity: 0, y: -6, transition: { duration: 0.18, ease: EASE_IN } },
}

// processing enters after 60ms delay; exits with scale-down
const processingPanel = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE_OUT, delay: 0.06 } },
  exit:    { opacity: 0, scale: 0.98, transition: { duration: 0.2, ease: EASE_IN } },
}

// result enters after 80ms delay from y↓; exits with instant opacity cut (40ms)
const resultPanel = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT, delay: 0.08 } },
  exit:    { opacity: 0, transition: { duration: 0.04 } },
}

// ─── CTA section ──────────────────────────────────────────────────

function CtaSection() {
  const [email,     setEmail]     = useState('')
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email) return
    setSubmitted(true)
  }

  return (
    <div className="relative py-12 px-6">

      {/* 80px gradient fade from transparent to bg-base — blends content above */}
      <div className="absolute -top-20 inset-x-0 h-20 pointer-events-none cta-fade" />

      <div className="max-w-[1400px] mx-auto flex flex-col items-center text-center gap-5">

        <div className="flex flex-col items-center gap-1.5">
          <h2
            className="text-primary"
            style={{ fontSize: '1.125rem', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.3 }}
          >
            Внедрить СВИТОК в вашу компанию
          </h2>
          <p
            className="text-secondary"
            style={{ fontSize: '0.875rem', lineHeight: 1.5 }}
          >
            Оставьте email — свяжемся в течение дня
          </p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {submitted ? (
            <motion.p
              key="thanks"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } }}
              exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_IN } }}
              className="text-success font-medium"
              style={{ fontSize: '0.875rem' }}
            >
              ✓ Отлично, скоро свяжемся
            </motion.p>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } }}
              exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_IN } }}
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-2 w-full max-w-sm"
            >
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="email@company.ru"
                required
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-base
                           text-primary text-[13px] font-mono placeholder:text-secondary/40
                           focus:outline-none focus:border-accent
                           transition-[border-color] duration-[120ms]"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-accent hover:bg-[#3579F1] text-white
                           text-sm font-medium whitespace-nowrap
                           transition-colors duration-[120ms] cursor-pointer"
                style={{ letterSpacing: '-0.01em' }}
              >
                Подписаться
              </button>
            </motion.form>
          )}
        </AnimatePresence>

      </div>
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────

export default function App() {
  const [appState,        setAppState]  = useState<AppState>('idle')
  const [activeDoc,       setActiveDoc] = useState<Document | null>(null)
  const [processingTitle, setTitle]     = useState('')
  const [apiError,        setApiError]  = useState<string | null>(null)

  const history        = useHistory()
  const pendingApiRef  = useRef<Promise<Document> | null>(null)
  const mainRef        = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (appState !== 'idle' && window.innerWidth < 1024) {
      setTimeout(() => mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    }
  }, [appState])

  function handleDemoAnalyze(doc: Document) {
    pendingApiRef.current = null
    setActiveDoc(doc)
    setTitle(doc.title)
    setApiError(null)
    history.push({
      docId: doc.id,
      title: doc.title,
      docType: doc.docType,
      riskCounts: getRiskCounts(doc),
    })
    setAppState('processing')
  }

  function handleFileReady(file: File, apiKey: string) {
    setTitle(file.name)
    setApiError(null)
    setAppState('processing')
    pendingApiRef.current = readFileAsBase64(file)
      .then(b64 => analyzeContract(b64, file.name, apiKey))
      .then(result => resultToDocument(result, file))
  }

  async function handleProcessingComplete() {
    if (pendingApiRef.current) {
      try {
        const doc = await pendingApiRef.current
        pendingApiRef.current = null
        history.push({
          docId: doc.id,
          title: doc.title,
          docType: doc.docType,
          riskCounts: getRiskCounts(doc),
        })
        setActiveDoc(doc)
        setAppState('result')
      } catch (err) {
        pendingApiRef.current = null
        if (err instanceof AnalysisError) setApiError(err.message)
        else setApiError('Неизвестная ошибка при анализе')
        setAppState('idle')
      }
    } else {
      setAppState('result')
    }
  }

  function handleHistorySelect(docId: string) {
    const doc = contracts.find(c => c.id === docId)
    if (doc) { setActiveDoc(doc); setAppState('result') }
  }

  function handleReset() {
    setAppState('idle')
    setActiveDoc(null)
    setApiError(null)
    pendingApiRef.current = null
  }

  return (
    <div className="min-h-[100dvh] bg-base text-primary flex flex-col">

      <Header />
      <HistoryPanel
        entries={history.entries}
        onClear={history.clear}
        onSelect={handleHistorySelect}
      />

      {/* ── Two-panel layout ─────────────────────────────────── */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-[1400px] w-full mx-auto border-x border-border/20">

        {/* Sidebar */}
        <aside className="lg:w-80 xl:w-96 shrink-0 overflow-hidden border-b lg:border-b-0 lg:border-r border-border/40">
          <ClaudeUpload
            onDemoAnalyze={handleDemoAnalyze}
            onFileReady={handleFileReady}
          />

          <AnimatePresence>
            {apiError && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.18, ease: EASE_OUT } }}
                exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_IN } }}
                className="mx-4 mb-4 px-3 py-2 rounded-lg border border-danger/30 bg-danger/5"
              >
                <p className="text-danger text-[11px] leading-snug">{apiError}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>

        {/* Main panel — state machine */}
        <main ref={mainRef} className="flex-1 min-w-0 overflow-x-hidden">
          <AnimatePresence mode="wait" initial={false}>

            {appState === 'idle' && (
              <motion.div key="idle" {...idlePanel} />
            )}

            {appState === 'processing' && (
              <motion.div key="processing" {...processingPanel} className="p-6">
                <ProcessingAnimation
                  docTitle={processingTitle}
                  onComplete={handleProcessingComplete}
                />
              </motion.div>
            )}

            {appState === 'result' && activeDoc && (
              <motion.div key="result" {...resultPanel} className="flex flex-col">

                {/* Back button row */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40">
                  <motion.button
                    onClick={handleReset}
                    whileHover={{ transform: 'translateX(-2px)' }}
                    whileTap={{ scale: 0.97, transition: { duration: 0.08 } }}
                    transition={{ duration: 0.14, ease: [0.25, 0.46, 0.45, 0.94] }}
                    className="flex items-center gap-1.5 text-secondary hover:text-primary
                               text-[12px] transition-colors duration-[120ms]"
                  >
                    <ArrowLeft size={13} strokeWidth={1.75} />
                    Новый анализ
                  </motion.button>
                  <span className="w-px h-3.5 bg-border/60" />
                  <span
                    className="text-primary text-[12px] font-medium truncate"
                    style={{ letterSpacing: '-0.01em' }}
                  >
                    {activeDoc.title}
                  </span>
                </div>

                {/* Result columns */}
                <div className="grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-border/40">
                  <div className="overflow-x-auto">
                    <ResultSummary doc={activeDoc} />
                  </div>
                  <div className="overflow-x-auto">
                    <RisksBlock doc={activeDoc} />
                  </div>
                </div>

              </motion.div>
            )}

          </AnimatePresence>
        </main>
      </div>

      <CtaSection />
    </div>
  )
}
