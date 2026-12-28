'use client'

import { Hash } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useLocalGame } from '@/hooks/use-local-game'
import { useOnlineRoom } from '@/hooks/use-online-room'
import { useAudioUnlock } from '@/hooks/use-sound'
import { safeLocalStorage } from '@/lib/safe-storage'
import { GameView } from './game-view'
import { HomeScreen } from './home-screen'
import { LocalSetup } from './local-setup'
import { Lobby, inviteLink } from './lobby'

const NAME_KEY = 'ludo-player-name'

export function LudoApp({ initialCode }: { initialCode?: string }) {
  const online = useOnlineRoom()
  const local = useLocalGame()
  useAudioUnlock()
  const [screen, setScreen] = useState<'home' | 'local-setup'>('home')
  const [name, setName] = useState(() => safeLocalStorage.get(NAME_KEY) ?? '')
  const [inviteCode, setInviteCode] = useState(initialCode)

  const updateName = (value: string) => {
    setName(value)
    safeLocalStorage.set(NAME_KEY, value)
  }

  const roomCode = online.room?.code
  useEffect(() => {
    const url = new URL(window.location.href)
    if (roomCode) url.searchParams.set('room', roomCode)
    else if (!inviteCode) url.searchParams.delete('room')
    window.history.replaceState(null, '', url)
  }, [roomCode, inviteCode])

  const playerName = name.trim() || 'Player'

  const leaveOnline = useCallback(() => {
    online.leave()
    setInviteCode(undefined)
  }, [online])

  /* ---------- Local game ---------- */
  if (local.game) {
    return (
      <GameView
        game={local.game}
        controlledColors={local.game.players.map((p) => p.color)}
        onAction={local.dispatch}
        onLeave={local.exit}
        onPlayAgain={local.restart}
        isLocal
      />
    )
  }

  /* ---------- Online room ---------- */
  if ((online.status === 'host' || online.status === 'guest') && online.room) {
    const room = online.room
    if (!room.game) {
      return (
        <Lobby
          room={room}
          myId={online.myId}
          isHost={online.isHost}
          onStart={online.startGame}
          onKick={online.kick}
          onLeave={leaveOnline}
        />
      )
    }
    const me = room.game.players.find((p) => p.id === online.myId)
    return (
      <GameView
        game={room.game}
        controlledColors={me ? [me.color] : []}
        onAction={online.dispatch}
        onLeave={leaveOnline}
        seatMeta={(id) => {
          const p = room.players.find((pl) => pl.id === id)
          return { isYou: id === online.myId, isHost: p?.isHost, offline: p ? !p.connected : true }
        }}
        onPlayAgain={online.isHost ? online.backToLobby : undefined}
        playAgainLabel="Back to lobby"
        waitingForHostMessage="Waiting for the host to start a new round…"
        topBar={
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(inviteLink(room.code))
                toast.success('Invite link copied')
              } catch {
                toast.error('Could not copy the link')
              }
            }}
            className="hidden items-center gap-1 rounded-lg bg-card px-3 py-1.5 font-mono text-sm font-bold tracking-widest sm:flex"
            aria-label={`Room code ${room.code}. Copy invite link`}
          >
            <Hash className="size-4 text-primary" aria-hidden="true" />
            {room.code}
          </button>
        }
      />
    )
  }

  if (screen === 'local-setup') {
    return <LocalSetup defaultName={name.trim()} onStart={local.start} onBack={() => setScreen('home')} />
  }

  return (
    <HomeScreen
      name={name}
      onNameChange={updateName}
      initialCode={inviteCode}
      busy={online.status === 'creating' ? 'creating' : online.status === 'joining' ? 'joining' : null}
      error={online.error}
      onCreate={() => online.createRoom(playerName)}
      onJoin={(code) => online.joinRoom(code, playerName)}
      onLocal={() => {
        online.clearError()
        setScreen('local-setup')
      }}
    />
  )
}
