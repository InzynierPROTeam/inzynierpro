import { getItem, setItem } from '@inzpro/browser-utils/session-storage'
import type { HistoryLocation, RouterHistory } from '@tanstack/react-router'
import { Effect, Option, Schema } from 'effect'

const pushAction = 'PUSH'
const replaceAction = 'REPLACE'

const BackOrigin = Schema.Struct({
  href: Schema.String,
  index: Schema.Int,
})

export type BackOrigin = typeof BackOrigin.Type

const StoredOrigins = Schema.fromJsonString(Schema.Array(Schema.Tuple([Schema.String, BackOrigin])))

const storageKey = 'back-navigation'
const maxStoredOrigins = 50

let origins = new Map<string, BackOrigin>()
const listeners = new Set<() => void>()

type HistoryEntry = Pick<HistoryLocation, 'href' | 'state'>

const entryKey = (location: HistoryEntry) =>
  location.state.__TSR_key ?? location.state.key ?? location.href

const readStoredOrigins = () =>
  Effect.try(() => getItem(storageKey) ?? '[]').pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(StoredOrigins)),
    Effect.map(entries => new Map(entries)),
    Effect.orElseSucceed(() => new Map<string, BackOrigin>()),
    Effect.runSync,
  )

const storeOrigins = () =>
  Schema.encodeEffect(StoredOrigins)([...origins].slice(-maxStoredOrigins)).pipe(
    Effect.flatMap(value => Effect.try(() => setItem(storageKey, value))),
    Effect.ignore,
    Effect.runSync,
  )

let tracking = false

export const trackBackNavigation = (history: RouterHistory) => {
  if (tracking) {
    return
  }

  tracking = true
  origins = readStoredOrigins()
  let previous = history.location

  history.subscribe(({ location, action }) => {
    if (action.type === pushAction || action.type === replaceAction) {
      const origin =
        action.type === pushAction && location.pathname !== previous.pathname
          ? Option.some({ href: previous.href, index: previous.state.__TSR_index })
          : Option.fromNullishOr(origins.get(entryKey(previous)))

      origins.delete(entryKey(location))
      Option.map(origin, value => origins.set(entryKey(location), value))
      storeOrigins()
      listeners.forEach(listener => listener())
    }

    previous = location
  })
}

export const subscribeBackOrigins = (listener: () => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export const getBackOrigin = (location: HistoryEntry) => origins.get(entryKey(location))
