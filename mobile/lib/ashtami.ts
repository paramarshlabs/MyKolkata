import { api } from './api'

/*
 * Find your Ashtami date, on the phone: the native twin of
 * frontend/components/ashtami-date/api.ts plus the constants from
 * frontend/lib/ashtami-date/config.ts. The server keeps every rule (deck,
 * first move, expiry, limits); what lives here is what the screens need to
 * ask and to show.
 */

/* ------------------------------------------------------- the constants -- */

export const LIMITS = {
  photosMin: 1,
  photosMax: 3,
  photoUploadEdge: 1600,
  photoUploadQuality: 0.86,
  vibesMin: 3,
  vibesMax: 5,
  promptMax: 140,
  messageMax: 500,
  noteMax: 500,
} as const

export const GENDERS = [
  { id: 'woman', label: 'woman' },
  { id: 'man', label: 'man' },
  { id: 'nonbinary', label: 'non-binary' },
] as const
export type Gender = (typeof GENDERS)[number]['id']

export const SHOW_ME = [
  { id: 'women', label: 'women' },
  { id: 'men', label: 'men' },
  { id: 'everyone', label: 'everyone' },
] as const
export type ShowMe = (typeof SHOW_ME)[number]['id']

export const NIGHTS = ['saptami', 'ashtami', 'navami', 'dashami'] as const
export type Night = (typeof NIGHTS)[number]

export const ZONES = [
  { id: 'north', label: 'north kolkata' },
  { id: 'central', label: 'central' },
  { id: 'south', label: 'south kolkata' },
  { id: 'jadavpur', label: 'jadavpur and garia' },
  { id: 'behala', label: 'behala' },
  { id: 'salt_lake', label: 'salt lake' },
  { id: 'new_town', label: 'new town' },
  { id: 'dum_dum', label: 'dum dum and lake town' },
  { id: 'howrah', label: 'howrah' },
] as const
export type ZoneId = (typeof ZONES)[number]['id']

export const VIBES = [
  { id: 'pandal_hopper', label: 'pandal hopper' },
  { id: 'bhog_first', label: 'bhog first' },
  { id: 'adda', label: 'adda' },
  { id: 'photo_walk', label: 'photo walk' },
  { id: 'dhaak', label: 'dhaak' },
  { id: 'dhunuchi', label: 'dhunuchi dance' },
  { id: 'anjali', label: 'anjali' },
  { id: 'after_midnight', label: 'after midnight' },
  { id: 'bhor', label: 'at dawn' },
  { id: 'themes', label: 'theme pandals' },
  { id: 'bonedi', label: 'bonedi bari' },
  { id: 'roll', label: 'roll, then phuchka' },
] as const
export type VibeId = (typeof VIBES)[number]['id']

export const PROMPTS = [
  { id: 'my_ashtami', text: 'my ashtami is…' },
  { id: 'queue_for', text: 'i will 100% queue for…' },
  { id: 'eat_first', text: 'the first thing i’m eating is…' },
  { id: 'pandal_of_the_year', text: 'my pandal of the year is…' },
  { id: 'find_me', text: 'you’ll find me…' },
  { id: 'pujo_rule', text: 'my one pujo rule…' },
] as const
export type PromptId = (typeof PROMPTS)[number]['id']

export const SOCIALS = [
  { id: 'instagram', label: 'instagram' },
  { id: 'snapchat', label: 'snapchat' },
] as const
export type SocialKind = (typeof SOCIALS)[number]['id']

export const REPORT_REASONS = [
  { id: 'fake', label: 'fake profile' },
  { id: 'underage', label: 'looks under 18' },
  { id: 'harassment', label: 'rude or harassing' },
  { id: 'unsafe', label: 'made me feel unsafe' },
  { id: 'photos', label: 'inappropriate photos' },
  { id: 'other', label: 'something else' },
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]['id']

/* A Pujo Personality result on the phone fills in step 4: the night and the
   vibes each archetype would pick. Only ever a starting point. */
export const ARCHETYPE_HINTS: Record<string, { night: Night; vibes: VibeId[] }> = {
  night_owl: { night: 'navami', vibes: ['after_midnight', 'pandal_hopper', 'roll'] },
  pandal_hunter: { night: 'ashtami', vibes: ['pandal_hopper', 'themes', 'photo_walk'] },
  para_kid: { night: 'ashtami', vibes: ['anjali', 'dhaak', 'bhog_first'] },
  pujo_romantic: { night: 'navami', vibes: ['photo_walk', 'bonedi', 'adda'] },
  pet_pujari: { night: 'ashtami', vibes: ['bhog_first', 'roll', 'adda'] },
  art_kid: { night: 'saptami', vibes: ['themes', 'photo_walk', 'bonedi'] },
  addabaaz: { night: 'navami', vibes: ['adda', 'after_midnight', 'roll'] },
  dhunuchi: { night: 'ashtami', vibes: ['dhunuchi', 'dhaak', 'photo_walk'] },
  shiuli: { night: 'ashtami', vibes: ['bhor', 'anjali', 'bonedi'] },
}

/* ----------------------------------------------------------- the shapes -- */

export type OwnPhoto = { id: string; url: string | null; position: number }

export type OwnProfile = {
  step: number
  complete: boolean
  birthDate: string
  age: number | null
  firstName: string | null
  gender: Gender | null
  showMe: ShowMe | null
  night: Night | null
  zone: ZoneId | null
  vibes: VibeId[]
  promptId: PromptId | null
  promptAnswer: string | null
  socialKind: SocialKind | null
  socialHandle: string | null
  archetype: string | null
  photos: OwnPhoto[]
  hidden: boolean
}

export type PublicCard = {
  id: string
  firstName: string
  age: number
  area: string
  night: Night
  plan: string
  prompt: { text: string; answer: string }
  vibes: string[]
  reason: string
  archetype: string | null
  photos: string[]
  pick: boolean
  shiuliFromThem: boolean
}

export type Social = { kind: SocialKind; handle: string }

export type MatchPlan = { night: Night; pandal: string; area: string; note: string; time: string; zone: ZoneId; areaLabel: string }

export type MatchView = {
  id: string
  createdAt: string
  them: { id: string; firstName: string; age: number | null; area: string; photo: string | null; archetype: string | null }
  plan: MatchPlan
  status: 'waiting' | 'open'
  expiresAt: string | null
  firstMove: 'you' | 'them' | 'either'
  canWrite: boolean
  writeBlocked: 'their-move' | 'expired' | 'closed' | null
  canExtend: boolean
  handles: { mine: Social | null; theirs: Social | null; locked: boolean }
  lastMessage: { mine: boolean; body: string; sentAt: string } | null
  unread: boolean
  shareToken: string
}

export type Deck = { cards: PublicCard[]; closed: boolean; paused?: boolean; shiuliLeft: number }
export type SwipeAnswer = { match: MatchView | null; created: boolean; shiuliLeft: number }
export type ChatMessage = { id: string; mine: boolean; body: string; sentAt: string; expiresAt: string }

/* -------------------------------------------------------------- the api -- */

export const ashtami = {
  me: () => api<{ profile: OwnProfile | null }>('/ashtami-date/me'),
  saveStep: (step: number, fields: Record<string, unknown> = {}) =>
    api<{ profile: OwnProfile }>('/ashtami-date/me', { method: 'PUT', body: JSON.stringify({ step, ...fields }) }),
  deleteProfile: () => api<Record<string, never>>('/ashtami-date/me', { method: 'DELETE' }),
  addPhoto: (asset: { uri: string; width: number; height: number }) => {
    const form = new FormData()
    /* React Native's fetch turns {uri,name,type} into a multipart file part */
    form.append('photo', { uri: asset.uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob)
    return api<{ photo: OwnPhoto }>('/ashtami-date/photos', { method: 'POST', body: form })
  },
  removePhoto: (id: string) => api<Record<string, never>>(`/ashtami-date/photos/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deck: () => api<Deck>('/ashtami-date/deck'),
  swipe: (targetId: string, liked: boolean, shiuli = false) =>
    api<SwipeAnswer>('/ashtami-date/swipes', { method: 'POST', body: JSON.stringify({ targetId, liked, shiuli }) }),
  matches: () => api<{ matches: MatchView[] }>('/ashtami-date/matches'),
  chat: (matchId: string) => api<{ match: MatchView; messages: ChatMessage[] }>(`/ashtami-date/matches/${encodeURIComponent(matchId)}/messages`),
  write: (matchId: string, body: string) =>
    api<{ message: ChatMessage; match: MatchView | null }>(`/ashtami-date/matches/${encodeURIComponent(matchId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
  extend: (matchId: string) => api<{ match: MatchView | null }>(`/ashtami-date/matches/${encodeURIComponent(matchId)}/extend`, { method: 'POST' }),
  unmatch: (matchId: string) => api<Record<string, never>>(`/ashtami-date/matches/${encodeURIComponent(matchId)}`, { method: 'DELETE' }),
  block: (profileId: string) => api<Record<string, never>>('/ashtami-date/blocks', { method: 'POST', body: JSON.stringify({ profileId }) }),
  report: (profileId: string, reason: string, note: string, matchId?: string) =>
    api<{ message: string }>('/ashtami-date/reports', { method: 'POST', body: JSON.stringify({ profileId, reason, note, matchId }) }),
}
