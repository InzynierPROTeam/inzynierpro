import { Uuid } from '@inzpro/domain/common/id'
import { CandidateOrigin } from '@inzpro/domain/modules/candidates/candidate'
import { CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import {
  EditorialImportance,
  EditorialPriority,
} from '@inzpro/domain/modules/candidates/editorial-filters'
import { QuestionDifficulty } from '@inzpro/domain/modules/learning-content/question-draft'
import { ExamReportBand } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'

export const EditorialFilters = Schema.Struct({
  kind: Schema.optionalKey(CandidateKind),
  documentId: Schema.optionalKey(Uuid),
  categoryId: Schema.optionalKey(Uuid),
  subcategoryId: Schema.optionalKey(Uuid),
  path: Schema.optionalKey(Schema.NonEmptyString),
  specialty: Schema.optionalKey(SpecializationCode),
  importance: Schema.optionalKey(EditorialImportance),
  popularity: Schema.optionalKey(ExamReportBand),
  difficulty: Schema.optionalKey(QuestionDifficulty),
  requiresDrawing: Schema.optionalKey(Schema.Boolean),
  requiresCalculation: Schema.optionalKey(Schema.Boolean),
  requiresExperience: Schema.optionalKey(Schema.Boolean),
  hasAnswer: Schema.optionalKey(Schema.Boolean),
  priority: Schema.optionalKey(EditorialPriority),
})

const maximumClaim = 20

export const ClaimFilters = Schema.Struct({
  ...EditorialFilters.fields,
  batchId: Schema.optionalKey(Uuid),
  source: Schema.optionalKey(CandidateOrigin),
  limit: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maximumClaim })),
})
