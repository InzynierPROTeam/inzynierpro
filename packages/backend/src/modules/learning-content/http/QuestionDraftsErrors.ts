import {
  ChangeKindMismatch,
  QuestionImageUnknown,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'

export const questionImageUnknown = Effect.fail(new QuestionImageUnknown())

export const questionReferenceDocumentUnknown = Effect.fail(new QuestionReferenceDocumentUnknown())

export const questionReferenceUnavailable = Effect.fail(new QuestionReferenceUnavailable())

export const questionReferenceUnlocated = Effect.fail(new QuestionReferenceUnlocated())

export const changeKindMismatch = Effect.fail(new ChangeKindMismatch())
