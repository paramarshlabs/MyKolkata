import type { BottomTabBarProps } from 'expo-router/tabs'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '../../lib/i18n'
import { colors, nav, TABBAR_HEIGHT } from '../../lib/theme'
import { UiIcon, type UiIconName } from '../kit/Icon'
import { T } from '../kit/T'

/*
 * The phone tab bar — the web's .nn-tabbar (styles/notchbar.css, max-width
 * 767px): a Pearl bar with a 20px top radius, five sections, icon over label,
 * and the current one the single crimson thing in it.
 */

/* the web's SECTIONS (components/layout/Navbar.tsx), keyed by route name */
export const SECTIONS: Record<string, { label: string; icon: UiIconName }> = {
  index: { label: 'Home', icon: 'home' },
  pujo: { label: 'Pujo', icon: 'diya' },
  places: { label: 'Explore', icon: 'compass' },
  experiences: { label: 'Experiences', icon: 'sparkle' },
  community: { label: 'Community', icon: 'people' },
}

/* routes that live under a section without a tab of their own (the web's
   `also`): Near you under Explore; the experiences and the Ashtami Date under
   Experiences; Profile and About the creator under none */
function sectionOf(route: string) {
  if (route === 'near-you') return 'places'
  if (route.startsWith('experience/') || route.startsWith('date/')) return 'experiences'
  return route
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const t = useT()
  const currentName = state.routes[state.index]?.name
  const current = currentName ? sectionOf(currentName) : undefined

  return (
    <View style={[s.bar, { paddingBottom: insets.bottom, paddingLeft: Math.max(4, insets.left), paddingRight: Math.max(4, insets.right) }]}>
      {state.routes.filter((r) => SECTIONS[r.name]).map((route) => {
        const section = SECTIONS[route.name]
        const active = current === route.name
        const color = active ? colors.crimson : nav.muted
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t(section.label)}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
              if (!event.defaultPrevented) navigateToTab(route.key)
            }}
            style={s.item}
          >
            {({ pressed }) => (
              <>
                <UiIcon name={section.icon} size={22} color={pressed && !active ? nav.fg : color} />
                <T numberOfLines={1} style={[s.label, { color: pressed && !active ? nav.fg : color }]}>{section.label}</T>
              </>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-around',
    paddingTop: 4, backgroundColor: nav.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20,
  },
  item: { flex: 1, minWidth: 0, height: TABBAR_HEIGHT - 4, alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: { fontSize: 11.5, lineHeight: 13, letterSpacing: 0.115, maxWidth: '100%' },
})
