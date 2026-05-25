'use client'
import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  docTitle: string
  onComplete: () => void
}

// ─── Phrases ──────────────────────────────────────────────────────

const PHRASES = [
  'Извлечение структуры документа...',
  'Идентификация сторон договора...',
  'Анализ ключевых условий...',
  'Оценка финансовых обязательств...',
  'Проверка штрафных санкций...',
  'Анализ условий расторжения...',
  'Формирование отчёта о рисках...',
]

// Visible hold per phrase before cycling
const PHRASE_HOLD = 620

// ─── Loading dots — opacity [0.2→1→0.2], 160ms stagger ──────────

function LoadingDots() {
  return (
    <div className="flex items-center gap-[3px]" aria-hidden>
      {[0, 1, 2].map(i => (
        <motion.span
          key={i}
          className="block w-[5px] h-[5px] rounded-full bg-accent"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{
            duration: 1.2,
            delay: i * 0.16,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────

export default function ProcessingAnimation({ docTitle, onComplete }: Props) {
  const [barWidth,      setBarWidth]  = useState(0)
  const [barTransition, setBarTrans]  = useState('none')
  const [phraseIdx,     setPhraseIdx] = useState(0)
  const phraseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Progress bar: 3-phase CSS transition ──────────────────────
  useEffect(() => {
    // Phase 1: 0 → 65%, 900ms, enter curve — feels instant
    const t0 = requestAnimationFrame(() => {
      setBarTrans('width 900ms cubic-bezier(0.22, 1, 0.36, 1)')
      setBarWidth(65)
    })

    // Phase 2: 65 → 88%, 1800ms, linear — deliberate anticipation
    const t1 = setTimeout(() => {
      setBarTrans('width 1800ms linear')
      setBarWidth(88)
    }, 950)

    // Phase 3: 88 → 100% — instant snap on complete
    const t2 = setTimeout(() => {
      setBarTrans('width 80ms ease-out')
      setBarWidth(100)
      setTimeout(onComplete, 380)
    }, 2800)

    return () => {
      cancelAnimationFrame(t0)
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [onComplete])

  // ── Phrase cycling ─────────────────────────────────────────────
  useEffect(() => {
    function scheduleNext() {
      phraseTimerRef.current = setTimeout(() => {
        setPhraseIdx(i => (i + 1) % PHRASES.length)
        scheduleNext()
      }, PHRASE_HOLD)
    }
    scheduleNext()
    return () => { if (phraseTimerRef.current) clearTimeout(phraseTimerRef.current) }
  }, [])

  return (
    <div className="relative overflow-hidden rounded-xl">

      {/* Breathing border — only decoration, opacity 0.3→0.6→0.3 */}
      <motion.div
        className="absolute inset-0 rounded-xl pointer-events-none"
        style={{ border: '1px solid var(--color-border)', zIndex: 1 }}
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 2.4, ease: 'easeInOut', repeat: Infinity }}
      />

      <div className="relative flex flex-col">

        {/* ── 2px progress bar: solid accent / white-6 track ── */}
        <div style={{ height: 2, background: 'rgba(255,255,255,0.06)' }}>
          <div
            style={{
              width: `${barWidth}%`,
              height: '100%',
              background: '#2563EB',
              willChange: 'width',
              transition: barTransition,
            }}
          />
        </div>

        {/* ── Body ─────────────────────────────────────────── */}
        <div className="px-5 pt-5 pb-5 flex flex-col gap-4">

          {/* Header row: dots + label + percentage */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <LoadingDots />
              <span
                className="text-primary text-sm font-medium"
                style={{ letterSpacing: '-0.01em' }}
              >
                Анализ документа
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-secondary/60">
              {Math.round(barWidth)}&thinsp;%
            </span>
          </div>

          {/* Document title */}
          <p
            className="text-secondary/50 text-[11px] leading-none truncate font-mono"
            style={{ letterSpacing: '0.01em' }}
          >
            «{docTitle}»
          </p>

          {/* Cycling phrase:
              exit  — opacity 0, y -4px, 100ms ease-in
              gap   — 40ms delay before enter
              enter — opacity 1, y 4→0px, 160ms ease-out */}
          <div className="h-5 flex items-center overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={phraseIdx}
                initial={{ opacity: 0, y: 4 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: 0.16,
                    ease: [0.22, 1, 0.36, 1],
                    delay: 0.04,
                  },
                }}
                exit={{
                  opacity: 0,
                  y: -4,
                  transition: { duration: 0.1, ease: [0.4, 0, 1, 1] },
                }}
                className="font-mono text-secondary"
                style={{ fontSize: '0.8125rem', letterSpacing: '-0.01em' }}
              >
                {PHRASES[phraseIdx]}
              </motion.span>
            </AnimatePresence>
          </div>

        </div>
      </div>
    </div>
  )
}
