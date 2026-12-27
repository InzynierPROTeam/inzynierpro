import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { PathScopeVersion } from '@inzpro/domain/modules/learning-content/path-scope'
import type {
  ReferenceDocumentKind,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { type Option, Schema } from 'effect'

import type { ScopeDocument } from './syllabi/SyllabusScopeRules.js'

export const StudiedPathScope = Schema.Struct({
  actsLabel: Schema.OptionFromNullOr(Schema.NonEmptyString),
  standardsLabel: Schema.OptionFromNullOr(Schema.NonEmptyString),
  namesActsSessions: Schema.Boolean,
  namesStandardsSessions: Schema.Boolean,
  namesLearnerActsSession: Schema.Boolean,
  namesLearnerStandardsSession: Schema.Boolean,
  learnerHasSession: Schema.Boolean,
})

export type StudiedPathScope = typeof StudiedPathScope.Type

export type ListStatus = {
  readonly listLabel: string
  readonly isCurrent: boolean
}

export type PathListStatuses = {
  readonly acts: Option.Option<ListStatus>
  readonly standards: Option.Option<ListStatus>
}

export type PathDocumentRecord = {
  readonly id: ReferenceDocumentId
  readonly abbreviation: string
  readonly title: string
}

export type AppliedScopeDocument = ScopeDocument & {
  readonly kind: ReferenceDocumentKind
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
