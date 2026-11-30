import Constants from 'expo-constants'
import { Platform } from 'react-native'

/*
 * On Android, react-native-maps renders with the Google Maps SDK, which throws
 * (and takes the whole app down) the moment a MapView mounts without an API
 * key in the manifest. Until `android.config.googleMaps.apiKey` is set in the
 * app config, Android screens skip the map and show their lists alone.
 * iOS uses Apple Maps and needs no key.
 */
export const mapsAvailable =
  Platform.OS !== 'android' || Boolean(Constants.expoConfig?.android?.config?.googleMaps?.apiKey)
