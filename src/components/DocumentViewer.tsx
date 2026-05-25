'use client'
import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Clause, ContractField } from '../types'

interface Props {
  clauses: Clause[]
  risks: ContractField[]
  isVisible: boolean
  onClose: () => void
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const
const EASE_IN  = [0.55, 0, 1, 0.45] as const

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.06 } },
}

const clauseVariants = {
  hidden: { opacity: 0, y: 8 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT } },
}

function clauseStyle(risk: ContractField['risk'] | undefined): React.CSSProperties {
  if (risk === 'high')      return { background: 'rgba(239,68,68,0.1)',  borderLeft: '3px solid #EF4444', paddingLeft: 13 }
  if (risk === 'attention') return { background: 'rgba(245,158,11,0.1)', borderLeft: '3px solid #F59E0B', paddingLeft: 14 }
  return {}
}

export default function DocumentViewer({ clauses, risks, isVisible, onClose }: Props) {
  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
          />

          {/* Slide-up panel */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0, transition: { duration: 0.28, ease: EASE_OUT } }}
            exit={{ y: '100%', transition: { duration: 0.2, ease: EASE_IN } }}
            className="fixed bottom-0 left-0 right-0 z-50 flex flex-col bg-card"
            style={{
              height: '60vh',
              borderTop: '1px solid var(--color-border)',
            }}
          >
            {/* ── Header ── */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-border/40 shrink-0">
              <div className="flex items-center gap-2.5">
                <span
                  className="text-primary font-medium"
                  style={{ fontSize: '0.875rem', letterSpacing: '-0.01em' }}
                >
                  Текст договора
                </span>
                <span className="font-mono text-[11px] text-secondary tabular-nums">
                  {clauses.length} пунктов
                </span>
              </div>
              <motion.button
                onClick={onClose}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                transition={{ duration: 0.1 }}
                className="flex items-center justify-center w-7 h-7 rounded-md text-secondary
                           hover:text-primary hover:bg-border/30 transition-colors duration-[120ms]"
                aria-label="Закрыть"
              >
                <X size={14} strokeWidth={1.75} />
              </motion.button>
            </div>

            {/* ── Clause list ── */}
            <motion.div
              className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-2.5"
              variants={listVariants}
              initial="hidden"
              animate="show"
            >
              {clauses.map(clause => {
                const risk = clause.riskId
                  ? risks.find(r => r.id === clause.riskId)
                  : undefined

                return (
                  <motion.p
                    key={clause.id}
                    variants={clauseVariants}
                    title={risk ? `${risk.label} — ${risk.risk === 'high' ? 'Высокий риск' : risk.risk === 'attention' ? 'Требует внимания' : 'OK'}` : undefined}
                    className="rounded-lg px-3 py-2.5 leading-relaxed"
                    style={{
                      fontSize: '0.8125rem',
                      letterSpacing: '-0.005em',
                      color: 'var(--color-primary)',
                      cursor: risk ? 'help' : 'default',
                      ...clauseStyle(risk?.risk),
                    }}
                  >
                    {clause.text}
                  </motion.p>
                )
              })}
            </motion.div>

            {/* ── Legend ── */}
            <div className="flex items-center gap-4 px-5 py-2.5 border-t border-border/30 shrink-0">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: 'rgba(239,68,68,0.4)', border: '1px solid #EF4444' }} />
                <span className="text-secondary" style={{ fontSize: '0.6875rem' }}>Высокий риск</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: 'rgba(245,158,11,0.4)', border: '1px solid #F59E0B' }} />
                <span className="text-secondary" style={{ fontSize: '0.6875rem' }}>Требует внимания</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
