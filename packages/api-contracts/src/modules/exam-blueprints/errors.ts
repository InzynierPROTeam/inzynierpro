import { InvalidExamBlueprintReason } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class ManagedExamBlueprintNotFound extends Schema.TaggedError<
  ManagedExamBlueprintNotFound,
  { readonly brand: unique symbol }
>()(
  'ManagedExamBlueprintNotFound',
  contractError('managed_exam_blueprint_not_found', 'The requested exam blueprint was not found.'),
  NotFoundAnnotations(),
) {}

export class ExamBlueprintRefused extends Schema.TaggedError<
  ExamBlueprintRefused,
  { readonly brand: unique symbol }
>()(
  'ExamBlueprintRefused',
  {
    ...contractError('exam_blueprint_refused', 'The exam blueprint is not valid.'),
    reason: InvalidExamBlueprintReason,
  },
  ConflictAnnotations(),
) {}
