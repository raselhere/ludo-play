import { Bot, Crown, WifiOff } from 'lucide-react'
import { COLOR_BG, COLOR_BORDER } from '@/lib/ludo/colors'
import { type Color, FINISHED } from '@/lib/ludo/engine'
import { cn } from '@/lib/utils'

interface PlayerCardProps {
  name: string
  color: Color
  tokens: number[]
  isTurn: boolean
  isYou?: boolean
  isBot?: boolean
  isHost?: boolean
  offline?: boolean
  place?: number
}

export function PlayerCard({ name, color, tokens, isTurn, isYou, isBot, isHost, offline, place }: PlayerCardProps) {
  const home = tokens.filter((t) => t === FINISHED).length
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border-2 bg-card px-3 py-2 transition-colors',
        isTurn ? COLOR_BORDER[color] : 'border-transparent',
        offline && 'opacity-60',
      )}
    >
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full border-[3px] border-board', COLOR_BG[color])}>
        {isBot ? (
          <Bot className="size-4 text-board" aria-label="Computer" />
        ) : (
          <span className="size-3 rounded-full bg-board/50" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate font-display font-semibold leading-tight">
          <span className="truncate">{name}</span>
          {isYou && <span className="rounded-md bg-primary px-1.5 text-xs text-primary-foreground">You</span>}
          {isHost && <Crown className="size-3.5 shrink-0 text-primary" aria-label="Host" />}
        </p>
        <div className="mt-1 flex items-center gap-1" aria-label={`${home} of 4 tokens home`}>
          {tokens.map((t, i) => (
            <span
              key={i}
              className={cn('h-1.5 w-4 rounded-full', t === FINISHED ? COLOR_BG[color] : 'bg-muted')}
            />
          ))}
          <span className="ml-1 text-xs text-muted-foreground">{home}/4 home</span>
        </div>
      </div>
      {place ? (
        <span className="rounded-lg bg-primary px-2 py-0.5 font-display text-sm font-bold text-primary-foreground">#{place}</span>
      ) : offline ? (
        <WifiOff className="size-4 text-muted-foreground" aria-label="Disconnected — auto playing" />
      ) : isTurn ? (
        <span className="text-xs font-bold uppercase tracking-wide text-primary">Turn</span>
      ) : null}
    </div>
  )
}
