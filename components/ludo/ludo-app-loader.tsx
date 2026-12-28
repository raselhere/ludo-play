'use client'

import dynamic from 'next/dynamic'

const LudoApp = dynamic(() => import('./ludo-app').then((m) => m.LudoApp), {
  ssr: false,
  loading: () => (
    <main className="flex min-h-dvh items-center justify-center">
      <p className="font-display text-3xl font-bold">
        Ludo <span className="text-primary">Night</span>
      </p>
    </main>
  ),
})

export function LudoAppLoader({ initialCode }: { initialCode?: string }) {
  return <LudoApp initialCode={initialCode} />
}
