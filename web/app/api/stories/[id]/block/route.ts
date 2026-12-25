import { currentUserId } from '@/lib/auth'
import { storyHandlers } from '@/lib/stories/repository'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }

/* stop seeing this story’s writer */
export async function POST(_request: Request, context: Context) {
  const { id } = await context.params
  return storyHandlers.BLOCK(await currentUserId(), id)
}
