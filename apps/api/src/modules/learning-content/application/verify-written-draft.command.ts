import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { verifyWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'

import {
  DraftVerificationMismatch,
  UnavailableQuestionReference,
  UnlocatedQuestionReference,
} from '../domain/errors.js'
import {
  checksCurrentEditions,
  coversEssentialReferences,
  locatesEssentialReferences,
} from '../domain/question-verification.rules.js'
import type { DraftVerification, WrittenDraftRef } from '../domain/written-draft.model.js'
import { changeContent, lockWrittenQuestion, requireOpenDraft } from './content-editing.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'

export const verifyWrittenDraft = Effect.fn('LearningContent.verifyWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, verification: DraftVerification) =>
    changeContent(
      userId,
      contentVerifyPermission,
      verifyWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository

        yield* requireOpenDraft(yield* lockWrittenQuestion(target.questionId), target)

        const essential = yield* writtenDraftRepository.essentialReferences(target.revisionId)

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
          yield* writtenDraftRepository.recordReferenceVerification(target.revisionId, reference)
        }

        yield* writtenDraftRepository.recordVerification(target.revisionId, {
          verifierId: userId,
          verifiedAt: yield* DateTime.now,
          expertReasoning:
            verification.kind === expertVerification
              ? Option.some(verification.reasoning)
              : Option.none(),
        })
      }),
    ),
)
