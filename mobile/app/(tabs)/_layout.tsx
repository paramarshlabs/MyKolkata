import { Tabs } from 'expo-router'
import { TabBar } from '../../components/shell/TabBar'

/*
 * The web's five sections (components/layout/Navbar.tsx) along the bottom.
 * Everything else signed-in lives here too — Near you, Profile, About the
 * creator, the experience pages and the Ashtami Date — so the tab bar stays
 * with them, as the web's navbar does. TabBar draws only the five SECTIONS
 * (no href: null — in this expo-router it hides the route and redirects).
 * backBehavior "history": Back retraces your steps, as a browser would.
 */
export default function TabsLayout() {
  return (
    <Tabs backBehavior="history" tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: '#0d1012' } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="pujo" />
      <Tabs.Screen name="places" />
      <Tabs.Screen name="experiences" />
      <Tabs.Screen name="community" />
      {/* every other screen must be named here too: an undeclared route is hidden, and hidden redirects */}
      <Tabs.Screen name="near-you" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="about-creator" />
      <Tabs.Screen name="experience/personality" />
      <Tabs.Screen name="experience/archetypes" />
      <Tabs.Screen name="experience/archetype/[id]" />
      <Tabs.Screen name="date/index" />
      <Tabs.Screen name="date/onboarding" />
      <Tabs.Screen name="date/deck" />
      <Tabs.Screen name="date/matches" />
      <Tabs.Screen name="date/chat/[id]" />
    </Tabs>
  )
}
