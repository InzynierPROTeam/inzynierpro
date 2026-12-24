import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { Data, type DateTime, type Option } from 'effect'

import type { ReferenceVerification } from './QuestionDraft.js'

export type QuestionLifecycleEvent<RevisionId> = Data.TaggedEnum<{
  DraftOpened: { readonly sourceRevisionId: RevisionId }
  DraftResumed: {
    readonly draft: { readonly revisionId: RevisionId; readonly version: QuestionDraftVersion }
  }
  DraftSaved: { readonly revisionId: RevisionId }
  DraftVerified: {
    readonly revisionId: RevisionId
    readonly references: ReadonlyArray<ReferenceVerification>
    readonly verifierId: UserId
    readonly verifiedAt: DateTime.Utc
    readonly expertReasoning: Option.Option<string>
  }
  RevisionPublished: {
    readonly revisionId: RevisionId
    readonly changeKind: RecordedChangeKind
    readonly substantiveRevisionId: RevisionId
  }
  DraftDiscarded: { readonly revisionId: RevisionId }
  QuestionRemoved: {}
  RevisionWithdrawn: { readonly revisionId: RevisionId; readonly reason: string }
}>

interface QuestionLifecycleEventDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: QuestionLifecycleEvent<this['A']>
}

export const QuestionLifecycleEvent = Data.taggedEnum<QuestionLifecycleEventDefinition>()
