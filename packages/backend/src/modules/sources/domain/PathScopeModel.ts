import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { PathScopeVersion } from '@inzpro/domain/modules/learning-content/path-scope'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { type Option, Schema } from 'effect'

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

export type PathDocumentRecord = {
  readonly id: ReferenceDocumentId
  readonly abbreviation: string
  readonly title: string
}

export type PathScopeVersionRecord = {
  readonly version: PathScopeVersion
  readonly label: string
  readonly sessionIds: ReadonlyArray<ExamSessionId>
  readonly documents: ReadonlyArray<{
    readonly documentId: ReferenceDocumentId
    readonly depth: Option.Option<KnowledgeDepth>
    readonly partialScope: Option.Option<string>
  }>
}
