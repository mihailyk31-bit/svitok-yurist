'use client'
import { Clock } from 'lucide-react'
import { motion } from 'framer-motion'

export interface TimelineDeadline {
  date: string
  label: string
  critical?: boolean
}

interface Props {
  deadlines: TimelineDeadline[] | undefined
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const

// Line sits at: pt-4 (16px) + date line-height (11px) + mb-2 (8px) + dot-radius (5px) = 40px
const LINE_TOP = 40

export default function DeadlineTimeline({ deadlines }: Props) {
  if (!deadlines || deadlines.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      className="mx-4 mb-4 rounded-lg overflow-hidden bg-card"
      style={{
        border: '1px solid var(--color-border)',
        borderLeft: '3px solid #EF4444',
      }}
    >
      {/* ── Header ── */}
      <div
        className="flex items-center gap-2 px-4 py-2.5 border-b border-border/40"
        style={{ borderLeft: 'none' }}
      >
        <Clock size={13} strokeWidth={1.75} style={{ color: '#EF4444' }} />
        <span
          className="text-primary font-medium"
          style={{ fontSize: '0.8125rem', letterSpacing: '-0.01em' }}
        >
          Скрытые дедлайны
        </span>
        <span
          className="ml-auto font-mono text-[11px] tabular-nums"
          style={{ color: '#9CA3AF' }}
        >
          {deadlines.length} срока
        </span>
      </div>

      {/* ── Horizontal timeline ── */}
      <div className="relative px-4 pt-4 pb-5 overflow-x-auto">

        {/* Connector line — positioned at dot level */}
        <div
          className="absolute left-4 right-4 pointer-events-none"
          style={{ top: LINE_TOP, height: 2, background: 'var(--color-border)', zIndex: 0 }}
        />

        <div className="flex" style={{ minWidth: deadlines.length * 96 }}>
          {deadlines.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.28, ease: EASE_OUT }}
              className="relative z-10 flex flex-1 flex-col items-center"
            >
              {/* Date — above the dot */}
              <span
                className="font-mono text-center whitespace-nowrap leading-none mb-2"
                style={{ fontSize: 11, color: '#9CA3AF' }}
              >
                {item.date}
              </span>

              {/* Dot */}
              {item.critical ? (
                <motion.div
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="rounded-full"
                  style={{
                    width: 10,
                    height: 10,
                    background: '#EF4444',
                    boxShadow: '0 0 0 4px rgba(239,68,68,0.19)',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  className="rounded-full"
                  style={{ width: 8, height: 8, background: '#2563EB', flexShrink: 0 }}
                />
              )}

              {/* Label — below the dot */}
              <span
                className="text-primary text-center mt-2 leading-snug"
                style={{ fontSize: 13, fontWeight: 500, maxWidth: 96 }}
              >
                {item.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
