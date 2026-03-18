import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const pad = (n) => String(n).padStart(2, '0')

function toLocalString(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parseValue(value) {
  if (!value) return null
  const d = new Date(value)
  return isNaN(d.getTime()) ? null : d
}

export default function DateTimePicker({ value, onChange, placeholder = 'Select date & time' }) {
  const parsed = parseValue(value)
  const now = new Date()

  const [open, setOpen] = useState(false)
  const [step, setStep] = useState('date') // 'date' | 'time'
  const [viewYear, setViewYear] = useState(parsed?.getFullYear() ?? now.getFullYear())
  const [viewMonth, setViewMonth] = useState(parsed?.getMonth() ?? now.getMonth())
  const [selDate, setSelDate] = useState(parsed) // full Date object
  const [hour, setHour] = useState(parsed?.getHours() ?? 9)
  const [minute, setMinute] = useState(parsed?.getMinutes() ?? 0)
  const ref = useRef(null)
  const portalRef = useRef(null)
  const closeTimer = useRef(null)
  const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0, maxH: 460 })

  // Sync when value changes externally (e.g. edit mode)
  useEffect(() => {
    const d = parseValue(value)
    if (d) {
      setSelDate(d)
      setViewYear(d.getFullYear())
      setViewMonth(d.getMonth())
      setHour(d.getHours())
      setMinute(d.getMinutes())
    }
  }, [value])

  // Close on outside click — check both trigger ref and portal ref
  useEffect(() => {
    const handler = (e) => {
      const clickedInTrigger = ref.current && ref.current.contains(e.target)
      const clickedInPopover = portalRef.current && portalRef.current.contains(e.target)
      if (!clickedInTrigger && !clickedInPopover) {
        setOpen(false)
        setStep('date')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  /* ── Derived calendar data ── */
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const firstDay = new Date(viewYear, viewMonth, 1).getDay()
  const cells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  /* ── Helpers ── */
  const isPastDay = (day) => {
    const d = new Date(viewYear, viewMonth, day)
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return d < todayStart
  }

  const isSelDay = (day) =>
    selDate &&
    selDate.getDate() === day &&
    selDate.getMonth() === viewMonth &&
    selDate.getFullYear() === viewYear

  const isTodayDay = (day) =>
    now.getDate() === day &&
    now.getMonth() === viewMonth &&
    now.getFullYear() === viewYear

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1) }
    else setViewMonth((m) => m - 1)
  }

  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1) }
    else setViewMonth((m) => m + 1)
  }

  /* ── Event handlers ── */
  const handleDayClick = (day) => {
    if (isPastDay(day)) return
    const d = new Date(viewYear, viewMonth, day, hour, minute)
    setSelDate(d)
    onChange(toLocalString(d))
    setStep('time')
  }

  const handleHourClick = (h) => {
    setHour(h)
    if (selDate) {
      const d = new Date(selDate.getFullYear(), selDate.getMonth(), selDate.getDate(), h, minute)
      setSelDate(d)
      onChange(toLocalString(d))
    }
  }

  const handleMinuteClick = (m) => {
    setMinute(m)
    if (selDate) {
      const d = new Date(selDate.getFullYear(), selDate.getMonth(), selDate.getDate(), hour, m)
      setSelDate(d)
      onChange(toLocalString(d))
      // ── Auto-close after minute selection ──
      closeTimer.current = setTimeout(() => {
        setOpen(false)
        setStep('date')
      }, 280)
    }
  }

  const handleConfirm = () => {
    setOpen(false)
    setStep('date')
  }

  /* ── Display ── */
  const displayLabel = () => {
    if (!selDate) return null
    const dateStr = selDate.toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
    })
    const timeStr = selDate.toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit',
    })
    return { dateStr, timeStr, year: selDate.getFullYear() }
  }

  const label = displayLabel()
  const hours24 = Array.from({ length: 24 }, (_, i) => i)
  const minuteOpts = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]

  return (
    <div className="relative" ref={ref}>
      {/* ── Trigger button ── */}
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            if (!prev && ref.current) {
              const rect = ref.current.getBoundingClientRect()
              const popoverW = 300
              const popoverH = 460
              const spaceBelow = window.innerHeight - rect.bottom - 8
              const spaceAbove = rect.top - 8
              // Horizontal: prefer left-aligned with trigger, but clamp to viewport
              let left = rect.left
              if (left + popoverW > window.innerWidth - 8) {
                left = window.innerWidth - popoverW - 8
              }
              if (left < 8) left = 8
              // Vertical: flip above when more room above than below
              if (spaceBelow < popoverH && spaceAbove > spaceBelow) {
                setPopoverPos({
                  top: 'auto',
                  bottom: window.innerHeight - rect.top + 8,
                  left,
                  maxH: Math.min(popoverH, spaceAbove),
                })
              } else {
                setPopoverPos({
                  top: rect.bottom + 8,
                  bottom: 'auto',
                  left,
                  maxH: Math.min(popoverH, Math.max(spaceBelow, 220)),
                })
              }
            }
            return !prev
          })
        }}
        className={`
          w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm text-left
          bg-white transition-all duration-150 shadow-sm
          ${open
            ? 'border-indigo-400 ring-2 ring-indigo-100 shadow-indigo-100'
            : 'border-gray-200 hover:border-indigo-300 hover:shadow-md'}
        `}
      >
        <IconCalendar />
        {label ? (
          <span className="text-gray-800 font-medium">
            {label.dateStr}, {label.year}
            <span className="mx-1.5 text-gray-300">·</span>
            <span className="text-indigo-600">{label.timeStr}</span>
          </span>
        ) : (
          <span className="text-gray-400">{placeholder}</span>
        )}
      </button>

      {/* ── Popover (rendered via portal to avoid clipping) ── */}
      {open && createPortal(
        <div
          ref={portalRef}
          className="bg-white rounded-2xl"
          style={{
            position: 'fixed',
            top: popoverPos.top === 'auto' ? undefined : popoverPos.top,
            bottom: popoverPos.bottom === 'auto' ? undefined : popoverPos.bottom,
            left: popoverPos.left,
            zIndex: 9999,
            width: 300,
            maxHeight: popoverPos.maxH,
            overflowY: 'auto',
            boxShadow: '0 20px 60px -10px rgba(99,102,241,0.25), 0 8px 24px -6px rgba(0,0,0,0.12)',
            border: '1px solid rgba(224,221,255,0.6)',
          }}
        >
          {/* ═══ DATE STEP ═══ */}
          {step === 'date' && (
            <>
              {/* Gradient header */}
              <div
                className="px-4 py-4"
                style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={prevMonth}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white/60 hover:text-white hover:bg-white/20 transition-all text-xl leading-none"
                  >
                    ‹
                  </button>
                  <div className="text-center">
                    <div className="text-white font-bold text-sm tracking-wide">
                      {MONTHS[viewMonth]}
                    </div>
                    <div className="text-indigo-200 text-xs font-medium mt-0.5">{viewYear}</div>
                  </div>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white/60 hover:text-white hover:bg-white/20 transition-all text-xl leading-none"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="px-3 pb-3 pt-2">
                {/* Weekday labels */}
                <div className="grid grid-cols-7 mb-1">
                  {DAYS.map((d) => (
                    <div
                      key={d}
                      className="text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest py-2"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Day grid */}
                <div className="grid grid-cols-7 gap-y-0.5">
                  {cells.map((day, i) => (
                    <div key={i} className="flex items-center justify-center">
                      {day && (
                        <button
                          type="button"
                          onClick={() => handleDayClick(day)}
                          disabled={isPastDay(day)}
                          className={`
                            w-9 h-9 rounded-full text-xs font-semibold transition-all duration-150
                            ${isSelDay(day)
                              ? 'text-white scale-110 shadow-lg shadow-indigo-300'
                              : isTodayDay(day)
                              ? 'border-2 border-indigo-400 text-indigo-600'
                              : isPastDay(day)
                              ? 'text-gray-200 cursor-not-allowed'
                              : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                            }
                          `}
                          style={isSelDay(day)
                            ? { background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }
                            : {}}
                        >
                          {day}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer hint */}
              <div className="px-4 py-2.5 border-t border-gray-50 bg-gray-50/60">
                <p className="text-[10px] text-gray-400 text-center tracking-wide">
                  SELECT A DAY TO PICK TIME
                </p>
              </div>
            </>
          )}

          {/* ═══ TIME STEP ═══ */}
          {step === 'time' && (
            <>
              {/* Gradient header with back */}
              <div
                className="px-4 py-4"
                style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}
              >
                <button
                  type="button"
                  onClick={() => setStep('date')}
                  className="flex items-center gap-1 text-indigo-200 hover:text-white text-xs mb-2 transition-colors"
                >
                  <span className="text-base leading-none">‹</span>
                  <span>Back</span>
                </button>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-indigo-200 text-xs font-medium">
                      {selDate?.toLocaleDateString('en-US', {
                        weekday: 'long', month: 'short', day: 'numeric',
                      })}
                    </div>
                    <div
                      className="text-white font-mono font-bold mt-0.5"
                      style={{ fontSize: 28, lineHeight: 1, letterSpacing: -1 }}
                    >
                      {pad(hour)}<span className="text-indigo-300 mx-0.5">:</span>{pad(minute)}
                    </div>
                  </div>
                  <IconClock />
                </div>
              </div>

              <div className="px-3 pt-3 pb-3">
                {/* Hour section */}
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">Hour</span>
                  <div className="flex-1 h-px bg-gray-100" />
                </div>
                <div className="grid grid-cols-8 gap-1 mb-3">
                  {hours24.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => handleHourClick(h)}
                      className={`
                        h-7 rounded-lg text-[11px] font-semibold transition-all duration-100
                        ${hour === h
                          ? 'text-white shadow-md shadow-indigo-200'
                          : 'text-gray-500 hover:bg-indigo-50 hover:text-indigo-700'}
                      `}
                      style={hour === h
                        ? { background: 'linear-gradient(135deg, #4f46e5 0%, #6d28d9 100%)' }
                        : {}}
                    >
                      {pad(h)}
                    </button>
                  ))}
                </div>

                {/* Minute section */}
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[9px] font-bold text-violet-400 uppercase tracking-widest">Minute</span>
                  <div className="flex-1 h-px bg-gray-100" />
                  <span className="text-[9px] text-gray-300 italic">auto-closes on select</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {minuteOpts.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleMinuteClick(m)}
                      className={`
                        h-9 rounded-xl text-xs font-bold transition-all duration-100
                        ${minute === m
                          ? 'text-white shadow-md shadow-violet-200'
                          : 'text-gray-500 hover:bg-violet-50 hover:text-violet-700'}
                      `}
                      style={minute === m
                        ? { background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)' }
                        : {}}
                    >
                      :{pad(m)}
                    </button>
                  ))}
                </div>

                {/* Confirm button */}
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="w-full mt-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-150 shadow-md"
                  style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}
                  onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.9' }}
                  onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
                >
                  Confirm — {pad(hour)}:{pad(minute)}
                </button>
              </div>
            </>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

function IconCalendar() {
  return (
    <svg
      className="w-4 h-4 text-indigo-400 flex-shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
    </svg>
  )
}

function IconClock() {
  return (
    <svg
      className="w-8 h-8 text-white/20"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" strokeLinecap="round" />
    </svg>
  )
}
