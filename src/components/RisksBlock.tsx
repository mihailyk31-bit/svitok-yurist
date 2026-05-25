'use client'
import { useState } from 'react'
import { ShieldAlert, AlertTriangle, CheckCircle2, ChevronDown, Server, Lock } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Document, ContractField, HiddenDeadline, Risk, TechRequirements } from '../types'
import { getRiskCounts } from '../data/contracts'
import { useAnimatedCounter } from '../hooks/useAnimatedCounter'

interface Props {
  doc: Document
}

// ─── Constants ────────────────────────────────────────────────────

const EASE_ENTER = [0.22, 1, 0.36, 1] as const
const EASE_MICRO = [0.25, 0.46, 0.45, 0.94] as const

const TIMELINE_DOT: Record<Risk, string> = {
  high: '#EF4444', attention: '#F59E0B', ok: '#22C55E',
}

// ─── Counter card ─────────────────────────────────────────────────

interface CounterCardProps {
  count: number
  label: string
  color: string
  hasBorderRight?: boolean
}

function CounterCard({ count, label, color, hasBorderRight = true }: CounterCardProps) {
  const { ref, value } = useAnimatedCounter(count, 550)
  return (
    <div
      ref={ref}
      className={[
        'flex flex-col items-center justify-center gap-[7px] py-5',
        hasBorderRight ? 'border-r border-border/40' : '',
      ].join(' ')}
    >
      <span
        style={{
          fontSize: '2.25rem',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color,
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      <span
        className="text-secondary text-center px-2"
        style={{
          fontSize: '0.6875rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          lineHeight: 1,
        }}
      >
        {label}
      </span>
    </div>
  )
}

// ─── Risk card ────────────────────────────────────────────────────

// ─── Expanded detail ──────────────────────────────────────────────

function articleFallback(risk: Risk): string | null {
  if (risk === 'high')      return 'ГК РФ ст. 395'
  if (risk === 'attention') return 'ГК РФ ст. 401'
  return null
}

function ExpandedDetail({ field }: { field: ContractField }) {
  const article    = articleFallback(field.risk)
  const articleColor = field.risk === 'high' ? '#EF4444' : '#F59E0B'
  const recommendation = `Добавить условие о «${field.label}» в раздел ответственности`

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Divider */}
      <div style={{ borderTop: '1px solid var(--color-border)', marginTop: 2 }} />

      {/* Clause quote */}
      <div className="flex flex-col gap-1">
        <span
          className="text-secondary"
          style={{ fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.09em' }}
        >
          Проблемный пункт
        </span>
        <p
          className="text-secondary italic leading-snug"
          style={{ fontSize: '0.8125rem', letterSpacing: '-0.005em' }}
        >
          «{field.value}»
        </p>
      </div>

      {/* Law article badge */}
      {article && (
        <div className="flex flex-col gap-1">
          <span
            className="text-secondary"
            style={{ fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.09em' }}
          >
            Ссылка на закон
          </span>
          <span
            className="self-start text-[11px] font-medium px-2 py-0.5 rounded"
            style={{
              color: articleColor,
              background: `${articleColor}18`,
              border: `1px solid ${articleColor}30`,
              letterSpacing: '0.01em',
            }}
          >
            {article}
          </span>
        </div>
      )}

      {/* Recommendation */}
      <div className="flex flex-col gap-1">
        <span
          className="text-secondary"
          style={{ fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.09em' }}
        >
          Рекомендация
        </span>
        <p
          className="text-secondary leading-snug"
          style={{ fontSize: '0.8125rem', letterSpacing: '-0.005em' }}
        >
          {recommendation}
        </p>
      </div>
    </div>
  )
}

// ─── Risk card ────────────────────────────────────────────────────

function RiskCard({ field, delay }: { field: ContractField; delay: number }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const risk = field.risk

  const borderLeft =
    risk === 'high'      ? '3px solid #EF4444' :
    risk === 'attention' ? '2px solid #F59E0B' :
                           '1px solid rgba(34,197,94,0.30)'

  const background =
    risk === 'high'      ? 'rgba(239,68,68,0.08)'  :
    risk === 'attention' ? 'rgba(245,158,11,0.06)' :
                           'transparent'

  const paddingLeft = risk === 'high' ? 13 : risk === 'attention' ? 14 : 15

  const titleStyle: React.CSSProperties =
    risk === 'high'
      ? { fontSize: '0.9rem',   fontWeight: 600, color: '#EF4444', letterSpacing: '-0.01em', lineHeight: 1.35 }
      : risk === 'attention'
      ? { fontSize: '0.875rem', fontWeight: 500, color: '#F59E0B', letterSpacing: '-0.01em', lineHeight: 1.35 }
      : { fontSize: '0.875rem', fontWeight: 400,                   letterSpacing: '-0.01em', lineHeight: 1.35 }

  const iconColor =
    risk === 'high'      ? '#EF4444' :
    risk === 'attention' ? '#F59E0B' :
                           'rgba(34,197,94,0.60)'

  const iconEl =
    risk === 'high'
      ? <ShieldAlert   size={16} strokeWidth={2}    style={{ color: iconColor }} />
      : risk === 'attention'
      ? <AlertTriangle size={15} strokeWidth={1.75} style={{ color: iconColor }} />
      : <CheckCircle2  size={14} strokeWidth={1.75} style={{ color: iconColor }} />

  const hoverProps =
    risk === 'high'
      ? { transform: 'translateY(-2px)', boxShadow: '0 8px 24px rgba(239,68,68,0.15)', transition: { duration: 0.14, ease: EASE_MICRO } }
      : risk === 'attention'
      ? { transform: 'translateY(-1px)', boxShadow: '0 4px 16px rgba(245,158,11,0.12)', transition: { duration: 0.14, ease: EASE_MICRO } }
      : undefined

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.28, ease: EASE_ENTER }}
      whileHover={hoverProps}
      onClick={() => setIsExpanded(v => !v)}
      className="flex flex-col border-b border-border/25 last:border-0 cursor-pointer"
      style={{ borderLeft, background }}
    >
      {/* ── Header row ── */}
      <div className="flex items-start gap-3 px-4 py-3" style={{ paddingLeft }}>
        <div className="mt-[2px] shrink-0">{iconEl}</div>

        <div className="flex flex-col min-w-0 flex-1">
          <span className={risk === 'ok' ? 'text-secondary' : ''} style={titleStyle}>
            {field.label}
          </span>
          <p
            className="text-secondary leading-snug"
            style={{ fontSize: '0.8125rem', letterSpacing: '-0.005em', marginTop: 4 }}
          >
            {field.value}
          </p>
          {field.note && (
            <p className="text-secondary text-[11px] leading-snug mt-1">{field.note}</p>
          )}
        </div>

        {/* Chevron */}
        <motion.div
          animate={{ rotateX: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.22, ease: EASE_ENTER }}
          className="shrink-0 mt-[3px] text-secondary/60"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <ChevronDown size={14} strokeWidth={1.75} />
        </motion.div>
      </div>

      {/* ── Expandable detail ── */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.26, ease: EASE_ENTER }}
            style={{ overflow: 'hidden' }}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.16, delay: 0.08 } }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              style={{ paddingLeft, paddingRight: 16 }}
            >
              <ExpandedDetail field={field} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Tech requirements banner (44-ФЗ) ────────────────────────────

interface TechRow {
  label: string
  value: string | string[]
  isChips?: boolean
}

function TechBanner({ req }: { req: TechRequirements }) {
  const rows: TechRow[] = [
    { label: 'ОС',          value: req.os,             isChips: true },
    { label: 'Доступность', value: req.uptime },
    { label: 'SLA',         value: req.sla },
    { label: 'Сертификаты', value: req.certifications, isChips: true },
    ...(req.integrations ? [{ label: 'Интеграции', value: req.integrations.join(' · ') }] : []),
    ...(req.dataResidency ? [{ label: 'Размещение', value: req.dataResidency }]             : []),
  ]

  return (
    <div style={{ background: 'rgba(37,99,235,0.025)' }}>
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b border-border/30"
        style={{ borderTop: '1px solid rgba(37,99,235,0.22)' }}
      >
        <div className="flex items-center gap-2">
          <Server size={13} strokeWidth={1.75} style={{ color: '#2563EB' }} />
          <span className="stat-label" style={{ color: 'rgba(37,99,235,0.8)' }}>
            Технические требования
          </span>
        </div>
        <span
          className="text-[10px] font-bold tracking-[0.1em] px-1.5 py-0.5 rounded"
          style={{ color: '#2563EB', background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)' }}
        >
          44-ФЗ
        </span>
      </div>

      <div className="divide-y divide-border/20">
        {rows.map(row => (
          <div key={row.label} className="flex items-start gap-3 px-4 py-2">
            <span
              className="text-secondary shrink-0"
              style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.06em', minWidth: 80, paddingTop: 1 }}
            >
              {row.label}
            </span>
            {row.isChips && Array.isArray(row.value) ? (
              <div className="flex flex-wrap gap-1">
                {row.value.map(chip => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1 px-1.5 py-px rounded text-[10px] font-medium"
                    style={{
                      color: 'rgba(37,99,235,0.9)',
                      background: 'rgba(37,99,235,0.08)',
                      border: '1px solid rgba(37,99,235,0.15)',
                    }}
                  >
                    <Lock size={8} strokeWidth={2} style={{ color: 'rgba(37,99,235,0.7)' }} />
                    {chip}
                  </span>
                ))}
              </div>
            ) : (
              <span
                className="text-primary text-[12px] leading-snug"
                style={{ letterSpacing: '-0.005em' }}
              >
                {Array.isArray(row.value) ? row.value.join(' · ') : row.value}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Hidden deadlines timeline (44-ФЗ) ───────────────────────────

function DeadlineTimeline({ deadlines }: { deadlines: HiddenDeadline[] }) {
  return (
    <div className="border-t border-border/40 pt-4 pb-2">
      <p className="stat-label px-4 mb-4">Скрытые сроки</p>
      <div className="px-4">
        {deadlines.map((dl, i) => (
          <div key={dl.clause} className="flex gap-3">
            <div className="relative flex flex-col items-center pt-[3px]">
              <span
                className="relative z-10 block w-2 h-2 rounded-full ring-2 ring-base shrink-0"
                style={{ background: TIMELINE_DOT[dl.risk] }}
              />
              {i < deadlines.length - 1 && (
                <div className="flex-1 w-px bg-border/40 mt-[3px]" />
              )}
            </div>
            <div className={['flex flex-col gap-1', i < deadlines.length - 1 ? 'pb-4' : ''].join(' ')}>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                <span className="font-mono text-[11px] text-secondary">{dl.clause}</span>
                <span className="text-border/60 text-[11px]">·</span>
                <span className="font-mono text-[11px] text-secondary tabular-nums">
                  {dl.daysFromSigning} р.д. с подписания
                </span>
                <span
                  className="inline-flex items-center px-1.5 py-px rounded text-[10px] font-medium"
                  style={{
                    color: TIMELINE_DOT[dl.risk],
                    background: `${TIMELINE_DOT[dl.risk]}18`,
                  }}
                >
                  {dl.risk === 'high' ? 'Высокий' : dl.risk === 'attention' ? 'Внимание' : 'Ок'}
                </span>
              </div>
              <p className="text-primary text-[12px] leading-snug" style={{ letterSpacing: '-0.01em' }}>
                {dl.description}
              </p>
              <p className="text-secondary text-[11px] leading-snug">{dl.consequence}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────

export default function RisksBlock({ doc }: Props) {
  const counts = getRiskCounts(doc)
  const fields = doc.summary.fields

  const highFields = fields.filter(f => f.risk === 'high')
  const warnFields = fields.filter(f => f.risk === 'attention')
  const okFields   = fields.filter(f => f.risk === 'ok')

  // Global stagger index across all three groups
  const warnStart = highFields.length
  const okStart   = warnStart + warnFields.length

  return (
    <div className="flex flex-col">

      {/* ── Counter row ─────────────────────────────── */}
      <div className="grid grid-cols-3 border-b border-border/40">
        <CounterCard count={counts.high}      color="#EF4444" label="высоких рисков"    hasBorderRight />
        <CounterCard count={counts.attention} color="#F59E0B" label="требуют внимания"  hasBorderRight />
        <CounterCard count={counts.ok}        color="#22C55E" label="подтверждено"       hasBorderRight={false} />
      </div>

      {/* ── 44-ФЗ tech banner ───────────────────────── */}
      {doc.techRequirements && (
        <div className="border-b border-border/40">
          <TechBanner req={doc.techRequirements} />
        </div>
      )}

      {/* ── Risk cards: HIGH → WARNING → OK ─────────── */}
      <div>
        <div className="px-4 py-2.5 border-b border-border/30">
          <span className="stat-label">Детали по рискам</span>
        </div>

        {highFields.map((f, i) => (
          <RiskCard key={f.id} field={f} delay={i * 0.055} />
        ))}

        {highFields.length > 0 && warnFields.length > 0 && (
          <div className="h-px bg-border/20 mx-4" />
        )}

        {warnFields.map((f, i) => (
          <RiskCard key={f.id} field={f} delay={(warnStart + i) * 0.055} />
        ))}

        {warnFields.length > 0 && okFields.length > 0 && (
          <div className="h-px bg-border/15 mx-4" />
        )}

        {okFields.map((f, i) => (
          <RiskCard key={f.id} field={f} delay={(okStart + i) * 0.055} />
        ))}
      </div>

      {/* ── 44-ФЗ hidden deadlines ──────────────────── */}
      {doc.hiddenDeadlines && doc.hiddenDeadlines.length > 0 && (
        <DeadlineTimeline deadlines={doc.hiddenDeadlines} />
      )}

    </div>
  )
}
