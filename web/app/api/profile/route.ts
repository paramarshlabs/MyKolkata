import { eraseAccount } from '@/lib/account/erase'
import { eraseSteps } from '@/lib/account/server'
import { currentUserId } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/* delete your account and everything kept under it */
export async function DELETE() {
  return eraseAccount(await currentUserId(), eraseSteps())
}
