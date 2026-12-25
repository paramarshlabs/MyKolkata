import 'server-only'
import { ashtamiDate } from '@/lib/ashtami-date/server'
import { prisma } from '@/lib/db/prisma'
import { purgePhoto } from '@/lib/profile/photoStore'
import { admin, adminReady } from '@/lib/supabase/admin'
import type { EraseSteps } from './erase'

export const eraseSteps = (): EraseSteps | null => adminReady() ? {
  async datingProfile(userId) {
    const res = await ashtamiDate.deleteMe(userId)
    if (!res.ok) throw new Error(`Dating profile not deleted (${res.status})`)
  },
  async stories(userId) { await prisma.story.deleteMany({ where: { authorId: userId } }) },
  async pinReports(userId) { await prisma.pujoPinReport.deleteMany({ where: { userId } }) },
  async placeInteractions(userId) { await prisma.placeInteraction.deleteMany({ where: { userId } }) },
  profilePhoto: purgePhoto,
  async account(userId) {
    const { error } = await admin().auth.admin.deleteUser(userId)
    if (error) throw error
  },
} : null
