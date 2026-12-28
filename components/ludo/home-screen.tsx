'use client'

import { ArrowRight, Loader2, MonitorSmartphone, PartyPopper, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CODE_LENGTH, normalizeCode } from '@/hooks/use-online-room'
import { Board } from './board'
import { HowToPlay } from './how-to-play'

const DEMO_TOKENS = {
  red: [5, 22, -1, -1],
  green: [9, -1, 53, -1],
  yellow: [-1, 30, -1, 56],
  blue: [44, -1, -1, 2],
}

interface HomeScreenProps {
  name: string
  onNameChange: (name: string) => void
  initialCode?: string
  busy: 'creating' | 'joining' | null
  error: string | null
  onCreate: () => void
  onJoin: (code: string) => void
  onLocal: () => void
}

export function HomeScreen({ name, onNameChange, initialCode, busy, error, onCreate, onJoin, onLocal }: HomeScreenProps) {
  const [code, setCode] = useState(initialCode ?? '')
  const invited = !!initialCode
  const codeReady = code.length === CODE_LENGTH

  const submitJoin = (e: React.FormEvent) => {
    e.preventDefault()
    if (codeReady && !busy) onJoin(code)
  }

  const nameField = (
    <div className="flex flex-col gap-2">
      <label htmlFor="player-name" className="text-sm font-semibold">
        Your name
      </label>
      <input
        id="player-name"
        value={name}
        onChange={(e) => onNameChange(e.target.value.slice(0, 16))}
        placeholder="e.g. Priya"
        autoComplete="nickname"
        maxLength={16}
        className="h-12 rounded-xl border-2 border-input bg-background px-4 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring"
      />
    </div>
  )

  const codeField = (
    <div className="flex flex-col gap-2">
      <label htmlFor="room-code" className="text-sm font-semibold">
        Room code
      </label>
      <div className="flex flex-col gap-2">
        <input
          id="room-code"
          value={code}
          onChange={(e) => setCode(normalizeCode(e.target.value))}
          placeholder="ABC123"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={CODE_LENGTH}
          className="h-12 w-full min-w-0 rounded-xl border-2 border-input bg-background px-4 font-mono text-xl font-bold uppercase tracking-[0.3em] outline-none transition-colors placeholder:font-normal placeholder:tracking-[0.2em] placeholder:text-muted-foreground/60 focus-visible:border-ring"
        />
        <Button type="submit" size="lg" className="h-12 px-5 text-base font-bold" disabled={!codeReady || !!busy}>
          {busy === 'joining' ? <Loader2 className="animate-spin" data-icon="inline-start" /> : null}
          {busy === 'joining' ? 'Joining…' : 'Join game'}
          {busy !== 'joining' && <ArrowRight data-icon="inline-end" />}
        </Button>
      </div>
    </div>
  )

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:px-8">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="font-display text-5xl font-bold tracking-tight text-balance sm:text-6xl">
            Ludo <span className="text-primary">Night</span>
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground text-pretty">
            The classic board game, online with friends. Share a room code, roll the dice, and race your tokens home.
            No sign-up needed.
          </p>
        </header>

        {error && (
          <p role="alert" className="rounded-xl border-2 border-destructive/60 bg-destructive/10 px-4 py-3 text-sm font-semibold leading-relaxed">
            {error}
          </p>
        )}

        {invited ? (
          <form onSubmit={submitJoin} className="animate-pop-in flex flex-col gap-4 rounded-3xl bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <PartyPopper className="size-6 text-primary" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold">{"You've been invited to a game!"}</h2>
            </div>
            {nameField}
            {codeField}
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="rounded-3xl bg-card p-5 sm:p-6">{nameField}</div>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="flex flex-col justify-between gap-4 rounded-3xl bg-card p-5" aria-labelledby="create-heading">
                <div>
                  <h2 id="create-heading" className="font-display text-xl font-semibold">
                    Host a game
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Get a unique room code and invite up to 3 friends.
                  </p>
                </div>
                <Button size="lg" className="h-12 text-base font-bold" onClick={onCreate} disabled={!!busy}>
                  {busy === 'creating' ? (
                    <Loader2 className="animate-spin" data-icon="inline-start" />
                  ) : (
                    <Plus data-icon="inline-start" />
                  )}
                  {busy === 'creating' ? 'Creating room…' : 'Create room'}
                </Button>
              </section>

              <form onSubmit={submitJoin} className="flex flex-col justify-between gap-4 rounded-3xl bg-card p-5" aria-labelledby="join-heading">
                <h2 id="join-heading" className="font-display text-xl font-semibold">
                  Join a friend
                </h2>
                {codeField}
              </form>
            </div>

            <button
              type="button"
              onClick={onLocal}
              className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-border p-5 text-left transition-colors hover:border-primary hover:bg-card focus-visible:border-ring focus-visible:outline-none"
            >
              <MonitorSmartphone className="size-8 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex-1">
                <span className="block font-display text-lg font-semibold">Play on this device</span>
                <span className="block text-sm leading-relaxed text-muted-foreground">
                  Pass and play with people next to you, or take on the computer.
                </span>
              </span>
              <ArrowRight className="size-5 text-muted-foreground" aria-hidden="true" />
            </button>
          </div>
        )}

        {invited && (
          <Button variant="link" className="self-start px-0" onClick={onLocal}>
            Or play on this device instead
          </Button>
        )}

        <HowToPlay />
      </div>

      <div className="mx-auto hidden w-full max-w-lg rotate-2 lg:block" aria-hidden="true">
        <Board tokens={DEMO_TOKENS} activeColors={['red', 'green', 'yellow', 'blue']} />
      </div>
    </main>
  )
}
