import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { DateTime, Effect, Option } from 'effect'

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

export const verifyQuestionDraft = Effect.fn('LearningContent.verifyQuestionDraft')(function* <
  RevisionId extends QuestionRevisionId | OralRevisionId,
>(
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
})
