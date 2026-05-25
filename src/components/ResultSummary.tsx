'use client'
import { useState, useRef, useEffect } from 'react'
import { Copy, Check, Sparkles, Download, Loader2, FileText } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import type { Document, HiddenDeadline, Risk } from '../types'
import { useAnimatedCounter } from '../hooks/useAnimatedCounter'
import DeadlineTimeline from './DeadlineTimeline'
import DocumentViewer from './DocumentViewer'
import RiskChart from './RiskChart'

// ─── Score ────────────────────────────────────────────────────────

const CIRCUMFERENCE = 339.3  // 2π × 54

function calcScore(doc: Document): number {
  const raw = doc.summary.fields.reduce((acc, f) => {
    if (f.risk === 'high')      return acc - 15
    if (f.risk === 'attention') return acc - 7
    return acc + 3  // ok
  }, 100)
  return Math.max(0, Math.min(100, raw))
}

function arcColor(score: number) {
  if (score >= 70) return '#22C55E'
  if (score >= 40) return '#F59E0B'
  return '#EF4444'
}

function ContractHealthScore({ doc }: { doc: Document }) {
  const score = calcScore(doc)
  const { ref, value } = useAnimatedCounter(score, 800)
  const [arcActive, setArcActive] = useState(false)

  // Separate observer for the SVG arc — same element, fires at the same time
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ob = new IntersectionObserver(
      entries => { if (entries[0].isIntersecting) { setArcActive(true); ob.disconnect() } },
      { threshold: 0.2 },
    )
    ob.observe(el)
    return () => ob.disconnect()
  }, [ref])

  const offset  = arcActive ? (1 - score / 100) * CIRCUMFERENCE : CIRCUMFERENCE
  const color   = arcColor(score)
  const arcTx   = arcActive
    ? 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease-out'
    : 'none'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
      className="flex flex-col items-center gap-3 py-6 bg-card"
    >
      {/* IntersectionObserver anchor + SVG */}
      <div ref={ref} className="relative flex items-center justify-center">
        <svg width="148" height="148" viewBox="0 0 120 120" aria-hidden>
          {/* Track */}
          <circle
            cx="60" cy="60" r="54" fill="none"
            stroke="rgb(var(--color-border-rgb) / 0.25)"
            strokeWidth="5.5"
          />
          {/* Arc */}
          <circle
            cx="60" cy="60" r="54" fill="none"
            stroke={color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            transform="rotate(-90 60 60)"
            style={{ transition: arcTx }}
          />
        </svg>

        {/* Centered number overlay */}
        <div className="absolute flex flex-col items-center pointer-events-none" style={{ gap: 2 }}>
          <span
            className="text-primary leading-none tabular-nums"
            style={{ fontSize: '2.5rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.04em' }}
          >
            {value}<span style={{ fontSize: '1.375rem', fontWeight: 700, marginLeft: 1 }}>%</span>
          </span>
        </div>
      </div>

      <span
        className="text-secondary"
        style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.1em', lineHeight: 1 }}
      >
        Индекс надёжности
      </span>
    </motion.div>
  )
}

// ─── Shared stagger variants ──────────────────────────────────────

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 6 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const },
  },
}

// ─── Helpers ──────────────────────────────────────────────────────

interface Metric { label: string; value: string }

function fmt(n: number) {
  return n.toLocaleString('ru-RU') + ' ₽'
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

function getMetrics(doc: Document): Metric[] {
  const s = doc.summary
  const ms: Metric[] = [
    { label: s.counterparties.party1.role, value: s.counterparties.party1.name },
    { label: s.counterparties.party2.role, value: s.counterparties.party2.name },
  ]
  if (s.amount)            ms.push({ label: 'Сумма договора',  value: fmt(s.amount) })
  if (s.deliveryDays)      ms.push({ label: 'Срок исполнения', value: `${s.deliveryDays} рабочих дней` })
  if (s.prepaymentPercent) ms.push({ label: 'Предоплата',      value: `${s.prepaymentPercent}%` })
  if (s.agentFeePercent)   ms.push({ label: 'Вознаграждение',  value: `${s.agentFeePercent}%` })
  if (s.reportingPeriod)   ms.push({ label: 'Отчётность',      value: s.reportingPeriod.split(',')[0] })
  if (s.validUntil)        ms.push({ label: 'Срок действия',   value: fmtDate(s.validUntil) })
  else if (doc.docType === 'agency') ms.push({ label: 'Срок действия', value: 'Бессрочный' })
  return ms.slice(0, 5)
}

function buildRequisites(doc: Document): string {
  const { party1, party2 } = doc.summary.counterparties
  const lines = [
    `${party1.role}: ${party1.name}`,
    party1.inn  && `ИНН: ${party1.inn}`,
    party1.ogrn && `ОГРН: ${party1.ogrn}`,
    '',
    `${party2.role}: ${party2.name}`,
    party2.inn  && `ИНН: ${party2.inn}`,
    party2.ogrn && `ОГРН: ${party2.ogrn}`,
  ]
  return lines.filter(Boolean).join('\n')
}

// ─── Risk badge ───────────────────────────────────────────────────

const RISK_META: Record<Risk, { label: string; color: string; bg: string }> = {
  high:      { label: 'Высокий',  color: '#EF4444', bg: 'rgba(239,68,68,0.1)'  },
  attention: { label: 'Внимание', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  ok:        { label: 'Ок',       color: '#22C55E', bg: 'rgba(34,197,94,0.1)'  },
}

function RiskBadge({ risk }: { risk: Risk }) {
  const m = RISK_META[risk]
  return (
    <span
      className="inline-flex items-center px-1.5 py-px rounded text-[10px] font-medium shrink-0"
      style={{ color: m.color, background: m.bg }}
    >
      {m.label}
    </span>
  )
}

// ─── Copy button ─────────────────────────────────────────────────
// Default: icon only. After copy: Check + label. Resets in 2s.

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function handleCopy() {
    try { await navigator.clipboard.writeText(text) } catch { /* ignore */ }
    setCopied(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.button
      onClick={handleCopy}
      whileTap={{ scale: 0.9, transition: { duration: 0.08 } }}
      className={[
        'flex items-center gap-1.5 transition-colors duration-[120ms]',
        copied ? 'text-success' : 'text-secondary hover:text-primary',
      ].join(' ')}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="ok"
            className="flex items-center gap-1.5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.12 } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            <Check size={14} strokeWidth={2.5} />
            <span className="text-[11px] font-medium" style={{ letterSpacing: '-0.01em' }}>
              Скопировано
            </span>
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.12 } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            <Copy size={14} strokeWidth={1.75} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

// ─── Field row ────────────────────────────────────────────────────

function FieldRow({ field }: { field: Document['summary']['fields'][number] }) {
  const isAi = field.aiExtracted === true

  return (
    <motion.div
      variants={itemVariants}
      className={[
        'relative flex items-start justify-between gap-3 px-4 py-2.5',
        'border-b border-border/25 last:border-0',
        !isAi ? 'transition-colors duration-[100ms] hover:bg-white/[0.03] cursor-default' : '',
      ].join(' ')}
      style={isAi ? {
        borderLeft: '2px solid #F59E0B',
        paddingLeft: 14,
        background: '#F59E0B09',
      } : undefined}
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[11px] font-medium text-secondary leading-none">
          {field.label}
        </span>
        <div className="flex items-center gap-1 min-w-0">
          <span
            className="text-primary text-[12px] leading-snug"
            style={{ letterSpacing: '-0.01em' }}
          >
            {field.value}
          </span>
          {isAi && (
            <Sparkles
              size={12}
              strokeWidth={1.75}
              style={{ color: '#F59E0B', opacity: 0.7, flexShrink: 0 }}
            />
          )}
        </div>
      </div>

      <RiskBadge risk={field.risk} />
    </motion.div>
  )
}

// ─── Timeline (44-FZ hidden deadlines) ───────────────────────────

const DEADLINE_DOT: Record<Risk, string> = {
  high: '#EF4444', attention: '#F59E0B', ok: '#22C55E',
}

function TimelineItem({ item, isLast }: { item: HiddenDeadline; isLast: boolean }) {
  return (
    <div className="flex gap-3">
      <div className="relative flex flex-col items-center pt-[3px]">
        <span
          className="relative z-10 block w-2 h-2 rounded-full ring-2 ring-base shrink-0"
          style={{ background: DEADLINE_DOT[item.risk] }}
        />
        {!isLast && <div className="flex-1 w-px bg-border/50 mt-1" />}
      </div>
      <div className={['flex flex-col gap-1', !isLast ? 'pb-4' : ''].join(' ')}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-[11px] text-secondary">{item.clause}</span>
          <span className="text-border/70 text-[11px]">·</span>
          <span className="font-mono text-[11px] text-secondary tabular-nums">
            {item.daysFromSigning} р.д. с подписания
          </span>
          <RiskBadge risk={item.risk} />
        </div>
        <p className="text-primary text-[12px] leading-snug" style={{ letterSpacing: '-0.01em' }}>
          {item.description}
        </p>
        <p className="text-secondary text-[11px] leading-snug">{item.consequence}</p>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────

export default function ResultSummary({ doc }: { doc: Document }) {
  const metrics    = getMetrics(doc)
  const requisites = buildRequisites(doc)
  const fields     = doc.summary.fields
  const aiCount    = fields.filter(f => f.aiExtracted).length
  const deadlines  = doc.hiddenDeadlines ?? []

  const timelineDeadlines = doc.id === 'doc-003' && doc.hiddenDeadlines
    ? doc.hiddenDeadlines.map(dl => ({
        date:     `+${dl.daysFromSigning} р.д.`,
        label:    dl.description,
        critical: dl.risk === 'high',
      }))
    : []

  const resultsRef = useRef<HTMLDivElement>(null)
  const [generating,    setGenerating]    = useState(false)
  const [viewerVisible, setViewerVisible] = useState(false)

  async function downloadPdf() {
    if (!resultsRef.current || generating) return
    setGenerating(true)
    try {
      const isDark = !document.documentElement.classList.contains('light')
      const canvas = await html2canvas(resultsRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: isDark ? '#0F1117' : '#F8F9FA',
        logging: false,
      })

      const pdf      = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const margin   = 12
      const pageW    = pdf.internal.pageSize.getWidth()

      // Header text
      pdf.setFontSize(18)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(20, 20, 20)
      pdf.text('SVITOK YURIST — Contract Analysis', margin, 20)

      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(140, 140, 140)
      pdf.text(
        new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
        margin, 27,
      )

      pdf.setTextColor(60, 60, 60)
      const titleLines = pdf.splitTextToSize(doc.title, pageW - margin * 2) as string[]
      pdf.text(titleLines, margin, 34)

      // Canvas image — full page width
      const imgData  = canvas.toDataURL('image/png')
      const imgW     = pageW - margin * 2
      const imgH     = (canvas.height / canvas.width) * imgW
      const textH    = 34 + titleLines.length * 5
      pdf.addImage(imgData, 'PNG', margin, textH + 4, imgW, imgH)

      const safeName = doc.title
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .slice(0, 50)
      pdf.save(`svitok-analysis-${safeName || 'report'}.pdf`)
    } catch (err) {
      console.error('PDF generation error:', err)
    } finally {
      setGenerating(false)
    }
  }

  const risks = doc.summary.fields
  const highCount    = risks.filter(r => r.risk === 'high').length
  const warningCount = risks.filter(r => r.risk === 'attention').length
  const okCount      = risks.filter(r => r.risk === 'ok').length

  return (
    <div className="flex flex-col" ref={resultsRef}>

      {/* ── Health score + Risk chart ──────────────────── */}
      <div className="grid grid-cols-2 gap-0 mb-0 border-b border-border/30">
        <div className="border-r border-border/30">
          <ContractHealthScore doc={doc} />
        </div>
        <RiskChart high={highCount} warning={warningCount} ok={okCount} />
      </div>

      {/* ── Deadline timeline (doc-003 only) ───────────── */}
      <DeadlineTimeline deadlines={timelineDeadlines} />

      {/* ── Section header ─────────────────────────────── */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between border-b border-border/30">
        <span className="stat-label">Итоги анализа</span>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-secondary tabular-nums">
            {doc.pages} стр.&nbsp;·&nbsp;{fields.length} полей
          </span>

          {/* PDF download button */}
          <button
            onClick={downloadPdf}
            disabled={generating}
            className="group flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors duration-[200ms]"
            style={{
              border: '1px solid var(--color-border)',
              background: 'transparent',
              color: '#9CA3AF',
              cursor: generating ? 'wait' : 'pointer',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'var(--color-card)'
              e.currentTarget.style.color = 'var(--color-primary)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = '#9CA3AF'
            }}
          >
            {generating ? (
              <Loader2 size={12} strokeWidth={2} className="animate-spin" />
            ) : (
              <Download size={12} strokeWidth={1.75} />
            )}
            <span style={{ fontSize: '0.6875rem', fontWeight: 500, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              {generating ? 'Генерирую отчёт...' : 'Скачать PDF'}
            </span>
          </button>
        </div>
      </div>

      {/* ── Metrics grid — 2 cols, 1px dividers, no cards ─ */}
      <motion.div
        className="grid grid-cols-2 border-b border-border/30"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {metrics.map((m, i) => {
          const isLeft    = i % 2 === 0
          const rowTotal  = Math.ceil(metrics.length / 2)
          const row       = Math.floor(i / 2)
          const isLastRow = row === rowTotal - 1
          const isOddLast = metrics.length % 2 === 1 && i === metrics.length - 1

          return (
            <motion.div
              key={m.label}
              variants={itemVariants}
              className={[
                'flex flex-col px-4 py-3',
                !isLastRow            ? 'border-b border-border/25' : '',
                isLeft && !isOddLast  ? 'border-r border-border/25' : '',
                isOddLast             ? 'col-span-2'                : '',
              ].join(' ')}
              style={{ gap: 4 }}
            >
              <span
                className="text-secondary leading-none"
                style={{ fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}
              >
                {m.label}
              </span>
              <span
                className="text-primary leading-snug"
                style={{ fontSize: '0.9375rem', fontWeight: 500, letterSpacing: '-0.01em' }}
              >
                {m.value}
              </span>
            </motion.div>
          )
        })}
      </motion.div>

      {/* ── View document button (above requisites) ────── */}
      {doc.clauses && doc.clauses.length > 0 && (
        <div className="px-4 py-2.5 border-b border-border/20 flex justify-end">
          <button
            onClick={() => setViewerVisible(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                       border border-border text-secondary
                       hover:border-accent/70 hover:text-primary
                       transition-colors duration-[200ms]"
            style={{ letterSpacing: '-0.01em' }}
          >
            <FileText size={13} strokeWidth={1.75} />
            Просмотр документа
          </button>
        </div>
      )}

      {/* ── Requisites ─────────────────────────────────── */}
      <div className="flex flex-col">

        {/* Table header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/30">
          <span
            className="text-secondary"
            style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}
          >
            Реквизиты
          </span>
          <CopyButton text={requisites} />
        </div>

        {/* Staggered field rows */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {fields.map(field => (
            <FieldRow key={field.id} field={field} />
          ))}
        </motion.div>

        {/* AI legend */}
        {aiCount > 0 && (
          <div className="flex items-center gap-1.5 px-4 py-2.5 border-t border-border/20">
            <Sparkles size={10} strokeWidth={1.75} style={{ color: '#F59E0B', opacity: 0.7 }} />
            <span className="text-secondary" style={{ fontSize: '0.6875rem', letterSpacing: '0.01em' }}>
              {aiCount} {aiCount === 1 ? 'поле извлечено' : aiCount < 5 ? 'поля извлечены' : 'полей извлечено'} AI — рекомендуется проверить
            </span>
          </div>
        )}
      </div>

      {/* ── Hidden deadlines timeline (44-FZ only) ──────── */}
      {deadlines.length > 0 && (
        <div className="border-t border-border/30">
          <div className="px-4 py-2.5 border-b border-border/30">
            <span className="stat-label">Скрытые сроки</span>
          </div>
          <div className="px-4 pt-4 pb-2">
            {deadlines.map((dl, i) => (
              <TimelineItem
                key={dl.clause}
                item={dl}
                isLast={i === deadlines.length - 1}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Document viewer overlay ─────────────────────── */}
      <DocumentViewer
        clauses={doc.clauses ?? []}
        risks={doc.summary.fields}
        isVisible={viewerVisible}
        onClose={() => setViewerVisible(false)}
      />

    </div>
  )
}
