'use client'

import { useEffect, useRef, useState } from 'react'
import { COLOR_BORDER } from '@/lib/ludo/colors'
import type { Color } from '@/lib/ludo/engine'
import { cn } from '@/lib/utils'

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

interface DiceProps {
  value: number | null
  rollId: number
  color: Color
  canRoll: boolean
  onRoll: () => void
}

export function Dice({ value, rollId, color, canRoll, onRoll }: DiceProps) {
  const [rolling, setRolling] = useState(false)
  const [face, setFace] = useState(value ?? 6)
  const lastRollId = useRef(rollId)

  useEffect(() => {
    if (rollId === lastRollId.current) {
      if (value) setFace(value)
      return
    }
    lastRollId.current = rollId
    setRolling(true)
    const flicker = setInterval(() => setFace(Math.floor(Math.random() * 6) + 1), 80)
    const stop = setTimeout(() => {
      clearInterval(flicker)
      setRolling(false)
      if (value) setFace(value)
    }, 600)
    return () => {
      clearInterval(flicker)
      clearTimeout(stop)
    }
  }, [rollId, value])

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll}
      aria-label={canRoll ? 'Roll the dice' : `Dice showing ${face}`}
      className={cn(
        'group relative grid size-24 shrink-0 grid-cols-3 grid-rows-3 gap-1 rounded-2xl border-4 bg-board p-3 shadow-[0_6px_0_0_var(--board-ink)] transition-transform outline-none sm:size-28',
        COLOR_BORDER[color],
        canRoll
          ? 'cursor-pointer hover:-translate-y-1 active:translate-y-1 active:shadow-[0_2px_0_0_var(--board-ink)] focus-visible:ring-4 focus-visible:ring-ring'
          : 'cursor-not-allowed opacity-90',
        rolling && 'animate-dice-tumble',
      )}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="flex items-center justify-center">
          {PIPS[face].includes(i) && <span className="size-4 rounded-full bg-board-ink sm:size-5" />}
        </span>
      ))}
      {canRoll && (
        <span className="absolute -top-2 -right-2 flex size-5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex size-5 rounded-full bg-primary" />
        </span>
      )}
    </button>
  )
}
