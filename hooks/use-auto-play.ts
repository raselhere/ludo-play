'use client'

import { useEffect, useEffectEvent } from 'react'
import {
  type GameAction,
  type GameState,
  chooseBotMove,
  currentPlayer,
  getMovableTokens,
} from '@/lib/ludo/engine'

/**
 * Runs on whichever device owns the game state (host or local device).
 * - Passes automatically when a roll has no legal moves.
 * - Moves automatically when only one token can move.
 * - Plays for computer seats and disconnected players.
 */
export function useAutoPlay(
  game: GameState | null,
  dispatch: (action: GameAction) => void,
  autoSeatIds: string[],
  enabled = true,
) {
  const autoKey = autoSeatIds.join(',')
  const onDispatch = useEffectEvent(dispatch)

  useEffect(() => {
    if (!enabled || !game || game.phase === 'over') return
    const player = currentPlayer(game)
    const isAuto = autoKey.split(',').includes(player.id)

    let action: GameAction | null = null
    let delay = 0

    if (game.phase === 'roll') {
      if (isAuto) {
        action = { type: 'roll' }
        delay = 900
      }
    } else {
      const movable = getMovableTokens(game)
      if (movable.length === 0) {
        action = { type: 'pass' }
        delay = 1400
      } else if (isAuto) {
        const token = chooseBotMove(game)
        if (token != null) action = { type: 'move', token }
        delay = 1000
      } else if (movable.length === 1) {
        action = { type: 'move', token: movable[0] }
        delay = 1100
      }
    }

    if (!action) return
    const next = action
    const timer = setTimeout(() => onDispatch(next), delay)
    return () => clearTimeout(timer)
  }, [game, autoKey, enabled])
}
