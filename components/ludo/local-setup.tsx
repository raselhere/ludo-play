'use client'

import { ArrowLeft, Bot, User } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { LocalSeat } from '@/hooks/use-local-game'
import { COLOR_BG } from '@/lib/ludo/colors'
import { COLOR_LABEL, colorsForPlayerCount } from '@/lib/ludo/engine'
import { cn } from '@/lib/utils'

interface LocalSetupProps {
  defaultName: string
  onStart: (seats: LocalSeat[]) => void
  onBack: () => void
}

const BOT_NAMES = ['Robo Rita', 'Captain Dice', 'Lucky Lou']

export function LocalSetup({ defaultName, onStart, onBack }: LocalSetupProps) {
  const [count, setCount] = useState(2)
  const [seats, setSeats] = useState<LocalSeat[]>([
    { name: defaultName || 'Player 1', isBot: false },
    { name: BOT_NAMES[0], isBot: true },
    { name: BOT_NAMES[1], isBot: true },
    { name: BOT_NAMES[2], isBot: true },
  ])
  const colors = colorsForPlayerCount(count)
  const active = seats.slice(0, count)

  const update = (i: number, patch: Partial<LocalSeat>) =>
    setSeats((prev) =>
      prev.map((s, idx) => {
        if (idx !== i) return s
        const next = { ...s, ...patch }
        if (patch.isBot !== undefined) {
          next.name = patch.isBot ? BOT_NAMES[(i - 1 + 3) % 3] : `Player ${i + 1}`
        }
        return next
      }),
    )

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-4 py-6 sm:py-10">
      <header className="flex items-center gap-3">
        <Button variant="ghost" size="icon-lg" onClick={onBack} aria-label="Back to home">
          <ArrowLeft />
        </Button>
        <h1 className="font-display text-2xl font-bold tracking-tight">Play on this device</h1>
      </header>

      <section className="rounded-3xl bg-card p-5" aria-labelledby="count-heading">
        <h2 id="count-heading" className="font-display text-lg font-semibold">
          How many players?
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="count-heading">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={count === n}
              onClick={() => setCount(n)}
              className={cn(
                'h-14 rounded-xl border-2 font-display text-2xl font-bold transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring',
                count === n ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary',
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-3xl bg-card p-5" aria-labelledby="seats-heading">
        <h2 id="seats-heading" className="font-display text-lg font-semibold">
          Who is playing?
        </h2>
        {active.map((seat, i) => (
          <div key={i} className="flex items-center gap-2 rounded-xl bg-muted p-2">
            <span
              className={cn('size-8 shrink-0 rounded-full border-[3px] border-board', COLOR_BG[colors[i]])}
              aria-label={COLOR_LABEL[colors[i]]}
            />
            <label htmlFor={`seat-${i}`} className="sr-only">
              {COLOR_LABEL[colors[i]]} player name
            </label>
            <input
              id={`seat-${i}`}
              value={seat.name}
              onChange={(e) => update(i, { name: e.target.value.slice(0, 16) })}
              maxLength={16}
              className="h-10 min-w-0 flex-1 rounded-lg border-2 border-transparent bg-background px-3 outline-none focus-visible:border-ring"
            />
            <div className="flex rounded-lg bg-background p-1" role="group" aria-label={`${COLOR_LABEL[colors[i]]} player type`}>
              <button
                type="button"
                aria-pressed={!seat.isBot}
                onClick={() => update(i, { isBot: false })}
                className={cn('flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-semibold', !seat.isBot ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
              >
                <User className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Human</span>
                <span className="sr-only sm:hidden">Human</span>
              </button>
              <button
                type="button"
                aria-pressed={seat.isBot}
                onClick={() => update(i, { isBot: true })}
                className={cn('flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-semibold', seat.isBot ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
              >
                <Bot className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Computer</span>
                <span className="sr-only sm:hidden">Computer</span>
              </button>
            </div>
          </div>
        ))}
      </section>

      <Button
        size="lg"
        className="h-14 text-lg font-bold"
        onClick={() => onStart(active.map((s, i) => ({ ...s, name: s.name.trim() || `Player ${i + 1}` })))}
      >
        Start game
      </Button>
    </main>
  )
}
