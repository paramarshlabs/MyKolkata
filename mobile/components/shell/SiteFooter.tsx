import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { T } from '../kit/T'
import { colors, edge } from '../../lib/theme'
import { API_URL } from '../../lib/env'

const OPERATOR = 'Paramarsh Labs'

/*  The small print at the foot of a main page (components/layout/SiteFooter):
    who runs the site and the policies, which live on the web. The web's
    "Cookie settings" is left out — the app sets no cookies to choose about. */
export function SiteFooter() {
  return (
    <View style={s.footer}>
      <T noBn style={s.owner}>© {new Date().getFullYear()} {OPERATOR}</T>
      <View style={s.links} accessibilityLabel="Legal">
        {[['Privacy', '/privacy'], ['Terms', '/terms'], ['Child safety', '/child-safety']].map(([label, path]) => (
          <Pressable key={path} accessibilityRole="link" onPress={() => Linking.openURL(`${API_URL}${path}`)} style={s.link}>
            {({ pressed }) => <T style={[s.linkText, pressed && { color: colors.taxi }]}>{label}</T>}
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  footer: {
    marginTop: 96, paddingTop: 32, paddingHorizontal: edge, gap: 12,
    borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.1)',
    /* the web's row wraps to two lines at phone width; stacked, it always reads that way */
    alignItems: 'flex-start',
  },
  owner: { fontSize: 14, lineHeight: 21, letterSpacing: 0, color: colors.ash },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 8 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 14, lineHeight: 21, letterSpacing: 0, color: colors.pearl },
})
