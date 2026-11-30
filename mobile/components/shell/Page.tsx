import type { ComponentRef, ReactNode, Ref } from 'react'
import { ScrollView, View, type ScrollViewProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TABBAR_HEIGHT } from '../../lib/theme'
import { Ground } from '../kit/Ground'
import { FloatingTop } from './FloatingTop'
import { SiteFooter } from './SiteFooter'

/*
 * A page in the signed-in app (the web's MainShell at phone width): the house
 * ground, the floating mark + controls riding at the top of the scroll, and
 * room at the bottom for the tab bar.
 *
 * hero: the first child runs edge to edge under the floating controls (the
 *       web's banner pages). Otherwise content starts below them, like
 *       .mk-page-top (nav + 32px).
 * scroll={false}: for screens that manage their own list/map (FlatList etc.);
 *       use usePageInsets() for the paddings then (and <SiteFooter/> as
 *       the list footer if the screen should end with it).
 * footer: the site's small print at the end, as the web's MainShell has on
 *       every main page (default on).
 */

export function usePageInsets() {
  const insets = useSafeAreaInsets()
  return {
    /* .mk-page-top: the web clears 64px of notch, not the 52px island row, then 32 */
    top: insets.top + 64 + 32,
    heroTop: insets.top,
    bottom: insets.bottom + TABBAR_HEIGHT + 48,
    tabbar: insets.bottom + TABBAR_HEIGHT,
  }
}

type Props = ScrollViewProps & { children: ReactNode; hero?: boolean; scroll?: boolean; floating?: boolean; footer?: boolean; ref?: Ref<ComponentRef<typeof ScrollView>> }

export function Page({ children, hero, scroll = true, floating = true, footer = true, contentContainerStyle, ref, ...rest }: Props) {
  const pad = usePageInsets()
  if (!scroll) {
    return (
      <View style={{ flex: 1 }}>
        <Ground />
        {children}
        {floating ? <FloatingTop /> : null}
      </View>
    )
  }
  return (
    <View style={{ flex: 1 }}>
      <Ground />
      <ScrollView
        ref={ref}
        {...rest}
        contentContainerStyle={[{ paddingTop: hero ? 0 : pad.top, paddingBottom: pad.bottom }, contentContainerStyle]}
      >
        {children}
        {footer ? <SiteFooter /> : null}
        {floating ? <FloatingTop /> : null}
      </ScrollView>
    </View>
  )
}
