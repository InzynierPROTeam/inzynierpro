import type { Uuid } from '@inzpro/domain/common/id'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { writtenCandidate, type CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  publishOralDraftOperation,
  publishWrittenDraftOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Schema, Effect, type Option } from 'effect'
import { WorkItems } from '~backend/modules/editorial-work/public.js'
import {
  WrittenQuestionDrafts,
  OralQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { PublicationBatchReader } from './ports/PublicationBatchReader.js'

export class PublicationSelectionChanged extends Schema.TaggedError<
  PublicationSelectionChanged,
  { readonly brand: unique symbol }
>()('PublicationSelectionChanged', {}) {}

type Input = {
  readonly actorId: UserId
  readonly kind: CandidateKind
  readonly groupId: Uuid
  readonly drafts: ReadonlyArray<{
    readonly questionId: Uuid
    readonly revisionId: Uuid
    readonly version: QuestionDraftVersion
    readonly changeKind: Option.Option<RevisionChangeKind>
  }>
}

export const execute = Effect.fn('EditorialPublishing.PublishBatchCommand.execute')(function* ({
  actorId,
  kind,
  groupId,
  drafts,
}: Input) {
  const transaction = yield* Transaction
  const staffAccess = yield* StaffAccess
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const oralQuestionDrafts = yield* OralQuestionDrafts
  const writtenQuestionDrafts = yield* WrittenQuestionDrafts
  const publicationBatchReader = yield* PublicationBatchReader

  yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess
      yield* staffAccess.require(actorId, contentPublishPermission)

      if (
        !(yield* publicationBatchReader.contains({
          kind,
          groupId,
          questionIds: drafts.map(draft => draft.questionId),
        }))
      ) {
        return yield* new PublicationSelectionChanged()
      }

      for (const { questionId, revisionId, version, changeKind } of drafts) {
        if (kind === writtenCandidate) {
          const target = {
            questionId: WrittenQuestionId.make(questionId),
            revisionId: QuestionRevisionId.make(revisionId),
            version,
          }

          yield* writtenQuestionDrafts.publish(target, changeKind)
          yield* workItems.publishFix(actorId, target)
          yield* staffChanges.record({
            actorId,
            operation: publishWrittenDraftOperation,
            resourceId: target.questionId,
          })
        } else {
          const target = {
            questionId: OralQuestionId.make(questionId),
            revisionId: OralRevisionId.make(revisionId),
            version,
          }

          yield* oralQuestionDrafts.publish(target, changeKind)
          yield* workItems.publishFix(actorId, target)
          yield* staffChanges.record({
            actorId,
            operation: publishOralDraftOperation,
            resourceId: target.questionId,
          })
        }
      }
    }),
  )
})
