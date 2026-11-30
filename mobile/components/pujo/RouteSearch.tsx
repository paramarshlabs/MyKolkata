import { useDeferredValue, useMemo } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { T } from '../kit/T'
import { CONTENT } from '../../lib/personality/content'
import { mapsUrl } from '../../lib/personality/recommendations'
import { QUERY_MAX, ROUTE_COUNT, searchRoutes } from '../../lib/personality/routeSearch'
import { colors, fonts, shadow } from '../../lib/theme'
import { Label, SearchLine, SectionHead, band } from './parts'

/* ==========================================================================
   Ready-made routes: nights written for each kind of Pujo-goer, searchable
   by pandal, para, day or hour (the web's RouteSearch). Plain words work, and
   so does a regular expression (lib/personality/routeSearch.ts).
   ========================================================================== */

const SHOWN = 8

/* `code`, in the system monospace, as the web sets it */
const Code = ({ children }: { children: string }) => <T noBn style={r.code}>{children}</T>

export function RouteSearch({ query, onQuery }: { query: string; onQuery: (q: string) => void }) {
  const deferred = useDeferredValue(query)
  const { hits, mode } = useMemo(() => searchRoutes(deferred), [deferred])
  const searching = deferred.trim() !== ''

  return (
    <View style={band}>
      <SectionHead
        title="Ready-made routes"
        lede="Nights written for each kind of Pujo-goer. North keeps the old rituals, the south builds the art, and the centre goes big."
      />
      <View style={{ marginTop: 32, gap: 8 }}>
        <View>
          <Label>Search the routes</Label>
          <SearchLine value={query} onChange={onQuery} maxLength={QUERY_MAX} clear={false} placeholder="A pandal, a para, a day: Bagbazar, Gariahat, sapt|ashtami" />
        </View>
        <T variant="meta">
          {`${ROUTE_COUNT} routes across the city. Regular expressions work too, like `}<Code>^north</Code>{' or '}<Code>ghat$</Code>.
        </T>

        {searching ? (
          <View style={{ marginTop: 16, gap: 16 }}>
            <T variant="caption" accessibilityLiveRegion="polite">
              {hits.length === 0
                ? `No route passes “${deferred.trim()}”. Try a para, or a day like Saptami.`
                : `${hits.length} ${hits.length === 1 ? 'route' : 'routes'}${hits.length > SHOWN ? `, showing the first ${SHOWN}` : ''}${mode === 'text' ? ', searching as plain text' : ''}.`}
            </T>
            {hits.slice(0, SHOWN).map(({ route, archetypes, stops }) => (
              <View key={route.id} style={r.route}>
                <T style={r.title}>{route.title}</T>
                <T variant="meta">{`${route.when}. ${route.zone}.`}</T>
                <T style={r.why}>{route.why}</T>
                <View style={{ marginTop: 8, gap: 6 }}>
                  {route.stops.map((stop, i) => {
                    const hit = stops.includes(i)
                    return (
                      <View key={`${stop.name}-${i}`} style={{ flexDirection: 'row' }}>
                        {/* the list's own numbers; a matched stop's in Taxi Yellow, the brand's one highlight */}
                        <T noBn style={[r.stop, { width: 22, color: hit ? colors.taxi : colors.ash }]}>{`${i + 1}.`}</T>
                        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(mapsUrl(stop.name, stop.area)).catch(() => {})} style={{ flex: 1 }}>
                          {({ pressed }) => (
                            <T noBn style={r.stop}>
                              <T noBn style={[r.stopLink, hit && r.stopHit, pressed && { color: colors.white, textDecorationColor: colors.crimson }]}>{stop.name}</T>
                              <T noBn style={r.stopArea}>{`, ${stop.area}`}</T>
                            </T>
                          )}
                        </Pressable>
                      </View>
                    )
                  })}
                </View>
                <T variant="meta" style={{ marginTop: 4 }}>{`Written for ${archetypes.map((a) => CONTENT[a].name).join(', ')}`}</T>
              </View>
            ))}
            <T variant="meta">Themes and timings are announced after Mahalaya; check a pandal before you set out. Stops open in Google Maps.</T>
          </View>
        ) : null}
      </View>
    </View>
  )
}

const r = StyleSheet.create({
  code: { fontFamily: 'monospace', fontSize: 12, color: colors.pearl },
  route: { gap: 8, padding: 24, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 20, backgroundColor: colors.ink, ...shadow.card },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, letterSpacing: -0.22, color: colors.white },
  why: { fontFamily: fonts.text, fontSize: 15, lineHeight: 23.25, color: colors.pearl },
  stop: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21.75, color: colors.ash },
  stopLink: { color: colors.pearl, textDecorationLine: 'underline', textDecorationColor: 'rgba(242,241,237,0.3)' },
  stopHit: { color: colors.taxi, textDecorationColor: 'rgba(242,179,61,0.5)' },
  stopArea: { fontSize: 13, letterSpacing: 0.26, color: colors.ash },
})
