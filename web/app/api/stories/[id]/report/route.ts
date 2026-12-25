import { currentUserId } from '@/lib/auth'
import { storyHandlers } from '@/lib/stories/repository'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }

/* someone else’s story, put in front of a person to review */
export async function POST(_request: Request, context: Context) {
  const { id } = await context.params
  return storyHandlers.REPORT(await currentUserId(), id)
}
