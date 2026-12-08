import { useSyncExternalStore } from 'react'

import { BRICKS_FLIGHT_EVENT_NAME, bricksFlightStore } from '../stores'

const subscribe = (callback: () => void) => {
  window.addEventListener(BRICKS_FLIGHT_EVENT_NAME, callback)

  return () => window.removeEventListener(BRICKS_FLIGHT_EVENT_NAME, callback)
}

export const useBricksFlight = () =>
  useSyncExternalStore(subscribe, bricksFlightStore.get, bricksFlightStore.idle)
