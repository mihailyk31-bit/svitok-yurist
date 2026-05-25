'use client'
import { useState, useRef } from 'react'
import { FileText, Zap, Upload } from 'lucide-react'
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion'
import { contracts } from '../data/contracts'
import type { Document } from '../types'

interface Props {
  onAnalyze: (doc: Document) => void
}

// ─── Helpers ─────────────────────────────────────────────────────

function fileSizeKb(pages: number) {
  return Math.round(pages * 14.8 + pages % 7 * 11 + 4)
}

function uploadedLabel(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days === 0) return 'Обновлён сегодня'
  if (days === 1) return 'Обновлён вчера'
  if (days < 30)  return `Обновлён ${days} дн назад`
  return `Обновлён ${Math.floor(days / 30)} мес назад`
}

const STATUS_META: Record<
  Document['status'],
  { label: string; color: string; glow: string }
> = {
  uploaded:  { label: 'Загружен',       color: '#2563EB', glow: 'rgba(37,99,235,0.35)'  },
  analyzing: { label: 'Анализируется',  color: '#F59E0B', glow: 'rgba(245,158,11,0.35)' },
  reviewed:  { label: 'Проверен',       color: '#22C55E', glow: 'rgba(34,197,94,0.35)'  },
  signed:    { label: 'Подписан',       color: '#22C55E', glow: 'rgba(34,197,94,0.35)'  },
  rejected:  { label: 'Отклонён',       color: '#EF4444', glow: 'rgba(239,68,68,0.35)'  },
}

// ─── Sub-components ───────────────────────────────────────────────

function PdfIcon() {
  return (
    <div className="relative w-9 h-11 flex-none">
      {/* Body with dog-eared corner */}
      <div
        className="absolute inset-0 bg-card border border-border/60"
        style={{
          clipPath: 'polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%)',
          borderRadius: 2,
        }}
      >
        {/* Red PDF header */}
        <div
          className="absolute top-0 left-0 right-0 flex items-center justify-center"
          style={{ height: 17, background: 'rgba(185,28,28,0.95)' }}
        >
          <span
            className="text-white font-black"
            style={{ fontSize: 7, letterSpacing: '0.18em' }}
          >
            PDF
          </span>
        </div>
        {/* Content lines */}
        <div className="absolute left-2 right-2" style={{ bottom: 7, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div className="h-px rounded-full bg-secondary/35" />
          <div className="h-px rounded-full bg-secondary/22" style={{ width: '65%' }} />
        </div>
      </div>
      {/* Corner fold */}
      <div
        className="absolute top-0 right-0"
        style={{
          width: 9,
          height: 9,
          background: 'linear-gradient(225deg, var(--color-base) 50%, rgb(var(--color-border-rgb) / 0.7) 50%)',
        }}
      />
    </div>
  )
}

function StatusDot({ status }: { status: Document['status'] }) {
  const meta = STATUS_META[status]
  return (
    <div className="flex items-center gap-1.5">
      <div className="relative flex items-center justify-center w-3 h-3">
        {/* Halo pulse — opacity only, no scale */}
        <motion.span
          className="absolute inset-0 rounded-full"
          animate={{ opacity: [0.25, 0.6, 0.25] }}
          transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity }}
          style={{ background: meta.glow }}
        />
        <span
          className="relative block w-1.5 h-1.5 rounded-full"
          style={{ background: meta.color }}
        />
      </div>
      <span className="text-[11px] font-medium" style={{ color: meta.color }}>
        {meta.label}
      </span>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────

export default function DocumentSelector({ onAnalyze }: Props) {
  const [activeId, setActiveId] = useState(contracts[0].id)
  const active = contracts.find(c => c.id === activeId) ?? contracts[0]

  return (
    <div className="flex flex-col">

      {/* ── Tab row ─────────────────────────────────────────── */}
      <div
        className="flex flex-col border-b border-border/40"
        role="tablist"
        aria-label="Выбор документа"
      >
        {contracts.map(doc => {
          const isActive = doc.id === activeId
          return (
            <button
              key={doc.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(doc.id)}
              className={[
                'relative flex flex-col items-start gap-0.5 px-4 py-3 text-left',
                'w-full',
                'border-b border-border/30 last:border-0',
                'transition-colors duration-[120ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)]',
                isActive
                  ? 'bg-accent/[0.08] text-primary'
                  : 'text-secondary hover:bg-white/[0.04]',
              ].join(' ')}
            >
              {/* Sliding active indicator */}
              {isActive && (
                <motion.span
                  layoutId="doc-active-indicator"
                  className="absolute inset-y-0 left-0 w-0.5 bg-accent"
                  transition={{ duration: 0.18, ease: [0.25, 0.46, 0.45, 0.94] }}
                />
              )}

              {/* Top row: icon + title */}
              <div className="flex items-center gap-1.5 w-full min-w-0">
                <FileText
                  size={14}
                  strokeWidth={isActive ? 2 : 1.5}
                  className={isActive ? 'text-accent shrink-0' : 'text-secondary/60 shrink-0'}
                />
                <span
                  className="text-xs font-medium truncate leading-none"
                  style={{ letterSpacing: '-0.01em' }}
                >
                  {doc.title}
                </span>
              </div>

              {/* Bottom row: meta */}
              <span className="text-[10px] text-secondary/60 pl-[22px] leading-none font-mono tabular-nums">
                {doc.pages} стр.&nbsp;&middot;&nbsp;PDF
              </span>
            </button>
          )
        })}
      </div>

      {/* ── File card ───────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-start gap-4 px-4 py-4 border-b border-border/40"
        >
          <PdfIcon />

          <div className="flex flex-col gap-1.5 min-w-0">
            <p
              className="text-primary text-sm font-medium leading-tight truncate"
              style={{ letterSpacing: '-0.01em' }}
            >
              {active.title}
            </p>
            <p className="text-secondary font-mono text-[11px] tabular-nums">
              {active.pages} страниц&nbsp;&middot;&nbsp;{fileSizeKb(active.pages)} КБ&nbsp;&middot;&nbsp;{uploadedLabel(active.uploadedAt)}
            </p>
            <StatusDot status={active.status} />
          </div>
        </motion.div>
      </AnimatePresence>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 px-4 py-4">
        <AnalyzeButton doc={active} onAnalyze={onAnalyze} />

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border/40" />
          <span className="text-secondary text-[11px]">или</span>
          <div className="flex-1 h-px bg-border/40" />
        </div>

        {/* Upload */}
        <button
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg
                     border border-border/60 text-secondary text-sm font-medium
                     hover:border-border hover:text-primary
                     transition-colors duration-[150ms]
                     ease-[cubic-bezier(0.25,0.46,0.45,0.94)]
                     active:scale-[0.99]"
        >
          <Upload size={14} strokeWidth={1.75} />
          <span style={{ letterSpacing: '-0.01em' }}>Загрузить другой файл</span>
        </button>
      </div>
    </div>
  )
}

// ─── Analyze CTA ─────────────────────────────────────────────────

function AnalyzeButton({ doc, onAnalyze }: { doc: Document; onAnalyze: (d: Document) => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 300, damping: 28 })
  const sy = useSpring(my, { stiffness: 300, damping: 28 })

  function handleMouseMove(e: React.MouseEvent) {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    mx.set((e.clientX - (rect.left + rect.width  / 2)) * 0.22)
    my.set((e.clientY - (rect.top  + rect.height / 2)) * 0.22)
  }

  function handleMouseLeave() { mx.set(0); my.set(0) }

  return (
    <motion.button
      ref={ref}
      onClick={() => onAnalyze(doc)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={{ boxShadow: '0 8px 24px rgba(37,99,235,0.35)' }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      style={{
        x: sx, y: sy,
        letterSpacing: '-0.01em',
        boxShadow: '0 2px 12px rgba(37,99,235,0.15)',
      }}
      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg
                 bg-accent text-white text-sm font-semibold
                 cursor-pointer select-none"
    >
      <motion.span
        animate={{ rotate: 0, scale: 1 }}
        whileHover={{ rotate: -14, scale: 1.18 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className="flex"
      >
        <Zap size={14} fill="currentColor" strokeWidth={0} />
      </motion.span>
      Анализировать
    </motion.button>
  )
}
