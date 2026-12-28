import { ChevronDown, Star } from 'lucide-react'

const RULES = [
  'Roll a 6 to bring a token out of your base.',
  'Move tokens clockwise around the board and up your coloured lane to the centre.',
  'Rolling a 6 gives you another roll — but three 6s in a row skips your turn.',
  'Land on an opponent to send them back to base and earn a bonus roll.',
  'Squares with a star are safe — nobody can be captured there.',
  'You need the exact number to reach home. First to get all 4 tokens home wins!',
]

export function HowToPlay() {
  return (
    <details className="group rounded-2xl bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 font-display font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        How to play
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul className="flex flex-col gap-2 px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
        {RULES.map((rule) => (
          <li key={rule} className="flex gap-2">
            <Star className="mt-1 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
