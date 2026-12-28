'use client'

import { Star } from 'lucide-react'
import { HOME_COLUMN, STAR_INDICES, TRACK, YARD_ORIGIN, tokenPoint } from '@/lib/ludo/board'
import { COLOR_BG, COLOR_BORDER, COLOR_VAR } from '@/lib/ludo/colors'
import { type Color, COLOR_LABEL, COLOR_ORDER, START_INDEX, YARD, FINISHED } from '@/lib/ludo/engine'
import { cn } from '@/lib/utils'

const CELL = 100 / 15

function cellStyle(row: number, col: number, size = 1): React.CSSProperties {
  return {
    left: `${col * CELL}%`,
    top: `${row * CELL}%`,
    width: `${size * CELL}%`,
    height: `${size * CELL}%`,
  }
}

const START_COLOR_BY_INDEX = new Map<number, Color>(
  COLOR_ORDER.map((c) => [START_INDEX[c], c]),
)

const STACK_OFFSETS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.2, 0], [0.2, 0]],
  3: [[-0.2, -0.16], [0.2, -0.16], [0, 0.2]],
  4: [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]],
}

interface BoardProps {
  tokens: Record<Color, number[]>
  activeColors: Color[]
  currentColor?: Color
  movable?: number[]
  onMove?: (token: number) => void
  names?: Partial<Record<Color, string>>
  className?: string
}

export function Board({ tokens, activeColors, currentColor, movable = [], onMove, names, className }: BoardProps) {
  const placed = activeColors.flatMap((color) =>
    tokens[color].map((progress, index) => ({ color, index, progress, ...tokenPoint(color, progress, index) })),
  )

  const groups = new Map<string, typeof placed>()
  for (const t of placed) {
    const key = `${t.x.toFixed(2)},${t.y.toFixed(2)}`
    groups.set(key, [...(groups.get(key) ?? []), t])
  }

  return (
    <div
      className={cn(
        'relative aspect-square w-full select-none overflow-hidden rounded-2xl border-4 border-board-ink/80 bg-board shadow-2xl',
        className,
      )}
      role="group"
      aria-label="Ludo board"
    >
      {/* Yards */}
      {COLOR_ORDER.map((color) => {
        const [r0, c0] = YARD_ORIGIN[color]
        const inPlay = activeColors.includes(color)
        return (
          <div
            key={color}
            className={cn('absolute p-[2.5%]', COLOR_BG[color], !inPlay && 'opacity-35 saturate-50')}
            style={cellStyle(r0, c0, 6)}
          >
            <div className="relative size-full rounded-xl bg-board shadow-inner">
              {[
                [2, 2],
                [2, 4],
                [4, 2],
                [4, 4],
              ].map(([r, c]) => (
                <span
                  key={`${r}-${c}`}
                  aria-hidden="true"
                  className={cn('absolute size-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] opacity-60', COLOR_BORDER[color])}
                  style={{ left: `${((c - 0.15) / 5.7) * 100}%`, top: `${((r - 0.15) / 5.7) * 100}%` }}
                />
              ))}
              {inPlay && names?.[color] && (
                <span className="absolute inset-x-0 bottom-[3%] truncate px-1 text-center font-display text-[clamp(8px,2.2vw,13px)] font-semibold text-board-ink/70">
                  {names[color]}
                </span>
              )}
            </div>
          </div>
        )
      })}

      {/* Main track */}
      {TRACK.map(([row, col], i) => {
        const startColor = START_COLOR_BY_INDEX.get(i)
        const isStar = STAR_INDICES.has(i)
        return (
          <div
            key={`t-${i}`}
            className={cn(
              'absolute flex items-center justify-center border border-board-line',
              startColor ? COLOR_BG[startColor] : 'bg-board',
            )}
            style={cellStyle(row, col)}
          >
            {(isStar || startColor) && (
              <Star
                aria-hidden="true"
                className={cn('size-[60%]', startColor ? 'text-board/90' : 'text-board-line')}
                strokeWidth={2.5}
              />
            )}
          </div>
        )
      })}

      {/* Home columns */}
      {COLOR_ORDER.map((color) =>
        HOME_COLUMN[color].map(([row, col], i) => (
          <div
            key={`h-${color}-${i}`}
            className={cn('absolute border border-board-line', COLOR_BG[color])}
            style={cellStyle(row, col)}
          />
        )),
      )}

      {/* Centre home */}
      <svg
        aria-hidden="true"
        className="absolute"
        style={cellStyle(6, 6, 3)}
        viewBox="0 0 3 3"
        preserveAspectRatio="none"
      >
        <polygon points="0,0 1.5,1.5 0,3" fill={COLOR_VAR.red} />
        <polygon points="0,0 3,0 1.5,1.5" fill={COLOR_VAR.green} />
        <polygon points="3,0 3,3 1.5,1.5" fill={COLOR_VAR.yellow} />
        <polygon points="0,3 3,3 1.5,1.5" fill={COLOR_VAR.blue} />
      </svg>

      {/* Tokens */}
      {Array.from(groups.values()).flatMap((group) =>
        group.map((t, slot) => {
          const isMovable = t.color === currentColor && movable.includes(t.index) && !!onMove
          const offsets = STACK_OFFSETS[Math.min(group.length, 4)]
          const [dx, dy] = offsets[slot % offsets.length]
          const scale = group.length > 1 ? 0.72 : 1
          const where =
            t.progress === YARD ? 'in base' : t.progress === FINISHED ? 'home' : `on square ${t.progress + 1}`
          return (
            <button
              key={`${t.color}-${t.index}`}
              type="button"
              disabled={!isMovable}
              onClick={() => onMove?.(t.index)}
              aria-label={`${COLOR_LABEL[t.color]} token ${t.index + 1}, ${where}${isMovable ? ' — tap to move' : ''}`}
              className={cn(
                'absolute flex items-center justify-center rounded-full transition-[left,top] duration-150 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-board-ink',
                isMovable ? 'z-20 cursor-pointer' : 'z-10 cursor-default',
              )}
              style={{
                left: `${(t.x + dx) * CELL}%`,
                top: `${(t.y + dy) * CELL}%`,
                width: `${CELL * 0.82 * scale}%`,
                height: `${CELL * 0.82 * scale}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <span
                className={cn(
                  'flex size-full items-center justify-center rounded-full border-[3px] border-board shadow-[0_3px_0_0_var(--board-ink),0_4px_8px_rgba(0,0,0,0.35)]',
                  COLOR_BG[t.color],
                  isMovable && 'animate-token-movable',
                )}
              >
                <span className="size-[42%] rounded-full bg-board/45" />
              </span>
            </button>
          )
        }),
      )}
    </div>
  )
}
