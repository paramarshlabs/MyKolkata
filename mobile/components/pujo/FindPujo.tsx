import { useCallback, useDeferredValue, useMemo } from 'react'
import { Pressable, View } from 'react-native'
import { T } from '../kit/T'
import { colors, fonts } from '../../lib/theme'
import { count, distanceText, formatKm, straightKm, tierText, WALK_FACTOR, whereLine, type LatLng } from './lib'
import { Label, MoreButton, PujoRow, SearchLine, SectionHead, band } from './parts'
import { usePujo } from './PujoProvider'
import { noMatch, search } from './search'

/* ==========================================================================
   "Find a pujo": one search over every pujo, on the phone, so it's instant on
   one bar of signal (the web's FindPujo + PujoSearch).
   ========================================================================== */

const SHOWN = 8
const SUGGESTIONS = ['Bagbazar', 'Suruchi', 'Behala', 'Shyambazar metro', '700029']

export function FindPujo() {
  const { index, searchIndex, open, area, nearMe, slot } = usePujo()
  const [query, setQuery] = slot('find.query', '')
  const [all, setAll] = slot('find.all', false)
  const deferred = useDeferredValue(query)
  const you = nearMe.status === 'on' ? nearMe.position : null
  const distance = useCallback((point: LatLng) => (you ? straightKm(you, point) : null), [you])
  const result = useMemo(() => search(searchIndex, deferred, { distance }), [searchIndex, deferred, distance])
  const searching = deferred.trim() !== ''
  const shown = all ? result.pujos : result.pujos.slice(0, SHOWN)

  const setBoth = (value: string) => {
    setQuery(value)
    setAll(false)
  }

  return (
    <View style={band}>
      <SectionHead title="Find a pujo" lede={`All ${index.pujos.length} we know of. Type the para, the club, or the nearest Metro station.`} />
      <View style={{ marginTop: 32 }}>
        <Label>Search the pujos</Label>
        <SearchLine value={query} onChange={setBoth} placeholder="A para, a pujo, a Metro station: Bagbazar, Behala, Shyambazar metro" />

        {!query ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, marginTop: 16 }}>
            <T variant="meta">Try</T>
            {SUGGESTIONS.map((word) => (
              <Pressable key={word} accessibilityRole="button" onPress={() => setBoth(word)} style={{ minHeight: 44, justifyContent: 'center' }}>
                {({ pressed }) => (
                  <T noBn style={{
                    fontFamily: fonts.text, fontSize: 13, letterSpacing: 0.26, color: pressed ? colors.white : colors.pearl,
                    textDecorationLine: 'underline', textDecorationColor: pressed ? colors.crimson : 'rgba(242,241,237,0.3)',
                  }}>{word}</T>
                )}
              </Pressable>
            ))}
          </View>
        ) : null}

        {searching ? (
          <View style={{ marginTop: 16, gap: 12 }}>
            <T variant="caption" accessibilityLiveRegion="polite">
              {result.total === 0
                ? noMatch(deferred)
                : result.stations.length
                  ? `${count(result.total, 'pujo')} within a kilometre of ${result.stations.map((st) => `${st.name} Metro`).join(' or ')}.`
                  : count(result.total, 'pujo')}
            </T>
            {shown.length > 0 ? (
              <View>
                {shown.map(({ item, km }, i) => {
                  const measured = result.stations.length && km !== null ? `${formatKm(km * WALK_FACTOR)} from the station` : distanceText(km, you ? 'you' : null)
                  return (
                    <PujoRow
                      key={item.slug}
                      name={item.name}
                      famous={item.famous}
                      last={i === shown.length - 1}
                      onOpen={() => open(item.slug)}
                      meta={[whereLine(area(item.area)?.name, item.zone), item.famous ? tierText(item) : null, measured].filter(Boolean).join(', ')}
                    />
                  )
                })}
              </View>
            ) : null}
            {!all && result.pujos.length > SHOWN ? <MoreButton label={`Show all ${result.pujos.length}`} onPress={() => setAll(true)} /> : null}
          </View>
        ) : null}
      </View>
    </View>
  )
}
