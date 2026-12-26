import { Redacted } from 'effect'

export const databaseNameOf = (url: Redacted.Redacted) =>
  new URL(Redacted.value(url)).pathname.slice(1)

export const templateNameOf = (url: Redacted.Redacted) => `${databaseNameOf(url)}_template`

export const workerDatabaseNameOf = (url: Redacted.Redacted, poolId: string) =>
  `${databaseNameOf(url)}_${poolId}`

export const withDatabaseName = (url: Redacted.Redacted, name: string) => {
  const renamed = new URL(Redacted.value(url))

  renamed.pathname = name

  return Redacted.make(renamed.href)
}
