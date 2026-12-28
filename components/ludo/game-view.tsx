'use client'

import { LogOut } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { useDisplayedTokens } from '@/hooks/use-displayed-tokens'
import { useGameSounds } from '@/hooks/use-sound'
import { COLOR_TEXT } from '@/lib/ludo/colors'
import {
  type Color,
  type GameAction,
  type GameState,
  currentPlayer,
  describeEvent,
  getMovableTokens,
} from '@/lib/ludo/engine'
import { cn } from '@/lib/utils'
import { Board } from './board'
import { Dice } from './dice'
import { GameOver } from './game-over'
import { HowToPlay } from './how-to-play'
import { PlayerCard } from './player-card'
import { SoundToggle } from './sound-toggle'

export interface SeatMeta {
  isYou?: boolean
  isHost?: boolean
  offline?: boolean
}

interface GameViewProps {
  game: GameState
  controlledColors: Color[]
  onAction: (action: GameAction) => void
  onLeave: () => void
  seatMeta?: (playerId: string) => SeatMeta
  topBar?: React.ReactNode
  onPlayAgain?: () => void
  playAgainLabel?: string
  waitingForHostMessage?: string
  isLocal?: boolean
}

export function GameView({
  game,
  controlledColors,
  onAction,
  onLeave,
  seatMeta,
  topBar,
  onPlayAgain,
  playAgainLabel,
  waitingForHostMessage,
  isLocal,
}: GameViewProps) {
  const displayTokens = useDisplayedTokens(game.tokens)
  useGameSounds(game, controlledColors)
  const player = currentPlayer(game)
  const isMine = controlledColors.includes(player.color) && !player.isBot
  const movable = useMemo(() => getMovableTokens(game), [game])
  const canRoll = isMine && game.phase === 'roll'
  const canMove = isMine && game.phase === 'move' && movable.length > 1

  const names = useMemo(
    () => Object.fromEntries(game.players.map((p) => [p.color, p.name])) as Partial<Record<Color, string>>,
    [game.players],
  )

  useEffect(() => {
    if (!canRoll) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'BUTTON'].includes(target.tagName)) return
      if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        onAction({ type: 'roll' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canRoll, onAction])

  const who = isLocal ? `${player.name}'s turn` : isMine ? 'Your turn' : `${player.name}'s turn`
  let instruction: string
  if (game.phase === 'over') instruction = 'Game over'
  else if (player.isBot) instruction = `${player.name} is thinking…`
  else if (!isMine) instruction = `Waiting for ${player.name}…`
  else if (game.phase === 'roll') instruction = 'Tap the dice to roll!'
  else if (movable.length === 0) instruction = 'No moves this time. Passing the turn…'
  else if (movable.length === 1) instruction = 'Only one move — moving it for you…'
  else instruction = 'Tap a bouncing token to move it.'

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-4 px-3 py-3 sm:px-6 sm:py-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Ludo <span className="text-primary">Night</span>
        </h1>
        <div className="flex items-center gap-2">
          {topBar}
          <SoundToggle />
          <Button variant="outline" size="lg" onClick={onLeave}>
            <LogOut data-icon="inline-start" />
            Leave
          </Button>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 lg:flex-row lg:items-start">
        <div className="mx-auto w-full max-w-[min(100%,78dvh)] lg:flex-1">
          <Board
            tokens={displayTokens}
            activeColors={game.players.map((p) => p.color)}
            currentColor={player.color}
            movable={canMove ? movable : []}
            onMove={canMove ? (token) => onAction({ type: 'move', token }) : undefined}
            names={names}
          />
        </div>

        <aside className="flex w-full flex-col gap-4 lg:w-80">
          <section
            className="flex items-center gap-4 rounded-2xl bg-card p-4"
            aria-label="Current turn"
          >
            <Dice
              value={game.dice}
              rollId={game.rollId}
              color={player.color}
              canRoll={canRoll}
              onRoll={() => onAction({ type: 'roll' })}
            />
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className={cn('font-display text-lg font-bold leading-tight text-balance', COLOR_TEXT[player.color])}>
                {game.phase === 'over' ? 'Game over' : who}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-foreground text-pretty">{instruction}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground text-pretty">{describeEvent(game)}</p>
              {canRoll && (
                <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
                  Tip: press <kbd className="rounded bg-muted px-1 font-mono">Space</kbd> to roll
                </p>
              )}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1" aria-label="Players">
            {game.players.map((p, i) => {
              const meta = seatMeta?.(p.id) ?? {}
              const place = game.rankings.indexOf(p.color) + 1
              return (
                <PlayerCard
                  key={p.id}
                  name={p.name}
                  color={p.color}
                  tokens={game.tokens[p.color]}
                  isTurn={game.phase !== 'over' && game.turn === i}
                  isYou={meta.isYou}
                  isHost={meta.isHost}
                  offline={meta.offline}
                  isBot={p.isBot}
                  place={place || undefined}
                />
              )
            })}
          </section>

          <HowToPlay />
        </aside>
      </div>

      {game.phase === 'over' && (
        <GameOver
          game={game}
          onPlayAgain={onPlayAgain}
          playAgainLabel={playAgainLabel}
          waitingMessage={waitingForHostMessage}
          onLeave={onLeave}
        />
      )}
    </div>
  )
}
