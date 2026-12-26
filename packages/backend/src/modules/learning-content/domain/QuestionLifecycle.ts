import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { Option } from 'effect'

export type DraftRevision<RevisionId> = {
  readonly revisionId: RevisionId
  readonly version: QuestionDraftVersion
}

export type QuestionLifecycle<RevisionId> = {
  readonly currentRevisionId: RevisionId
  readonly substantiveRevisionId: RevisionId
  readonly published: boolean
  readonly withdrawn: boolean
  readonly draft: Option.Option<DraftRevision<RevisionId> & { readonly verified: boolean }>
}

export type RevisionPublication = {
  readonly published: boolean
  readonly withdrawn: boolean
}
