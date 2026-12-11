import { serveCard } from '@/lib/cards/service'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  return serveCard(request, (await context.params).slug, true)
}
