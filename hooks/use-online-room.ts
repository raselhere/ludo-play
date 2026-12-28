'use client'

import type { DataConnection, Peer as PeerInstance, PeerError } from 'peerjs'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  type GameAction,
  type GameState,
  applyAction,
  createGame,
  currentPlayer,
} from '@/lib/ludo/engine'
import { useAutoPlay } from './use-auto-play'
import { safeSessionStorage } from '@/lib/safe-storage'

export interface RoomPlayer {
  id: string
  name: string
  connected: boolean
  isHost: boolean
}

export interface RoomState {
  code: string
  hostId: string
  players: RoomPlayer[]
  game: GameState | null
}

type GuestMessage =
  | { type: 'hello'; id: string; name: string }
  | { type: 'action'; action: GameAction }

type HostMessage = { type: 'state'; room: RoomState } | { type: 'rejected'; reason: string }

export type OnlineStatus = 'idle' | 'creating' | 'joining' | 'host' | 'guest'

const PEER_PREFIX = 'ludo-arena-room-'
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 6
export const MAX_PLAYERS = 4

function generateCode() {
  const bytes = new Uint32Array(CODE_LENGTH)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export function normalizeCode(raw: string) {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH)
}

function getClientId() {
  const key = 'ludo-client-id'
  let id = safeSessionStorage.get(key)
  if (!id) {
    id = crypto.randomUUID()
    safeSessionStorage.set(key, id)
  }
  return id
}

function friendlyPeerError(err: PeerError<string>) {
  switch (err.type) {
    case 'peer-unavailable':
      return 'Room not found. Double-check the code — the host may have closed the room.'
    case 'browser-incompatible':
      return 'Your browser does not support online play. Try the latest Chrome, Safari, or Firefox.'
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return 'Could not reach the game server. Check your internet connection and try again.'
    default:
      return 'Something went wrong with the connection. Please try again.'
  }
}

async function openPeer(id?: string): Promise<PeerInstance> {
  const { default: Peer } = await import('peerjs')
  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 })
    const onOpen = () => {
      peer.off('error', onError)
      resolve(peer)
    }
    const onError = (err: PeerError<string>) => {
      peer.off('open', onOpen)
      peer.destroy()
      reject(err)
    }
    peer.once('open', onOpen)
    peer.once('error', onError)
  })
}

export function useOnlineRoom() {
  const [status, setStatus] = useState<OnlineStatus>('idle')
  const [room, setRoom] = useState<RoomState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [myId, setMyId] = useState<string | null>(null)

  const peerRef = useRef<PeerInstance | null>(null)
  const roomRef = useRef<RoomState | null>(null)
  const hostConnsRef = useRef(new Map<string, DataConnection>())
  const guestConnRef = useRef<DataConnection | null>(null)
  const leavingRef = useRef(false)

  const teardown = useCallback(() => {
    leavingRef.current = true
    hostConnsRef.current.forEach((c) => c.close())
    hostConnsRef.current.clear()
    guestConnRef.current?.close()
    guestConnRef.current = null
    peerRef.current?.destroy()
    peerRef.current = null
    roomRef.current = null
    setRoom(null)
    setStatus('idle')
  }, [])

  useEffect(() => () => peerRef.current?.destroy(), [])

  /* ---------------- Host ---------------- */

  const commit = useCallback((next: RoomState) => {
    roomRef.current = next
    setRoom(next)
    const message: HostMessage = { type: 'state', room: next }
    hostConnsRef.current.forEach((conn) => {
      if (conn.open) conn.send(message)
    })
  }, [])

  const applyGameAction = useCallback(
    (action: GameAction, actorId?: string) => {
      const current = roomRef.current
      if (!current?.game) return
      if (actorId && currentPlayer(current.game).id !== actorId) return
      const nextGame = applyAction(current.game, action)
      if (nextGame !== current.game) commit({ ...current, game: nextGame })
    },
    [commit],
  )

  const handleConnection = useCallback(
    (conn: DataConnection) => {
      let playerId: string | null = null

      const reject = (reason: string) => {
        conn.send({ type: 'rejected', reason } satisfies HostMessage)
        setTimeout(() => conn.close(), 600)
      }

      conn.on('data', (raw) => {
        const msg = raw as GuestMessage
        const current = roomRef.current
        if (!current || !msg || typeof msg !== 'object') return

        if (msg.type === 'hello') {
          const id = String(msg.id).slice(0, 64)
          const name = String(msg.name ?? '').trim().slice(0, 16) || 'Player'
          const existing = current.players.find((p) => p.id === id)
          if (existing) {
            playerId = id
            hostConnsRef.current.get(id)?.close()
            hostConnsRef.current.set(id, conn)
            commit({
              ...current,
              players: current.players.map((p) => (p.id === id ? { ...p, connected: true } : p)),
            })
            return
          }
          if (current.game) return reject('This game has already started. Ask the host to start a new round.')
          if (current.players.length >= MAX_PLAYERS) return reject('This room is full (4 players max).')
          playerId = id
          hostConnsRef.current.set(id, conn)
          commit({
            ...current,
            players: [...current.players, { id, name, connected: true, isHost: false }],
          })
          return
        }

        if (msg.type === 'action' && playerId) {
          applyGameAction(msg.action, playerId)
        }
      })

      conn.on('close', () => {
        const current = roomRef.current
        if (!playerId || !current) return
        if (hostConnsRef.current.get(playerId) !== conn) return
        hostConnsRef.current.delete(playerId)
        const id = playerId
        commit({
          ...current,
          players: current.game
            ? current.players.map((p) => (p.id === id ? { ...p, connected: false } : p))
            : current.players.filter((p) => p.id !== id),
        })
      })
    },
    [applyGameAction, commit],
  )

  const createRoom = useCallback(
    async (name: string) => {
      setError(null)
      setStatus('creating')
      leavingRef.current = false
      try {
        let peer: PeerInstance | null = null
        let code = ''
        for (let attempt = 0; attempt < 6 && !peer; attempt++) {
          code = generateCode()
          try {
            peer = await openPeer(PEER_PREFIX + code)
          } catch (err) {
            // The code is already used by another online room — try a fresh one.
            if ((err as PeerError<string>).type !== 'unavailable-id') throw err
          }
        }
        if (!peer) throw new Error('Could not create a unique room code.')

        peerRef.current = peer
        peer.on('connection', handleConnection)
        peer.on('disconnected', () => {
          if (!leavingRef.current && !peer.destroyed) peer.reconnect()
        })

        const hostId = getClientId()
        setMyId(hostId)
        commit({
          code,
          hostId,
          players: [{ id: hostId, name: name.trim().slice(0, 16) || 'Host', connected: true, isHost: true }],
          game: null,
        })
        setStatus('host')
      } catch (err) {
        setStatus('idle')
        setError(
          err && typeof err === 'object' && 'type' in err
            ? friendlyPeerError(err as PeerError<string>)
            : 'Could not create a room. Please try again.',
        )
      }
    },
    [commit, handleConnection],
  )

  const startGame = useCallback(() => {
    const current = roomRef.current
    if (!current || current.players.length < 2) return
    commit({
      ...current,
      game: createGame(current.players.map((p) => ({ id: p.id, name: p.name }))),
    })
  }, [commit])

  const backToLobby = useCallback(() => {
    const current = roomRef.current
    if (!current) return
    commit({ ...current, game: null, players: current.players.filter((p) => p.connected) })
  }, [commit])

  const kick = useCallback(
    (id: string) => {
      const current = roomRef.current
      if (!current || current.game || id === current.hostId) return
      const conn = hostConnsRef.current.get(id)
      hostConnsRef.current.delete(id)
      if (conn) {
        conn.send({ type: 'rejected', reason: 'The host removed you from the room.' } satisfies HostMessage)
        setTimeout(() => conn.close(), 400)
      }
      commit({ ...current, players: current.players.filter((p) => p.id !== id) })
    },
    [commit],
  )

  /* ---------------- Guest ---------------- */

  const joinRoom = useCallback(
    async (rawCode: string, name: string) => {
      const code = normalizeCode(rawCode)
      if (code.length !== CODE_LENGTH) {
        setError(`Room codes are ${CODE_LENGTH} characters long.`)
        return
      }
      setError(null)
      setStatus('joining')
      leavingRef.current = false

      try {
        const peer = await openPeer()
        peerRef.current = peer
        const clientId = getClientId()
        setMyId(clientId)

        const fail = (message: string) => {
          if (leavingRef.current) return
          teardown()
          setError(message)
        }

        const timeout = setTimeout(
          () => fail('Could not connect to the room. Check the code and try again.'),
          15000,
        )

        peer.on('error', (err) => {
          clearTimeout(timeout)
          fail(friendlyPeerError(err))
        })

        const conn = peer.connect(PEER_PREFIX + code, { reliable: true })
        guestConnRef.current = conn

        conn.on('open', () => {
          clearTimeout(timeout)
          conn.send({ type: 'hello', id: clientId, name } satisfies GuestMessage)
        })
        conn.on('data', (raw) => {
          const msg = raw as HostMessage
          if (msg.type === 'state') {
            setRoom(msg.room)
            setStatus('guest')
          } else if (msg.type === 'rejected') {
            fail(msg.reason)
          }
        })
        conn.on('close', () => fail('The host has closed the room.'))
      } catch (err) {
        teardown()
        setError(
          err && typeof err === 'object' && 'type' in err
            ? friendlyPeerError(err as PeerError<string>)
            : 'Could not join the room. Please try again.',
        )
      }
    },
    [teardown],
  )

  /* ---------------- Shared ---------------- */

  const dispatch = useCallback(
    (action: GameAction) => {
      if (status === 'host' && myId) applyGameAction(action, myId)
      else if (status === 'guest' && guestConnRef.current?.open) {
        guestConnRef.current.send({ type: 'action', action } satisfies GuestMessage)
      }
    },
    [applyGameAction, myId, status],
  )

  const leave = useCallback(() => {
    teardown()
    setError(null)
  }, [teardown])

  const disconnectedIds = useMemo(
    () => (room?.players ?? []).filter((p) => !p.connected).map((p) => p.id),
    [room?.players],
  )

  const autoDispatch = useCallback((action: GameAction) => applyGameAction(action), [applyGameAction])
  useAutoPlay(room?.game ?? null, autoDispatch, disconnectedIds, status === 'host')

  useEffect(() => {
    if (status !== 'host') return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  return {
    status,
    room,
    error,
    myId,
    isHost: status === 'host',
    createRoom,
    joinRoom,
    startGame,
    backToLobby,
    kick,
    dispatch,
    leave,
    clearError: () => setError(null),
  }
}
