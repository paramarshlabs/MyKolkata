import type { ImageContentPosition } from 'expo-image'
import type { ArchetypeId } from '../../lib/personality/types'

/*
 * The photographs behind each archetype: frontend/components/pujo-personality/resultScenes.ts,
 * with the web's public/personality-story/ files bundled under assets/personality/
 * (the AVIFs re-encoded as JPEG, which Metro bundles by default). CREDITS.md travels with them.
 */

type Photo = { image: number; alt: string; position?: ImageContentPosition }

export const PHOTOS = {
  lane: { image: require('../../assets/personality/night-lane.jpg'), alt: 'A quiet Kolkata lane lit for Durga Puja after dark', position: { left: '50%', top: '42%' } as ImageContentPosition },
  pandal: { image: require('../../assets/personality/pandal-hunter.jpg'), alt: 'An illuminated festival entrance on a city street' },
  tea: { image: require('../../assets/personality/para-kid.jpg'), alt: 'Two hands holding clay cups of tea together' },
  river: { image: require('../../assets/personality/hooghly-river.jpg'), alt: 'People beside the Hooghly in the evening' },
  food: { image: require('../../assets/personality/street-food.jpg'), alt: 'People ordering from a Kolkata street-food cart' },
  craft: { image: require('../../assets/personality/art-kid.jpg'), alt: 'An artisan sculpting clay figures in a Kolkata workshop' },
  adda: { image: require('../../assets/personality/addabaaz.jpg'), alt: 'Friends playing cards together on a Kolkata street', position: { left: '50%', top: '70%' } as ImageContentPosition },
  dance: { image: require('../../assets/personality/dhunuchi.jpg'), alt: 'Dancers lifting smoking dhunuchi during Durga Puja' },
  flowers: { image: require('../../assets/personality/shiuli.jpg'), alt: 'White shiuli flowers with orange stems scattered across a table' },
  lights: { image: require('../../assets/personality/pujo-lights.jpg'), alt: 'Festival lights hanging above a Kolkata street at night' },
  morning: { image: require('../../assets/personality/morning-lane.jpg'), alt: 'Sunlight falling into a quiet Kolkata lane in the morning' },
} satisfies Record<string, Photo>

type PhotoKey = keyof typeof PHOTOS
type Scene = { line: string; photos: readonly [PhotoKey, PhotoKey, PhotoKey, PhotoKey]; beats: readonly [string, string, string, string] }
export type SceneFrame = Photo & { caption: string }

/* the fifth frame, for the recommendation chapter: a mood, not a stop */
export const RECOMMENDATION_SCENES: Record<ArchetypeId, { photo: PhotoKey; caption: string; pandalIntro: string; plateIntro: string }> = {
  night_owl: { photo: 'pandal', caption: 'The city is still lit when you arrive', pandalIntro: 'The lights worth staying awake for.', plateIntro: 'A bite, a cup, then breakfast as the city wakes.' },
  pandal_hunter: { photo: 'lights', caption: 'Every lit street suggests another turn', pandalIntro: 'Keep these three on your radar before the queues form.', plateIntro: 'Small stops that keep the next stop possible.' },
  para_kid: { photo: 'flowers', caption: 'A familiar Pujo morning begins close to home', pandalIntro: 'The home para comes first. These are the neighbours worth visiting.', plateIntro: 'The food tastes better when someone familiar serves it.' },
  pujo_romantic: { photo: 'pandal', caption: 'Take the longer, brighter way back', pandalIntro: 'Places to walk through together, without rushing.', plateIntro: 'A pause for two between the walks.' },
  pet_pujari: { photo: 'lane', caption: 'Follow the lights to the next food stop', pandalIntro: 'Good pandals, with room in the plan for a proper food stop.', plateIntro: 'Make the meal part of the route, not an afterthought.' },
  art_kid: { photo: 'lights', caption: 'Light is part of the artwork too', pandalIntro: 'Look past the crowd. These are made to be studied.', plateIntro: 'Something to eat between looking closer and looking again.' },
  addabaaz: { photo: 'pandal', caption: 'The walk between two long conversations', pandalIntro: 'Meet here, then let the conversation choose the next stop.', plateIntro: 'Order enough for the table. Nobody is leaving yet.' },
  dhunuchi: { photo: 'lane', caption: 'The street is still alive after the dance', pandalIntro: 'Follow the sound, then stay for the lights.', plateIntro: 'Eat when the beat finally lets you take a break.' },
  shiuli: { photo: 'morning', caption: 'Before the city finds its voice', pandalIntro: 'Quiet places to visit while the city is still waking.', plateIntro: 'Something warm after the first walk of the day.' },
}

/* the first frame is the cover; the next three belong to the story deck */
export const SCENES: Record<ArchetypeId, Scene> = {
  night_owl: { line: 'When the queues disappear, you arrive.', photos: ['lane', 'river', 'tea', 'food'], beats: ['The late lane', 'At the river', 'The first cha', 'One more stop'] },
  pandal_hunter: { line: 'One more lane. One more pandal.', photos: ['pandal', 'lane', 'craft', 'river'], beats: ['The entrance', 'The next lane', 'Where it began', 'The long way home'] },
  para_kid: { line: 'Every road home is part of Pujo.', photos: ['tea', 'adda', 'pandal', 'lane'], beats: ['Cha together', 'The familiar faces', 'The neighbourhood Pujo', 'The way back'] },
  pujo_romantic: { line: 'The city leaves room for two.', photos: ['river', 'tea', 'lane', 'flowers'], beats: ['By the river', 'One cup each', 'The long way back', 'A little before dawn'] },
  pet_pujari: { line: 'The next stop smells too good to skip.', photos: ['food', 'tea', 'adda', 'pandal'], beats: ['The first stop', 'Cha in between', 'Stay a little longer', 'One more lane'] },
  art_kid: { line: 'You stop where everyone else walks past.', photos: ['craft', 'pandal', 'lane', 'flowers'], beats: ['Hands at work', 'The finished light', 'Look closer', 'The quiet detail'] },
  addabaaz: { line: 'The plan was always to stay and talk.', photos: ['adda', 'tea', 'food', 'lane'], beats: ['The adda', 'Cha in hand', 'The next stop', 'The walk after'] },
  dhunuchi: { line: 'The beat finds you before the crowd does.', photos: ['dance', 'pandal', 'adda', 'food'], beats: ['The circle', 'The lights', 'Your people', 'After the dance'] },
  shiuli: { line: 'You see the city before it wakes.', photos: ['flowers', 'river', 'craft', 'tea'], beats: ['Before dawn', 'At the river', 'Made by hand', 'The first cha'] },
}

export function heroSceneFor(id: ArchetypeId): SceneFrame {
  const scene = SCENES[id]
  return { ...PHOTOS[scene.photos[0]], caption: scene.beats[0] }
}

export function storyScenesFor(id: ArchetypeId): SceneFrame[] {
  const scene = SCENES[id]
  return scene.photos.slice(1).map((photo, index) => ({ ...PHOTOS[photo], caption: scene.beats[index + 1] }))
}
