'use client'
import { useState, useRef, useEffect } from 'react'
import { Upload, X, Eye, EyeOff, Key } from 'lucide-react'
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion'
import DocumentSelector from './DocumentSelector'
import type { Document } from '../types'

const API_KEY_STORAGE = 'svitok_api_key'

interface Props {
  onDemoAnalyze: (doc: Document) => void
  onFileReady:   (file: File, apiKey: string) => void
}

// ─── Tabs ─────────────────────────────────────────────────────────

const TABS = [
  { id: 'demo',   label: 'Демо-примеры'  },
  { id: 'upload', label: 'Свой документ' },
] as const

type TabId = (typeof TABS)[number]['id']

// ─── PDF mini-icon ────────────────────────────────────────────────

function PdfIconMini() {
  return (
    <div className="relative w-8 h-10 flex-none">
      <div
        className="absolute inset-0 bg-card border border-border/60"
        style={{
          clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
          borderRadius: 2,
        }}
      >
        <div
          className="absolute top-0 left-0 right-0 flex items-center justify-center"
          style={{ height: 14, background: 'rgba(185,28,28,0.95)' }}
        >
          <span className="text-white font-black" style={{ fontSize: 6, letterSpacing: '0.18em' }}>PDF</span>
        </div>
        <div className="absolute left-1.5 right-1.5" style={{ bottom: 5, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="h-px rounded-full bg-secondary/30" />
          <div className="h-px rounded-full bg-secondary/20" style={{ width: '60%' }} />
        </div>
      </div>
      <div
        className="absolute top-0 right-0"
        style={{ width: 8, height: 8, background: 'linear-gradient(225deg, var(--color-base) 50%, rgb(var(--color-border-rgb) / 0.7) 50%)' }}
      />
    </div>
  )
}

// ─── Dropped file card ────────────────────────────────────────────

function DroppedFileCard({ file, onRemove }: { file: File; onRemove: () => void }) {
  const kb = (file.size / 1024).toFixed(0)
  return (
    <div className="flex items-start gap-3 px-3 py-3 border border-border/50 rounded-lg bg-card">
      <PdfIconMini />
      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
        <p className="text-primary text-[13px] font-medium truncate" style={{ letterSpacing: '-0.01em' }}>
          {file.name}
        </p>
        <p className="text-secondary font-mono text-[11px] tabular-nums">{kb} КБ</p>
      </div>
      <button
        onClick={onRemove}
        className="text-secondary hover:text-danger mt-0.5 shrink-0
                   transition-colors duration-[100ms]"
        aria-label="Убрать файл"
      >
        <X size={13} strokeWidth={2} />
      </button>
    </div>
  )
}

// ─── API key block ────────────────────────────────────────────────

interface ApiKeyBlockProps {
  apiKey: string
  onChange: (v: string) => void
  onSave: () => void
  editMode: boolean
  onEditToggle: () => void
}

function ApiKeyBlock({ apiKey, onChange, onSave, editMode, onEditToggle }: ApiKeyBlockProps) {
  const [visible, setVisible] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editMode) inputRef.current?.focus()
  }, [editMode])

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Key size={11} className="text-secondary" strokeWidth={1.75} />
          <span className="stat-label">Anthropic API Key</span>
        </div>
        {!editMode && (
          <button
            onClick={onEditToggle}
            className="text-[11px] text-secondary hover:text-primary
                       transition-colors duration-[100ms]"
          >
            Изменить ключ
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {editMode ? (
          <motion.div
            key="input"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="flex gap-2 mt-0.5">
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  type={visible ? 'text' : 'password'}
                  value={apiKey}
                  onChange={e => onChange(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') onSave() }}
                  placeholder="sk-ant-..."
                  className="w-full pr-8 pl-3 py-2 rounded-lg border border-border/60
                             bg-card text-primary text-[12px] font-mono
                             placeholder:text-secondary/50
                             focus:outline-none focus:border-accent/60
                             transition-colors duration-[150ms]"
                />
                <button
                  type="button"
                  onClick={() => setVisible(v => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2
                             text-secondary hover:text-primary
                             transition-colors duration-[100ms]"
                >
                  {visible
                    ? <EyeOff size={13} strokeWidth={1.75} />
                    : <Eye    size={13} strokeWidth={1.75} />}
                </button>
              </div>
              <button
                onClick={onSave}
                disabled={!apiKey.startsWith('sk-')}
                className="px-3 py-2 rounded-lg text-[12px] font-medium
                           bg-accent text-white disabled:opacity-40
                           hover:bg-accent/90 transition-colors duration-[100ms]"
              >
                Сохранить
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.p
            key="saved"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="text-success text-[11px] font-mono"
          >
            sk-ant-•••{apiKey.slice(-4)}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Drop zone ────────────────────────────────────────────────────

interface DropZoneProps {
  isDragging: boolean
  onDragEnter: React.DragEventHandler
  onDragOver:  React.DragEventHandler
  onDragLeave: React.DragEventHandler
  onDrop:      React.DragEventHandler
  onFileInput: (f: File) => void
}

function DropZone({ isDragging, onDragEnter, onDragOver, onDragLeave, onDrop, onFileInput }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className="relative flex flex-col items-center justify-center gap-3
                 px-6 py-8 rounded-xl cursor-pointer select-none"
      style={{
        /* border and bg switch instantly — no transition lag */
        border: isDragging
          ? '2px dashed rgba(37,99,235,0.6)'
          : '2px dashed rgb(var(--color-border-rgb) / 0.8)',
        background: isDragging ? 'rgba(37,99,235,0.04)' : 'transparent',
        /* scale is CSS transition for immediate GPU response */
        transform: isDragging ? 'scale(1.012)' : 'scale(1)',
        transition: isDragging
          ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1), border-color 0ms, background-color 0ms'
          : 'transform 80ms ease, border-color 80ms, background-color 80ms',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        className="sr-only"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) onFileInput(f)
          e.target.value = ''
        }}
      />

      {/* Upload icon — translateY via CSS */}
      <Upload
        size={28}
        strokeWidth={1.5}
        style={{
          color: isDragging ? '#2563EB' : 'rgba(113,113,122,0.8)',
          transform: isDragging ? 'translateY(-2px)' : 'translateY(0)',
          transition: 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), color 80ms',
        }}
      />

      <div className="flex flex-col items-center gap-1 text-center">
        <p
          className="text-primary text-[13px] font-medium"
          style={{ letterSpacing: '-0.01em', color: isDragging ? '#2563EB' : undefined }}
        >
          {isDragging ? 'Отпустите файл' : 'Перетащите PDF сюда'}
        </p>
        <p className="text-secondary text-[11px]">
          или{' '}
          <span className="text-accent underline decoration-accent/40 underline-offset-2">
            выберите файл
          </span>
          {' '}· до 10 МБ
        </p>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────

export default function ClaudeUpload({ onDemoAnalyze, onFileReady }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('demo')

  // API key
  const [storedKey, setStoredKey] = useState(() => localStorage.getItem(API_KEY_STORAGE) ?? '')
  const [draftKey,  setDraftKey]  = useState(storedKey)
  const [editMode,  setEditMode]  = useState(!storedKey)

  // Drag & drop
  const [isDragging,   setIsDragging]   = useState(false)
  const [droppedFile,  setDroppedFile]  = useState<File | null>(null)
  const [fileError,    setFileError]    = useState<string | null>(null)
  const dragCounter = useRef(0)

  function saveKey() {
    localStorage.setItem(API_KEY_STORAGE, draftKey)
    setStoredKey(draftKey)
    setEditMode(false)
  }

  function validateAndSetFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setFileError('Поддерживаются только PDF файлы')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError('Файл слишком большой (максимум 10 МБ)')
      return
    }
    setFileError(null)
    setDroppedFile(file)
  }

  const handleDragEnter: React.DragEventHandler = (e) => {
    e.preventDefault()
    dragCounter.current++
    setIsDragging(true)
  }
  const handleDragOver: React.DragEventHandler = (e) => {
    e.preventDefault()
  }
  const handleDragLeave: React.DragEventHandler = (e) => {
    e.preventDefault()
    dragCounter.current--
    if (dragCounter.current === 0) setIsDragging(false)
  }
  const handleDrop: React.DragEventHandler = (e) => {
    e.preventDefault()
    dragCounter.current = 0
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) validateAndSetFile(file)
  }

  const canAnalyze = !!droppedFile && !!storedKey

  // ── Magnetic CTA ────────────────────────────────────────────
  const ctaRef = useRef<HTMLButtonElement>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 300, damping: 28 })
  const sy = useSpring(my, { stiffness: 300, damping: 28 })

  function handleCtaMouseMove(e: React.MouseEvent) {
    if (!ctaRef.current || !canAnalyze) return
    const rect = ctaRef.current.getBoundingClientRect()
    mx.set((e.clientX - (rect.left + rect.width  / 2)) * 0.22)
    my.set((e.clientY - (rect.top  + rect.height / 2)) * 0.22)
  }
  function handleCtaMouseLeave() { mx.set(0); my.set(0) }

  return (
    <div className="flex flex-col">

      {/* ── Underline tabs ───────────────────────────────── */}
      <div className="flex border-b border-border/40" role="tablist">
        {TABS.map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={[
              'relative px-4 py-3 text-sm font-medium',
              'transition-colors duration-[180ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)]',
              activeTab === tab.id ? 'text-primary' : 'text-secondary hover:text-primary',
            ].join(' ')}
            style={{ letterSpacing: '-0.01em' }}
          >
            {tab.label}

            {activeTab === tab.id && (
              <motion.span
                layoutId="upload-tab-line"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                transition={{ duration: 0.18, ease: [0.25, 0.46, 0.45, 0.94] }}
              />
            )}
          </button>
        ))}
      </div>

      {/* ── Tab panels ───────────────────────────────────── */}
      <AnimatePresence mode="wait" initial={false}>
        {activeTab === 'demo' ? (
          <motion.div
            key="demo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <DocumentSelector onAnalyze={onDemoAnalyze} />
          </motion.div>
        ) : (
          <motion.div
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex flex-col gap-4 px-4 py-4"
          >
            {/* API key */}
            <ApiKeyBlock
              apiKey={draftKey}
              onChange={setDraftKey}
              onSave={saveKey}
              editMode={editMode}
              onEditToggle={() => { setEditMode(true); setDraftKey(storedKey) }}
            />

            <div className="h-px bg-border/30" />

            {/* Drop zone — collapses after file is selected */}
            <AnimatePresence initial={false}>
              {!droppedFile && (
                <motion.div
                  key="zone"
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    height:  { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.15 },
                  }}
                  style={{ overflow: 'hidden' }}
                >
                  <DropZone
                    isDragging={isDragging}
                    onDragEnter={handleDragEnter}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onFileInput={validateAndSetFile}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* File card */}
            <AnimatePresence>
              {droppedFile && (
                <motion.div
                  key="file-card"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <DroppedFileCard
                    file={droppedFile}
                    onRemove={() => setDroppedFile(null)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* File error */}
            <AnimatePresence>
              {fileError && (
                <motion.p
                  key="err"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="text-danger text-[11px]"
                >
                  {fileError}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Analyze CTA — magnetic */}
            <motion.button
              ref={ctaRef}
              onClick={() => droppedFile && onFileReady(droppedFile, storedKey)}
              disabled={!canAnalyze}
              onMouseMove={handleCtaMouseMove}
              onMouseLeave={handleCtaMouseLeave}
              whileHover={canAnalyze ? { boxShadow: '0 8px 24px rgba(37,99,235,0.35)' } : undefined}
              whileTap={canAnalyze ? { scale: 0.98 } : undefined}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="flex items-center justify-center py-2.5 rounded-lg
                         text-sm font-semibold text-white bg-accent
                         disabled:opacity-35 disabled:cursor-not-allowed
                         transition-opacity duration-[150ms]"
              style={{
                x: sx, y: sy,
                letterSpacing: '-0.01em',
                boxShadow: canAnalyze ? '0 2px 12px rgba(37,99,235,0.15)' : undefined,
              }}
            >
              Анализировать документ
            </motion.button>

            {/* Hint */}
            {!storedKey && (
              <p className="text-secondary text-center text-[11px]">
                Введите API-ключ Anthropic для анализа
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
