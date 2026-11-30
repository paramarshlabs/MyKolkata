import type { ReactNode } from 'react'
import { View, type ViewProps } from 'react-native'

/* Web preview only (metro.config.js aliases react-native-maps here on web):
   the native maps SDK has no web build, so a map renders as a quiet panel. */
export default function MapView({ style }: ViewProps & { children?: ReactNode }) {
  return <View style={[{ backgroundColor: "#1c2225" }, style]} />
}
export const Marker = (_: unknown) => null
export const Callout = (_: unknown) => null
export const Polyline = (_: unknown) => null
export const Circle = (_: unknown) => null
export const PROVIDER_GOOGLE = 'google'
export const PROVIDER_DEFAULT = undefined
