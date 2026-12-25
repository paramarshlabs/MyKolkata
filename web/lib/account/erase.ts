/*
 * Deleting an account: everything kept under the person's id, then the sign-in
 * itself. The account goes last, so a failure part-way leaves them able to sign
 * in and try again. Blocks and reports stay (see /privacy), so deleting an
 * account is not a way out of one.
 */

export type EraseSteps = {
  datingProfile(userId: string): Promise<void>
  stories(userId: string): Promise<void>
  pinReports(userId: string): Promise<void>
  placeInteractions(userId: string): Promise<void>
  profilePhoto(userId: string): Promise<void>
  account(userId: string): Promise<void>
}

const ORDER = ['datingProfile', 'stories', 'pinReports', 'placeInteractions', 'profilePhoto', 'account'] as const

/* `steps` is null on a server without the admin key, which can't finish the job and so starts nothing */
export async function eraseAccount(userId: string | null, steps: EraseSteps | null): Promise<Response> {
  const say = (message: string, status: number) => Response.json({ error: message }, { status })
  if (!userId) return say('Sign in first.', 401)
  if (!steps) return say('Account deletion isn’t switched on here yet. Write to us and we’ll do it.', 503)
  try {
    for (const step of ORDER) await steps[step](userId)
    return new Response(null, { status: 204 })
  } catch (err) {
    console.error('[account] delete failed', err)
    return say('Your account wasn’t fully deleted. Try again.', 500)
  }
}
