import { useRouter } from 'expo-router'
import type { ComponentRef, ReactNode, Ref } from 'react'
import { ScrollView, View, type ScrollViewProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, TABBAR_HEIGHT } from '../../lib/theme'
import { Ground } from '../kit/Ground'
import { FloatingTop } from '../shell/FloatingTop'
import { SiteFooter } from '../shell/SiteFooter'

/*
 * The experience pages (the web's app/(open)/experience). Signed in — always,
 * in the app — the web's OpenHeader is the full notch bar, so these get the
 * same shell as the main pages: the house ground, the floating mark/ব/avatar
 * scrolling with the content, the tab bar (they live under the tabs), and the
 * footer the (open) layout adds.
 */

export const OPEN_NAV = 64 /* --mk-nav: content clears it, as on the web */

export function useOpenInsets() {
  const insets = useSafeAreaInsets()
  return { top: insets.top + OPEN_NAV, bottom: insets.bottom + TABBAR_HEIGHT + 48, safeTop: insets.top }
}

export function useBack(fallback = '/experiences') {
  const router = useRouter()
  return () => (router.canGoBack() ? router.back() : router.replace(fallback as never))
}

type Props = ScrollViewProps & { children: ReactNode; scroll?: boolean; ref?: Ref<ComponentRef<typeof ScrollView>> }

export function OpenPage({ children, scroll = true, contentContainerStyle, ref, ...rest }: Props) {
  const pad = useOpenInsets()
  return (
    <View style={{ flex: 1, backgroundColor: colors.obsidian }}>
      <Ground />
      {scroll ? (
        <ScrollView ref={ref} {...rest} contentContainerStyle={[{ paddingBottom: pad.bottom }, contentContainerStyle]}>
          {children}
          <SiteFooter />
          <FloatingTop />
        </ScrollView>
      ) : (
        <>
          {children}
          <FloatingTop />
        </>
      )}
    </View>
  )
}
