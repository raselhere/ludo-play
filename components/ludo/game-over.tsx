'use client'

import { Trophy } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { COLOR_BG } from '@/lib/ludo/colors'
import type { GameState } from '@/lib/ludo/engine'
import { cn } from '@/lib/utils'

interface GameOverProps {
  game: GameState
  onPlayAgain?: () => void
  playAgainLabel?: string
  waitingMessage?: string
  onLeave: () => void
}

export function GameOver({ game, onPlayAgain, playAgainLabel = 'Play again', waitingMessage, onLeave }: GameOverProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])

  const winner = game.players.find((p) => p.color === game.rankings[0])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-over-title"
        className="animate-pop-in w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl"
      >
        <Trophy className="mx-auto size-12 text-primary" aria-hidden="true" />
        <h2
          id="game-over-title"
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 font-display text-3xl font-bold text-balance outline-none"
        >
          {winner?.name} wins!
        </h2>
        <ol className="mt-5 flex flex-col gap-2 text-left">
          {game.rankings.map((color, i) => {
            const p = game.players.find((pl) => pl.color === color)
            return (
              <li key={color} className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2">
                <span className="w-6 font-display font-bold text-primary">#{i + 1}</span>
                <span className={cn('size-4 rounded-full', COLOR_BG[color])} aria-hidden="true" />
                <span className="truncate font-semibold">{p?.name}</span>
              </li>
            )
          })}
        </ol>
        <div className="mt-6 flex flex-col gap-2">
          {onPlayAgain ? (
            <Button size="lg" className="h-12 text-base font-bold" onClick={onPlayAgain}>
              {playAgainLabel}
            </Button>
          ) : (
            waitingMessage && <p className="text-sm text-muted-foreground">{waitingMessage}</p>
          )}
          <Button size="lg" variant="ghost" className="h-11" onClick={onLeave}>
            Leave
          </Button>
        </div>
      </div>
    </div>
  )
}
