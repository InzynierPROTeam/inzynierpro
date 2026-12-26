import { Schema } from 'effect'

export const StudiedPathScope = Schema.Struct({
  label: Schema.NonEmptyString,
  namesSessions: Schema.Boolean,
  namesLearnerSession: Schema.Boolean,
  learnerHasSession: Schema.Boolean,
})

export type StudiedPathScope = typeof StudiedPathScope.Type

export type PathScopeNotice = {
  readonly listLabel: string
}
