import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { PageHead } from '../../components/community/PageHead'
import { T } from '../../components/kit/T'
import { Page } from '../../components/shell/Page'
import { colors, edge } from '../../lib/theme'

/*
 * About the creator, the twin of frontend/app/(main)/about-creator/page.tsx.
 * Reached from the account menu; like the web's (main) pages it keeps the
 * tab bar and the floating controls. The contributors come from GitHub's
 * public API, as the web's server render does.
 */

const REPO = 'https://github.com/paramarshlabs/MyKolkata'

type Contributor = { login: string; html_url: string; avatar_url: string; type: string }

export default function AboutCreator() {
  const [contributors, setContributors] = useState<Contributor[]>([])

  useEffect(() => {
    let active = true
    fetch('https://api.github.com/repos/paramarshlabs/MyKolkata/contributors?per_page=100', {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? (res.json() as Promise<Contributor[]>) : []))
      .then((people) => {
        if (active && Array.isArray(people)) {
          setContributors(people.filter((p) => p.type === 'User' && p.login.toLowerCase() !== 'paramarshlabs'))
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  return (
    <Page contentContainerStyle={{ paddingHorizontal: edge }}>
        <PageHead
          title="About the creator"
          lede="My Kolkata is a community-built guide to the city — its places, its transport, its news and its markets, gathered in one place."
        />

        <View style={s.sections}>
          <View>
            <T variant="h3">Why it exists</T>
            <T variant="body" style={{ marginTop: 12 }}>
              To make Kolkata easier to find your way around, and more fun to wander — and to bring the city&apos;s useful resources together, so no one has to keep twelve tabs open to plan an evening.
            </T>
          </View>
          <View>
            <T variant="h3">Built with ❤️ by Paramarsh Labs</T>
            {contributors.length > 0 ? (
              <View style={s.people}>
                {contributors.map((person) => (
                  <Pressable
                    key={person.login}
                    accessibilityRole="link"
                    onPress={() => Linking.openURL(person.html_url)}
                    style={({ pressed }) => [s.person, pressed && { opacity: 0.7 }]}
                  >
                    <Image source={{ uri: person.avatar_url }} style={s.avatar} contentFit="cover" />
                    <T variant="body" noBn>{person.login}</T>
                  </Pressable>
                ))}
              </View>
            ) : (
              <T variant="body" style={{ marginTop: 12 }}>
                {'See the people on '}
                <T variant="body" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(`${REPO}/graphs/contributors`)}>GitHub</T>
                .
              </T>
            )}
          </View>
        </View>
    </Page>
  )
}

const s = StyleSheet.create({
  sections: { marginTop: 64, gap: 48 },
  people: { marginTop: 20, gap: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'flex-start' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.slate },
})
