import { useCallback, useMemo, type ReactElement } from 'react'
import { FlatList, View } from 'react-native'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { Btn } from '../kit/controls'
import { AlponaLoader, AlponaRule } from '../kit/brand'
import { T } from '../kit/T'
import { usePageInsets } from '../shell/Page'
import { FloatingTop } from '../shell/FloatingTop'
import { colors, edge, shadow } from '../../lib/theme'
import { CountdownScene } from './Countdown'
import { FamousPujos } from './FamousPujos'
import { FindPujo } from './FindPujo'
import { InfoSheet } from './InfoSheet'
import { MapHead, MapListMore, MapListRow, useMapList, type Listed } from './MapAndList'
import { ParaArea, ParaHead, useParaGroups, type ParaGroup } from './ParaByArea'
import { PersonalityEntry } from './PersonalityEntry'
import { PujoCalendar } from './PujoCalendar'
import { RouteSearch } from './RouteSearch'
import { band } from './parts'

/* ==========================================================================
   /pujo as one virtualised list, in the web page's order: the homecoming
   (countdown and the five days), the alpona, then the explore bands (find,
   the famous ones, the map and list, para pujos by area), the ready-made
   routes, and the quiz's way in. The long lists — the map's list and the
   para areas — are items of their own, so only what's on screen renders.
   ========================================================================== */

/* The house ground's Ruby glow (--mk-ground: 1100×560 at 78% 6%) lands, on the
   web's long page, right behind the five days; the app's ground is fixed to
   the screen, so the calendar carries its own. */
function RubyGlow() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -120, height: 720 }}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="pujo-ruby" cx="78%" cy="356" rx="1100" ry="560" fx="78%" fy="356" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={colors.ruby} stopOpacity={0.13} />
            <Stop offset="0.62" stopColor={colors.ruby} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#pujo-ruby)" />
      </Svg>
    </View>
  )
}

type Item =
  | { key: 'hero' | 'calendar' | 'rule' | 'loading' | 'failed' | 'find' | 'famous' | 'mapHead' | 'mapMore' | 'paraHead' | 'routes' | 'personality' }
  | { key: string; row: Listed; last: boolean }
  | { key: string; group: ParaGroup; open: boolean; last: boolean }

export type FeedState = {
  day: number
  setDay: (day: number) => void
  routeQuery: string
  setRouteQuery: (q: string) => void
}

function List({ middle, renderMiddle, state, after }: { middle: Item[]; renderMiddle: (item: Item) => ReactElement | null; state: FeedState; after?: ReactElement }) {
  const pad = usePageInsets()
  const data = useMemo<Item[]>(() => [{ key: 'hero' }, { key: 'calendar' }, { key: 'rule' }, ...middle, { key: 'routes' }, { key: 'personality' }], [middle])

  const renderItem = useCallback(({ item }: { item: Item }) => {
    switch (item.key) {
      case 'hero':
        return (
          <View>
            <CountdownScene />
            <FloatingTop />
          </View>
        )
      case 'calendar':
        return (
          <View style={{ paddingHorizontal: edge, paddingTop: 40, paddingBottom: 48 }}>
            <RubyGlow />
            <PujoCalendar active={state.day} onChange={state.setDay} />
          </View>
        )
      case 'rule':
        return <View style={{ paddingHorizontal: edge }}><AlponaRule /></View>
      case 'routes':
        return <RouteSearch query={state.routeQuery} onQuery={state.setRouteQuery} />
      case 'personality':
        return <PersonalityEntry />
      default:
        return renderMiddle(item)
    }
  }, [renderMiddle, state])

  return (
    <>
      <FlatList
        data={data}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: pad.tabbar }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={4}
        maxToRenderPerBatch={8}
        windowSize={9}
        removeClippedSubviews={false}
      />
      {after}
    </>
  )
}

/* the index is still coming, or didn't come: everything that doesn't need it still stands */
export function PlainFeed({ state, loading, onRetry }: { state: FeedState; loading: boolean; onRetry: () => void }) {
  const middle = useMemo<Item[]>(() => [{ key: loading ? 'loading' : 'failed' }], [loading])
  const renderMiddle = useCallback((item: Item) => (item.key === 'loading' ? (
    <View style={band}><AlponaLoader label="Loading the pujos" /></View>
  ) : (
    <View style={band}>
      <View style={{ maxWidth: 640, padding: 24, gap: 12, alignItems: 'flex-start', borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 20, backgroundColor: colors.ink, ...shadow.card }}>
        <T variant="h3">The pujos didn’t load.</T>
        <T variant="body">Check your connection, then try again.</T>
        <Btn kind="secondary" small label="Try again" onPress={onRetry} />
      </View>
    </View>
  )), [onRetry])
  return <List middle={middle} renderMiddle={renderMiddle} state={state} />
}

/* inside PujoProvider: the explore bands */
export function PujoFeed({ state }: { state: FeedState }) {
  const list = useMapList()
  const para = useParaGroups()

  const middle = useMemo<Item[]>(() => {
    const rows: Item[] = list.showList
      ? list.listed.slice(0, list.shown).map((row, i, all) => ({ key: `map-${row.pujo.slug}`, row, last: i === all.length - 1 }))
      : []
    const groups: Item[] = para.groups.map((group, i) => ({ key: `para-${group.id}`, group, open: para.opened.includes(group.id), last: i === para.groups.length - 1 }))
    return [
      { key: 'find' }, { key: 'famous' }, { key: 'mapHead' },
      ...rows,
      ...(list.showList ? [{ key: 'mapMore' } as Item] : []),
      { key: 'paraHead' },
      ...groups,
    ]
  }, [list.showList, list.listed, list.shown, para.groups, para.opened])

  const renderMiddle = useCallback((item: Item) => {
    if ('row' in item) return <MapListRow item={item.row} last={item.last} />
    if ('group' in item) return <ParaArea group={item.group} open={item.open} last={item.last} onToggle={() => para.toggle(item.group.id)} />
    switch (item.key) {
      case 'find': return <FindPujo />
      case 'famous': return <FamousPujos />
      case 'mapHead': return <MapHead list={list} />
      case 'mapMore': return <MapListMore list={list} />
      case 'paraHead': return <ParaHead para={para} />
      default: return null
    }
  }, [list, para])

  return <List middle={middle} renderMiddle={renderMiddle} state={state} after={<InfoSheet />} />
}
