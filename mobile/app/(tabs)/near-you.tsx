import * as Location from 'expo-location'
import { useEffect, useState } from 'react'
import { FlatList } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Card, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'
import type { Place } from './places'

/* The web uses the browser Geolocation API and an Ola web map; native uses expo-location and a list. */
const KOLKATA = { lat: 22.5726, lng: 88.3639 }

export default function NearYou() {
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null)
  const [denied, setDenied] = useState(false)

  async function locate() {
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') {
      setDenied(true)
      setOrigin(KOLKATA) /* fall back to the city centre */
      return
    }
    setDenied(false)
    const here = await Location.getCurrentPositionAsync({})
    setOrigin({ lat: here.coords.latitude, lng: here.coords.longitude })
  }

  useEffect(() => {
    locate()
  }, [])

  const { data, error, loading, reload } = useApi<{ places: Place[] }>(origin ? `/explore/nearby?lat=${origin.lat}&lng=${origin.lng}&radiusKm=5&limit=30` : null)

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Near you</Title>
        {denied ? <Button label="Allow location" onPress={locate} /> : null}
        {!origin || loading ? <Loading /> : error || !data ? <Failure message={error ?? 'Nothing nearby.'} onRetry={reload} /> : (
          <FlatList
            data={data.places}
            keyExtractor={(p) => p.id}
            renderItem={({ item }) => <Card image={item.image} title={item.name} subtitle={item.area ?? item.address} meta={item.type} />}
          />
        )}
      </SafeAreaView>
    </Screen>
  )
}
