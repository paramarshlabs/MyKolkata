import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { colors } from '../../lib/theme'

const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.taxi,
        tabBarInactiveTintColor: colors.ash,
        tabBarStyle: { backgroundColor: colors.ink, borderTopColor: colors.slate },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="pujo" options={{ title: 'Pujo', tabBarIcon: icon('flame') }} />
      <Tabs.Screen name="places" options={{ title: 'Places', tabBarIcon: icon('restaurant') }} />
      <Tabs.Screen name="near-you" options={{ title: 'Near you', tabBarIcon: icon('navigate') }} />
      <Tabs.Screen name="community" options={{ title: 'Community', tabBarIcon: icon('chatbubbles') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  )
}
