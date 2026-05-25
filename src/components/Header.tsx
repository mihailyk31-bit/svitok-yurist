'use client'
import { useState, useEffect } from 'react'
import { Sun, Moon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const THEME_KEY = 'svitok_theme'

function getInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export default function Header() {
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, next)
    setTheme(next)
  }

  return (
    <header className="relative border-b border-border/40">

      {/* Accent gradient line — top edge */}
      <div
        className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background: 'linear-gradient(to right, rgba(37,99,235,0.7), rgba(37,99,235,0.15) 55%, transparent 85%)',
        }}
      />

      <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between">

        {/* ── Left: badge + wordmark + subtitle ── */}
        <div className="flex flex-col gap-[5px]">

          <div className="flex items-center gap-2.5">

            {/* AI badge — gradient border via nested wrapper + pulsing dot */}
            <div
              className="p-px rounded flex-none"
              style={{
                background: 'linear-gradient(135deg, rgba(37,99,235,0.65) 0%, rgba(37,99,235,0.18) 100%)',
              }}
            >
              <div className="ai-badge-inner rounded-[3px] flex items-center gap-1 px-1.5 py-[3px]">
                <motion.span
                  className="block w-[5px] h-[5px] rounded-full flex-none"
                  style={{ background: '#2563EB' }}
                  animate={{ opacity: [1, 0.2, 1] }}
                  transition={{ duration: 1.8, ease: 'easeInOut', repeat: Infinity }}
                />
                <span
                  style={{
                    color: '#2563EB',
                    fontSize: '0.625rem',
                    fontWeight: 700,
                    letterSpacing: '0.15em',
                    lineHeight: 1,
                  }}
                >
                  AI
                </span>
              </div>
            </div>

            {/* Wordmark */}
            <span
              className="text-primary"
              style={{
                fontWeight: 800,
                letterSpacing: '-0.03em',
                fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                lineHeight: 1,
              }}
            >
              СВИТОК ЮРИСТ
            </span>
          </div>

          {/* Subtitle — label treatment */}
          <span
            className="text-secondary"
            style={{
              fontSize: '0.7rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              lineHeight: 1,
            }}
          >
            Интеллектуальный анализ договоров
          </span>
        </div>

        {/* ── Right: status + toggle ── */}
        <div className="flex items-center gap-3">

          {/* Online pulse */}
          <div className="hidden sm:flex items-center gap-1.5">
            <div className="relative flex items-center justify-center w-3 h-3">
              <motion.span
                className="absolute inset-0 rounded-full"
                animate={{ opacity: [0.2, 0.55, 0.2] }}
                transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity }}
                style={{ background: 'rgba(34,197,94,0.35)' }}
              />
              <span className="relative block w-1.5 h-1.5 rounded-full bg-success" />
            </div>
            <span className="text-secondary text-[11px] font-mono tabular-nums">online</span>
          </div>

          <div className="w-px h-4 bg-border/60 hidden sm:block" />

          {/* Theme toggle — 180° rotation morph, 200ms */}
          <motion.button
            onClick={toggleTheme}
            whileTap={{ scale: 0.93 }}
            transition={{ duration: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="relative flex items-center justify-center w-8 h-8 rounded-lg
                       border border-border/60 text-secondary hover:text-primary
                       hover:border-border transition-colors duration-[150ms]
                       overflow-hidden"
            aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={{ rotate: -180, opacity: 0 }}
                animate={{ rotate: 0,    opacity: 1 }}
                exit={{    rotate:  180, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="flex"
              >
                {theme === 'dark'
                  ? <Moon size={14} strokeWidth={1.75} />
                  : <Sun  size={14} strokeWidth={1.75} />
                }
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>

      </div>
    </header>
  )
}
