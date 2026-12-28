export type Color = 'red' | 'green' | 'yellow' | 'blue'

export const COLOR_ORDER: Color[] = ['red', 'green', 'yellow', 'blue']

export const COLOR_LABEL: Record<Color, string> = {
  red: 'Red',
  green: 'Green',
  yellow: 'Yellow',
  blue: 'Blue',
}

/** Index on the 52-square main track where each colour enters. */
export const START_INDEX: Record<Color, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
}

export const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47])

/** Token progress: -1 = in yard, 0..50 = main track, 51..55 = home column, 56 = finished. */
export const YARD = -1
export const LAST_TRACK = 50
export const FINISHED = 56

export interface GamePlayer {
  id: string
  name: string
  color: Color
  isBot?: boolean
}

export type GameEvent =
  | { kind: 'start' }
  | { kind: 'roll'; color: Color; value: number }
  | { kind: 'no-moves'; color: Color; value: number }
  | { kind: 'three-sixes'; color: Color }
  | { kind: 'move'; color: Color }
  | { kind: 'enter'; color: Color }
  | { kind: 'capture'; color: Color; victim: Color }
  | { kind: 'home'; color: Color }
  | { kind: 'player-finished'; color: Color; place: number }
  | { kind: 'game-over' }

export interface GameState {
  players: GamePlayer[]
  tokens: Record<Color, number[]>
  turn: number
  dice: number | null
  rollId: number
  phase: 'roll' | 'move' | 'over'
  sixCount: number
  rankings: Color[]
  event: GameEvent
  lastMoved: { color: Color; token: number } | null
}

export type GameAction = { type: 'roll' } | { type: 'move'; token: number } | { type: 'pass' }

export function colorsForPlayerCount(count: number): Color[] {
  if (count === 2) return ['red', 'yellow']
  if (count === 3) return ['red', 'green', 'yellow']
  return COLOR_ORDER.slice(0, Math.min(4, count))
}

export function createGame(seats: Omit<GamePlayer, 'color'>[]): GameState {
  const colors = colorsForPlayerCount(seats.length)
  const players = seats.map((seat, i) => ({ ...seat, color: colors[i] }))
  const tokens = {} as Record<Color, number[]>
  for (const color of COLOR_ORDER) tokens[color] = [YARD, YARD, YARD, YARD]
  return {
    players,
    tokens,
    turn: 0,
    dice: null,
    rollId: 0,
    phase: 'roll',
    sixCount: 0,
    rankings: [],
    event: { kind: 'start' },
    lastMoved: null,
  }
}

export function trackIndex(color: Color, progress: number): number | null {
  if (progress < 0 || progress > LAST_TRACK) return null
  return (START_INDEX[color] + progress) % 52
}

export function currentPlayer(state: GameState): GamePlayer {
  return state.players[state.turn]
}

function isPlayerDone(state: GameState, color: Color) {
  return state.tokens[color].every((p) => p === FINISHED)
}

export function canMoveToken(progress: number, dice: number): boolean {
  if (progress === FINISHED) return false
  if (progress === YARD) return dice === 6
  return progress + dice <= FINISHED
}

export function getMovableTokens(state: GameState): number[] {
  if (state.phase !== 'move' || state.dice == null) return []
  const color = currentPlayer(state).color
  const dice = state.dice
  return state.tokens[color]
    .map((progress, i) => (canMoveToken(progress, dice) ? i : -1))
    .filter((i) => i !== -1)
}

function advanceTurn(state: GameState): GameState {
  const total = state.players.length
  let next = state.turn
  for (let step = 0; step < total; step++) {
    next = (next + 1) % total
    if (!state.rankings.includes(state.players[next].color)) break
  }
  return { ...state, turn: next, phase: 'roll', sixCount: 0 }
}

export function rollDice(state: GameState, value: number): GameState {
  if (state.phase !== 'roll') return state
  const color = currentPlayer(state).color
  const sixCount = value === 6 ? state.sixCount + 1 : 0
  const rolled: GameState = {
    ...state,
    dice: value,
    rollId: state.rollId + 1,
    sixCount,
    lastMoved: null,
  }

  if (sixCount === 3) {
    return advanceTurn({ ...rolled, event: { kind: 'three-sixes', color } })
  }

  const withMovePhase: GameState = { ...rolled, phase: 'move', event: { kind: 'roll', color, value } }
  if (getMovableTokens(withMovePhase).length === 0) {
    return { ...withMovePhase, event: { kind: 'no-moves', color, value } }
  }
  return withMovePhase
}

export function passTurn(state: GameState): GameState {
  if (state.phase !== 'move') return state
  if (getMovableTokens(state).length > 0) return state
  return advanceTurn(state)
}

export function moveToken(state: GameState, token: number): GameState {
  if (!getMovableTokens(state).includes(token) || state.dice == null) return state
  const player = currentPlayer(state)
  const color = player.color
  const dice = state.dice
  const tokens: Record<Color, number[]> = {
    red: [...state.tokens.red],
    green: [...state.tokens.green],
    yellow: [...state.tokens.yellow],
    blue: [...state.tokens.blue],
  }

  const from = tokens[color][token]
  const to = from === YARD ? 0 : from + dice
  tokens[color][token] = to

  let event: GameEvent = from === YARD ? { kind: 'enter', color } : { kind: 'move', color }
  let bonus = dice === 6

  const landed = trackIndex(color, to)
  if (landed != null && !SAFE_TRACK_INDICES.has(landed)) {
    for (const other of COLOR_ORDER) {
      if (other === color) continue
      tokens[other] = tokens[other].map((p) => {
        if (trackIndex(other, p) === landed) {
          event = { kind: 'capture', color, victim: other }
          bonus = true
          return YARD
        }
        return p
      })
    }
  }

  if (to === FINISHED) {
    event = { kind: 'home', color }
    bonus = true
  }

  let next: GameState = {
    ...state,
    tokens,
    event,
    lastMoved: { color, token },
  }

  if (isPlayerDone(next, color)) {
    const rankings = [...next.rankings, color]
    next = { ...next, rankings, event: { kind: 'player-finished', color, place: rankings.length } }
    const remaining = next.players.filter((p) => !rankings.includes(p.color))
    if (remaining.length <= 1) {
      return {
        ...next,
        rankings: [...rankings, ...remaining.map((p) => p.color)],
        phase: 'over',
        event: { kind: 'game-over' },
      }
    }
    return advanceTurn(next)
  }

  if (bonus) return { ...next, phase: 'roll' }
  return advanceTurn(next)
}

export function applyAction(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'roll':
      return rollDice(state, Math.floor(Math.random() * 6) + 1)
    case 'move':
      return moveToken(state, action.token)
    case 'pass':
      return passTurn(state)
  }
}

/** Simple heuristic for computer players and disconnected seats. */
export function chooseBotMove(state: GameState): number | null {
  const movable = getMovableTokens(state)
  if (movable.length === 0 || state.dice == null) return null
  const color = currentPlayer(state).color
  const dice = state.dice

  let best = movable[0]
  let bestScore = -Infinity
  for (const token of movable) {
    const from = state.tokens[color][token]
    const to = from === YARD ? 0 : from + dice
    let score = to
    if (to === FINISHED) score += 100
    if (from === YARD) score += 60
    const landed = trackIndex(color, to)
    if (landed != null) {
      if (SAFE_TRACK_INDICES.has(landed)) score += 15
      else {
        for (const other of COLOR_ORDER) {
          if (other === color) continue
          if (state.tokens[other].some((p) => trackIndex(other, p) === landed)) score += 80
        }
      }
    }
    if (to > LAST_TRACK && from <= LAST_TRACK) score += 30
    if (score > bestScore) {
      bestScore = score
      best = token
    }
  }
  return best
}

export function describeEvent(state: GameState): string {
  const nameOf = (color: Color) =>
    state.players.find((p) => p.color === color)?.name ?? COLOR_LABEL[color]
  const e = state.event
  switch (e.kind) {
    case 'start':
      return `${nameOf(currentPlayer(state).color)} goes first. Roll a 6 to bring a token out!`
    case 'roll':
      return `${nameOf(e.color)} rolled a ${e.value}.`
    case 'no-moves':
      return e.value === 6
        ? `${nameOf(e.color)} rolled a 6 but has no moves.`
        : `${nameOf(e.color)} rolled a ${e.value} — no moves this time.`
    case 'three-sixes':
      return `Three 6s in a row! ${nameOf(e.color)}'s turn is skipped.`
    case 'enter':
      return `${nameOf(e.color)} brought a token out!`
    case 'move':
      return `${nameOf(e.color)} moved.`
    case 'capture':
      return `${nameOf(e.color)} captured ${nameOf(e.victim)}! Bonus roll.`
    case 'home':
      return `${nameOf(e.color)} got a token home! Bonus roll.`
    case 'player-finished':
      return `${nameOf(e.color)} finished in place #${e.place}!`
    case 'game-over':
      return `Game over! ${nameOf(state.rankings[0])} wins!`
  }
}
