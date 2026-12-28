import { LudoAppLoader } from '@/components/ludo/ludo-app-loader'

export default async function Page({ searchParams }: { searchParams: Promise<{ room?: string | string[] }> }) {
  const { room } = await searchParams
  const raw = Array.isArray(room) ? room[0] : room
  const initialCode = raw
    ?.toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)

  return <LudoAppLoader initialCode={initialCode || undefined} />
}
