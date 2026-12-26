import type { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Data } from 'effect'

import type { KnowledgeCheckDraft } from './KnowledgeCheck.js'

export type KnowledgeCheckEvent = Data.TaggedEnum<{
  CheckCreated: { readonly oralRevisionId: OralRevisionId }
  DraftOpened: {
    readonly sourceRevisionId: OralKnowledgeCheckRevisionId
    readonly oralRevisionId: OralRevisionId
  }
  DraftResumed: { readonly draft: KnowledgeCheckDraft }
  DraftSaved: {
    readonly revisionId: OralKnowledgeCheckRevisionId
    readonly oralRevisionId: OralRevisionId
  }
  RevisionPublished: {
    readonly revisionId: OralKnowledgeCheckRevisionId
    readonly oralRevisionId: OralRevisionId
  }
  DraftDiscarded: { readonly revisionId: OralKnowledgeCheckRevisionId }
  CheckRemoved: {}
  RevisionWithdrawn: {
    readonly revisionId: OralKnowledgeCheckRevisionId
    readonly reason: string
  }
  CheckReapproved: {
    readonly sourceRevisionId: OralKnowledgeCheckRevisionId
    readonly oralRevisionId: OralRevisionId
  }
}>

export const KnowledgeCheckEvent = Data.taggedEnum<KnowledgeCheckEvent>()
