'use client'

import { useEffect, useState } from 'react'
import { type Color, COLOR_ORDER, YARD } from '@/lib/ludo/engine'

type Tokens = Record<Color, number[]>

function stepToward(current: Tokens, target: Tokens): Tokens {
  const forwardPending = COLOR_ORDER.some((color) =>
    current[color].some((p, i) => target[color][i] > p),
  )
  const next = {} as Tokens
  for (const color of COLOR_ORDER) {
    next[color] = current[color].map((p, i) => {
      const t = target[color][i]
      if (p === t) return p
      if (t > p) return p === YARD ? 0 : p + 1
      // Captured tokens wait until the attacker finishes walking.
      return forwardPending ? p : t
    })
  }
  return next
}

function sameTokens(a: Tokens, b: Tokens) {
  return COLOR_ORDER.every((c) => a[c].every((p, i) => p === b[c][i]))
}

/** Walks tokens one square at a time toward their real positions. */
export function useDisplayedTokens(tokens: Tokens): Tokens {
  const [display, setDisplay] = useState(tokens)

  useEffect(() => {
    const id = setInterval(() => {
      setDisplay((prev) => {
        if (sameTokens(prev, tokens)) {
          clearInterval(id)
          return prev
        }
        return stepToward(prev, tokens)
      })
    }, 130)
    return () => clearInterval(id)
  }, [tokens])

  return display
}
