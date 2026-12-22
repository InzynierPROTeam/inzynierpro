import { QuestionPathUnavailable } from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  OralCategoryNotFound,
  OralDraftConflict,
  OralDraftContentInvalid,
  OralDraftNotVerified,
  OralDraftVerificationMismatch,
  OralQuestionNotFound,
  OralRevisionNotWithdrawable,
  OralStructureInvalid,
} from '@inzpro/api-contracts/modules/oral-content/errors'
import { Effect } from 'effect'

export const oralQuestionNotFound = Effect.fail(new OralQuestionNotFound())

export const oralCategoryNotFound = Effect.fail(new OralCategoryNotFound())

export const oralDraftConflict = Effect.fail(new OralDraftConflict())

export const oralDraftNotVerified = Effect.fail(new OralDraftNotVerified())

export const oralRevisionNotWithdrawable = Effect.fail(new OralRevisionNotWithdrawable())

export const oralStructureInvalid = Effect.fail(new OralStructureInvalid())

export const oralQuestionPathUnavailable = Effect.fail(
  new QuestionPathUnavailable({ message: 'A selected path does not include this oral category.' }),
)

export const oralDraftContentInvalid = Effect.fail(new OralDraftContentInvalid())

export const oralDraftVerificationMismatch = Effect.fail(new OralDraftVerificationMismatch())
