'use client'

import { Check, Copy, Crown, Link2, LogOut, Share2, UserPlus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { RoomState } from '@/hooks/use-online-room'
import { MAX_PLAYERS } from '@/hooks/use-online-room'
import { COLOR_BG } from '@/lib/ludo/colors'
import { COLOR_LABEL, colorsForPlayerCount } from '@/lib/ludo/engine'
import { playSound } from '@/lib/ludo/sounds'
import { cn } from '@/lib/utils'
import { HowToPlay } from './how-to-play'
import { SoundToggle } from './sound-toggle'

interface LobbyProps {
  room: RoomState
  myId: string | null
  isHost: boolean
  onStart: () => void
  onKick: (id: string) => void
  onLeave: () => void
}

export function inviteLink(code: string) {
  return `${window.location.origin}${window.location.pathname}?room=${code}`
}

export function Lobby({ room, myId, isHost, onStart, onKick, onLeave }: LobbyProps) {
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const colors = colorsForPlayerCount(Math.max(2, room.players.length))
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const copy = async (what: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(what === 'code' ? room.code : inviteLink(room.code))
      setCopied(what)
      toast.success(what === 'code' ? 'Room code copied' : 'Invite link copied — send it to your friends!')
      setTimeout(() => setCopied(null), 1800)
    } catch {
      toast.error('Could not copy. Please copy it manually.')
    }
  }

  const share = async () => {
    try {
      await navigator.share({
        title: 'Join my Ludo game',
        text: `Join my Ludo game! Room code: ${room.code}`,
        url: inviteLink(room.code),
      })
    } catch {
      /* user dismissed the share sheet */
    }
  }

  const emptySeats = MAX_PLAYERS - room.players.length

  const joinedCount = useRef(room.players.length)
  useEffect(() => {
    if (room.players.length > joinedCount.current) playSound('enter')
    joinedCount.current = room.players.length
  }, [room.players.length])

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Ludo <span className="text-primary">Night</span>
        </h1>
        <div className="flex items-center gap-2">
          <SoundToggle />
          <Button variant="outline" size="lg" onClick={onLeave}>
            <LogOut data-icon="inline-start" />
            Leave
          </Button>
        </div>
      </header>

      <section className="animate-pop-in rounded-3xl bg-card p-5 text-center sm:p-7" aria-labelledby="room-code-label">
        <p id="room-code-label" className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Room code
        </p>
        <p className="mt-3 flex justify-center gap-1.5 sm:gap-2" aria-label={room.code.split('').join(' ')}>
          {room.code.split('').map((ch, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="flex h-14 w-11 items-center justify-center rounded-xl bg-board font-mono text-3xl font-bold text-board-ink shadow-[0_4px_0_0_var(--board-ink)] sm:h-16 sm:w-12"
            >
              {ch}
            </span>
          ))}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground text-pretty">
          Friends can enter this code on the home screen, or just open your invite link.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button size="lg" className="h-12 text-base font-bold" onClick={() => copy('link')}>
            {copied === 'link' ? <Check data-icon="inline-start" /> : <Link2 data-icon="inline-start" />}
            Copy invite link
          </Button>
          {canShare ? (
            <Button size="lg" variant="secondary" className="h-12 text-base" onClick={share}>
              <Share2 data-icon="inline-start" />
              Share
            </Button>
          ) : (
            <Button size="lg" variant="secondary" className="h-12 text-base" onClick={() => copy('code')}>
              {copied === 'code' ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
              Copy code
            </Button>
          )}
        </div>
      </section>

      <section className="rounded-3xl bg-card p-5" aria-labelledby="players-heading">
        <div className="flex items-center justify-between">
          <h2 id="players-heading" className="font-display text-lg font-semibold">
            Players
          </h2>
          <span className="text-sm text-muted-foreground">
            {room.players.length}/{MAX_PLAYERS}
          </span>
        </div>
        <ul className="mt-3 flex flex-col gap-2">
          {room.players.map((p, i) => {
            const color = colors[i] ?? 'blue'
            return (
              <li key={p.id} className="animate-pop-in flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5">
                <span
                  className={cn('size-8 shrink-0 rounded-full border-[3px] border-board', COLOR_BG[color])}
                  aria-label={COLOR_LABEL[color]}
                />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {p.name}
                  {p.id === myId && <span className="ml-2 rounded-md bg-primary px-1.5 text-xs text-primary-foreground">You</span>}
                </span>
                {p.isHost && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                    <Crown className="size-3.5" aria-hidden="true" /> Host
                  </span>
                )}
                {isHost && !p.isHost && (
                  <Button variant="ghost" size="icon-sm" onClick={() => onKick(p.id)} aria-label={`Remove ${p.name}`}>
                    <X />
                  </Button>
                )}
              </li>
            )
          })}
          {Array.from({ length: emptySeats }, (_, i) => (
            <li
              key={`empty-${i}`}
              className="flex items-center gap-3 rounded-xl border-2 border-dashed border-border px-3 py-2 text-muted-foreground"
            >
              <UserPlus className="size-5" aria-hidden="true" />
              <span className="text-sm">Waiting for a friend to join…</span>
            </li>
          ))}
        </ul>
      </section>

      {isHost ? (
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            className="h-14 text-lg font-bold"
            disabled={room.players.length < 2}
            onClick={onStart}
          >
            Start game
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {room.players.length < 2
              ? 'You need at least 2 players to start.'
              : 'Everyone ready? Start whenever you like — up to 4 players.'}
          </p>
          <p className="text-center text-xs text-muted-foreground text-pretty">
            Keep this tab open — you are hosting the room.
          </p>
        </div>
      ) : (
        <p className="rounded-2xl bg-card p-4 text-center font-semibold" aria-live="polite">
          {"You're in! Waiting for the host to start the game…"}
        </p>
      )}

      <HowToPlay />
    </main>
  )
}
