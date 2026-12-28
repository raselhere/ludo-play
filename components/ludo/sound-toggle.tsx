'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSoundMuted } from '@/hooks/use-sound'

export function SoundToggle() {
  const { muted, toggle } = useSoundMuted()
  return (
    <Button
      variant="outline"
      size="icon-lg"
      onClick={toggle}
      aria-pressed={!muted}
      aria-label={muted ? 'Turn sound effects on' : 'Turn sound effects off'}
      title={muted ? 'Sound effects off' : 'Sound effects on'}
    >
      {muted ? <VolumeX /> : <Volume2 />}
    </Button>
  )
}
