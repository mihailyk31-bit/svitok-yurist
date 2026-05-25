'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { HistoryEntry } from '../hooks/useHistory'

interface Props {
  entries: HistoryEntry[]
  onClear: () => void
  onSelect: (docId: string) => void
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1)  return 'только что'
  if (mins < 60) return `${mins} мин назад`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs} ч назад`
  return `${Math.floor(hrs / 24)} дн назад`
}

const DOC_TYPE_LABEL: Record<string, string> = {
  supply:      'Поставка',
  agency:      'Агентский',
  'tender-44fz': '44-ФЗ',
}

export default function HistoryPanel({ entries, onClear, onSelect }: Props) {
  const [hovered, setHovered] = useState(false)

  return (
    <AnimatePresence initial={false}>
      {entries.length > 0 && (
        <motion.div
          key="history-panel"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{
            height:  { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 0.2,  ease: [0.22, 1, 0.36, 1] },
          }}
          style={{ overflow: 'hidden' }}
        >
          <div
            className="border-b border-border/40 relative"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            <div className="max-w-[1400px] mx-auto px-6 py-3">

              {/* Row header */}
              <div className="flex items-center justify-between mb-2.5">
                <span className="stat-label">Недавние</span>

                {/* Clear button — only on hover */}
                <AnimatePresence>
                  {hovered && (
                    <motion.button
                      key="clear-btn"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
                      onClick={onClear}
                      className="text-[11px] text-secondary hover:text-danger
                                 transition-colors duration-[150ms]
                                 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]"
                    >
                      Очистить
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              {/* Horizontal scroll cards */}
              <div className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-none">
                {entries.map(entry => (
                  <HistoryCard
                    key={entry.docId}
                    entry={entry}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ─── Card ────────────────────────────────────────────────────────

interface CardProps {
  entry: HistoryEntry
  onSelect: (docId: string) => void
}

function HistoryCard({ entry, onSelect }: CardProps) {
  const { high, attention, ok } = entry.riskCounts
  const typeLabel = DOC_TYPE_LABEL[entry.docType] ?? entry.docType

  return (
    <button
      onClick={() => onSelect(entry.docId)}
      className="flex-none flex flex-col gap-1.5 px-3 py-2.5 rounded-lg text-left
                 bg-card border border-border/50
                 hover:border-border
                 transition-colors duration-[150ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)]
                 min-w-[200px] max-w-[240px]"
    >
      {/* Title + time */}
      <div className="flex items-start justify-between gap-2">
        <span
          className="text-primary leading-tight text-[12px] font-medium line-clamp-1"
          style={{ letterSpacing: '-0.01em' }}
        >
          {entry.title}
        </span>
        <span className="text-secondary text-[10px] font-mono tabular-nums shrink-0 mt-px">
          {relativeTime(entry.viewedAt)}
        </span>
      </div>

      {/* Type + risk mini-badges */}
      <div className="flex items-center gap-1.5">
        <span className="text-secondary text-[10px] tracking-wide">
          {typeLabel}
        </span>
        <span className="w-px h-3 bg-border/60" />
        <div className="flex items-center gap-1">
          {high > 0 && (
            <RiskDot color="danger" count={high} />
          )}
          {attention > 0 && (
            <RiskDot color="warning" count={attention} />
          )}
          {ok > 0 && (
            <RiskDot color="success" count={ok} />
          )}
        </div>
      </div>
    </button>
  )
}

// ─── Mini risk dot ────────────────────────────────────────────────

const DOT_COLORS: Record<string, string> = {
  danger:  'rgba(239,68,68,1)',
  warning: 'rgba(245,158,11,1)',
  success: 'rgba(34,197,94,1)',
}

function RiskDot({ color, count }: { color: string; count: number }) {
  return (
    <span className="flex items-center gap-0.5">
      <span
        className="block w-1.5 h-1.5 rounded-full shrink-0"
        style={{ background: DOT_COLORS[color] }}
      />
      <span
        className="font-mono text-[10px] tabular-nums"
        style={{ color: DOT_COLORS[color] }}
      >
        {count}
      </span>
    </span>
  )
}
