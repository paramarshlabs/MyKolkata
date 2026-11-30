import { useMemo, useState } from 'react'
import { useApi } from '../../components/useApi'
import { Page } from '../../components/shell/Page'
import { PlainFeed, PujoFeed, type FeedState } from '../../components/pujo/PujoFeed'
import { PujoProvider } from '../../components/pujo/PujoProvider'
import { todaysDay, type ClientIndex } from '../../components/pujo/lib'

/*
 * Pujo, natively: the twin of the web's /pujo at phone width. The countdown
 * to Mahalaya and the five days, then every pujo (GET /api/pujo/index, the
 * same index the web page renders from): search, the famous ones, the map
 * and its list, para pujos by area, the ready-made routes and the quiz.
 * The page owns its list (components/pujo/PujoFeed), so Page doesn't scroll.
 */
export default function Pujo() {
  const index = useApi<ClientIndex>('/pujo/index')
  const [day, setDay] = useState(todaysDay)
  const [routeQuery, setRouteQuery] = useState('')
  const state = useMemo<FeedState>(() => ({ day, setDay, routeQuery, setRouteQuery }), [day, routeQuery])

  return (
    <Page scroll={false} floating={false}>
      {index.data ? (
        <PujoProvider index={index.data}>
          <PujoFeed state={state} />
        </PujoProvider>
      ) : (
        <PlainFeed state={state} loading={index.loading || (!index.error && !index.data)} onRetry={index.reload} />
      )}
    </Page>
  )
}
