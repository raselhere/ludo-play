'use client'

import { useCallback, useMemo, useState } from 'react'
import { type GameAction, type GamePlayer, type GameState, applyAction, createGame } from '@/lib/ludo/engine'
import { useAutoPlay } from './use-auto-play'

export interface LocalSeat {
  name: string
  isBot: boolean
}

export function useLocalGame() {
  const [game, setGame] = useState<GameState | null>(null)
  const [seats, setSeats] = useState<LocalSeat[]>([])

  const dispatch = useCallback((action: GameAction) => {
    setGame((g) => (g ? applyAction(g, action) : g))
  }, [])

  const start = useCallback((nextSeats: LocalSeat[]) => {
    setSeats(nextSeats)
    setGame(
      createGame(
        nextSeats.map((seat, i) => ({ id: `local-${i}`, name: seat.name, isBot: seat.isBot })),
      ),
    )
  }, [])

  const restart = useCallback(() => {
    if (seats.length) start(seats)
  }, [seats, start])

  const exit = useCallback(() => setGame(null), [])

  const botIds = useMemo(
    () => (game?.players ?? []).filter((p: GamePlayer) => p.isBot).map((p) => p.id),
    [game?.players],
  )

  useAutoPlay(game, dispatch, botIds)

  return { game, dispatch, start, restart, exit }
}
