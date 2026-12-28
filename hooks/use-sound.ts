'use client'

import { useCallback, useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react'
import { type GameEvent, type GameState, currentPlayer } from '@/lib/ludo/engine'
import {
  type SoundName,
  isSoundMuted,
  playSound,
  setSoundMuted,
  subscribeSoundMuted,
  unlockAudio,
} from '@/lib/ludo/sounds'
import type { Color } from '@/lib/ludo/engine'

export function useSoundMuted() {
  const muted = useSyncExternalStore(subscribeSoundMuted, isSoundMuted, () => false)
  const toggle = useCallback(() => setSoundMuted(!isSoundMuted()), [])
  return { muted, toggle }
}

const EVENT_SOUNDS: Record<GameEvent['kind'], SoundName | null> = {
  start: null,
  roll: 'roll',
  'no-moves': 'noMoves',
  'three-sixes': 'threeSixes',
  move: 'move',
  enter: 'enter',
  capture: 'capture',
  home: 'home',
  'player-finished': 'finished',
  'game-over': 'win',
}

/** Creates/resumes the audio context on the first user gesture so sounds also work for remote events. */
export function useAudioUnlock() {
  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])
}

/** Plays sound effects for each new game event, plus a chime when it becomes your turn. */
export function useGameSounds(game: GameState, controlledColors: Color[]) {
  const lastEventKey = useRef('')
  const lastTurnKey = useRef('')
  const colorsKey = controlledColors.join(',')

  const isMine = useEffectEvent((color: Color) => {
    const player = game.players.find((p) => p.color === color)
    return !!player && !player.isBot && colorsKey.split(',').includes(color)
  })

  useEffect(() => {
    const e = game.event
    const key = `${game.rollId}:${e.kind}:${'color' in e ? e.color : ''}:${'victim' in e ? e.victim : ''}`
    if (key === lastEventKey.current) return
    lastEventKey.current = key
    const sound = EVENT_SOUNDS[e.kind]
    if (sound) playSound(sound)
  }, [game.event, game.rollId])

  useEffect(() => {
    const color = currentPlayer(game).color
    const key = `${game.turn}:${game.phase}`
    if (key === lastTurnKey.current) return
    lastTurnKey.current = key
    if (game.phase === 'roll' && isMine(color)) playSound('yourTurn')
  }, [game.turn, game.phase, game])
}
