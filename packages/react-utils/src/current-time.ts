import { getCurrentDate, getCurrentUtcIsoDateTime } from '@inzpro/utils/date'
import { DateTime } from 'effect'
import { createContext, use, useSyncExternalStore } from 'react'

const RenderTimeContext = createContext<string | null>(null)

export const RenderTimeProvider = RenderTimeContext.Provider

const subscribe = () => () => {}

// EXTERNAL: useSyncExternalStore requires equal snapshots within a render; whole minutes stay equal.
const getCurrentMinute = () =>
  DateTime.formatIso(DateTime.startOf(DateTime.makeUnsafe(getCurrentDate()), 'minute'))

export const useCurrentTime = (): string => {
  const renderedAt = use(RenderTimeContext)

  return useSyncExternalStore(
    subscribe,
    getCurrentMinute,
    () => renderedAt ?? getCurrentUtcIsoDateTime(),
  )
}
