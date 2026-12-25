import 'server-only'
import { prisma } from '@/lib/db/prisma'
import { createStoryHandlers, type StoryRepository } from './stories'

/* The Prisma side of the story wall, shared by /api/stories, /api/stories/[id]
   and /home, which shows the day's newest titles. */
export const storyRepository: StoryRepository = {
  listActive: (now, take) => prisma.story.findMany({
    where: { expiresAt: { gt: now } },
    orderBy: { createdAt: 'desc' },
    take,
  }),
  create: (data) => prisma.story.create({ data }),
  recentByAuthor: (authorId, since) => prisma.story.findMany({
    where: { authorId, createdAt: { gt: since } },
    select: { title: true, story: true, createdAt: true },
  }),
  /* the owner and expiry checks sit in the same statement as the write, so there is no race */
  async updateOwn(id, authorId, now, data) {
    const { count } = await prisma.story.updateMany({ where: { id, authorId, expiresAt: { gt: now } }, data })
    return count ? prisma.story.findUnique({ where: { id } }) : null
  },
  async deleteOwn(id, authorId) {
    const { count } = await prisma.story.deleteMany({ where: { id, authorId } })
    return count > 0
  },
  findActive: (id, now) => prisma.story.findFirst({ where: { id, expiresAt: { gt: now } } }),
  /* blocks and reports are one list with Ashtami date's: a person blocked is blocked everywhere */
  async blockedBy(userId) {
    const rows = await prisma.dateBlock.findMany({ where: { blockerUserId: userId }, select: { blockedUserId: true } })
    return rows.map((r) => r.blockedUserId)
  },
  async block(blockerUserId, blockedUserId) {
    await prisma.dateBlock.createMany({ data: [{ blockerUserId, blockedUserId }], skipDuplicates: true })
  },
  async report(reporterUserId, story, now) {
    await prisma.dateReport.create({
      data: {
        reporterUserId,
        reportedUserId: story.authorId ?? '',
        reason: 'story',
        evidence: { storyId: story.id, title: story.title, story: story.story, link: story.externalUrl },
        createdAt: now,
      },
    })
  },
}

export const storyHandlers = createStoryHandlers(storyRepository)
