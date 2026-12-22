import { QuestionPathUnavailable } from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  QuestionDocumentNotFound,
  WrittenDraftConflict,
  WrittenDraftNotVerified,
  WrittenDraftVerificationMismatch,
  WrittenQuestionNotFound,
  WrittenRevisionNotWithdrawable,
} from '@inzpro/api-contracts/modules/written-content/errors'
import { Effect } from 'effect'

export const writtenQuestionNotFound = Effect.fail(new WrittenQuestionNotFound())

export const questionDocumentNotFound = Effect.fail(new QuestionDocumentNotFound())

export const questionPathUnavailable = Effect.fail(new QuestionPathUnavailable())

export const writtenDraftConflict = Effect.fail(new WrittenDraftConflict())

export const writtenDraftVerificationMismatch = Effect.fail(new WrittenDraftVerificationMismatch())

export const writtenDraftNotVerified = Effect.fail(new WrittenDraftNotVerified())

export const writtenRevisionNotWithdrawable = Effect.fail(new WrittenRevisionNotWithdrawable())
