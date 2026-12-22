import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Context, Layer, DateTime, Effect, Option } from 'effect'

import {
  DraftVerificationMismatch,
  UnavailableQuestionReference,
  UnlocatedQuestionReference,
} from '../domain/errors.js'
import type {
  DraftVerification,
  EssentialReference,
  ReferenceVerification,
} from '../domain/question-draft.model.js'
import {
  checksCurrentEditions,
  coversEssentialReferences,
  locatesEssentialReferences,
} from '../domain/question-verification.rules.js'
import type { LearningContentWriteError } from './errors.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { WrittenDraftRepository } from './written-draft.repository.js'

type VerificationPersistence<RevisionId> = {
  readonly essentialReferences: (
    id: RevisionId,
  ) => Effect.Effect<ReadonlyArray<EssentialReference>, LearningContentWriteError>
  readonly recordReferenceVerification: (
    id: RevisionId,
    verification: ReferenceVerification,
  ) => Effect.Effect<void, LearningContentWriteError>
  readonly recordVerification: (
    id: RevisionId,
    verification: {
      readonly verifierId: UserId
      readonly verifiedAt: DateTime.Utc
      readonly expertReasoning: Option.Option<string>
    },
  ) => Effect.Effect<void, LearningContentWriteError>
}

export class DraftVerificationService extends Context.Service<
  DraftVerificationService,
  {
    readonly verifyWrittenDraft: (
      userId: UserId,
      revisionId: QuestionRevisionId,
      verification: DraftVerification,
    ) => Effect.Effect<
      void,
      | LearningContentWriteError
      | DraftVerificationMismatch
      | UnlocatedQuestionReference
      | UnavailableQuestionReference
    >
    readonly verifyOralDraft: (
      userId: UserId,
      revisionId: OralRevisionId,
      verification: DraftVerification,
    ) => Effect.Effect<
      void,
      | LearningContentWriteError
      | DraftVerificationMismatch
      | UnlocatedQuestionReference
      | UnavailableQuestionReference
    >
  }
>()('api/modules/learning-content/DraftVerificationService') {
  static readonly layer = Layer.effect(
    DraftVerificationService,
    Effect.gen(function* () {
      const oralDraftRepository = yield* OralDraftRepository
      const writtenDraftRepository = yield* WrittenDraftRepository

      const verifyQuestionDraft = Effect.fn('DraftVerificationService.verifyQuestionDraft')(
        function* <RevisionId extends QuestionRevisionId | OralRevisionId>(
          userId: UserId,
          revisionId: RevisionId,
          verification: DraftVerification,
          repository: VerificationPersistence<RevisionId>,
        ) {
          const essential = yield* repository.essentialReferences(revisionId)

          if (!coversEssentialReferences(verification, essential)) {
            return yield* new DraftVerificationMismatch()
          }

          if (!locatesEssentialReferences(essential)) {
            return yield* new UnlocatedQuestionReference()
          }

          if (!checksCurrentEditions(verification, essential)) {
            return yield* new UnavailableQuestionReference()
          }

          const checked = verification.kind === sourceVerification ? verification.references : []

          for (const reference of checked) {
            yield* repository.recordReferenceVerification(revisionId, reference)
          }

          yield* repository.recordVerification(revisionId, {
            verifierId: userId,
            verifiedAt: yield* DateTime.now,
            expertReasoning:
              verification.kind === expertVerification
                ? Option.some(verification.reasoning)
                : Option.none(),
          })
        },
      )

      return DraftVerificationService.of({
        verifyWrittenDraft: Effect.fn('DraftVerificationService.verifyWrittenDraft')(
          (userId, revisionId, verification) =>
            verifyQuestionDraft(userId, revisionId, verification, writtenDraftRepository),
        ),
        verifyOralDraft: Effect.fn('DraftVerificationService.verifyOralDraft')(
          (userId, revisionId, verification) =>
            verifyQuestionDraft(userId, revisionId, verification, oralDraftRepository),
        ),
      })
    }),
  )
}
