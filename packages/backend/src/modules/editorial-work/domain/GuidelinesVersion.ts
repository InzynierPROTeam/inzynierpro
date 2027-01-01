import type {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { DateTime, Option } from 'effect'

export type GuidelinesVersionSummary = {
  readonly number: GuidelinesVersionNumber
  readonly changeNote: string
  readonly authorName: Option.Option<string>
  readonly createdAt: DateTime.Utc
}

export type GuidelinesVersion = GuidelinesVersionSummary & {
  readonly content: RichContent
}

export type NewGuidelinesVersion = {
  readonly kind: GuidelinesKind
  readonly number: GuidelinesVersionNumber
  readonly content: RichContent
  readonly changeNote: string
  readonly authorId: UserId
}
