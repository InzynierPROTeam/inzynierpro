import { Uuid } from '@inzpro/domain/common/id'
import { CandidateKind, CandidateOrigin } from '@inzpro/domain/modules/candidates/candidate'
import { ExamReportBand } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'

const maximumDifficulty = 3
const maximumClaim = 20

export const ClaimFilters = Schema.Struct({
  kind: Schema.optionalKey(CandidateKind),
  batchId: Schema.optionalKey(Uuid),
  source: Schema.optionalKey(CandidateOrigin),
  documentId: Schema.optionalKey(Uuid),
  categoryId: Schema.optionalKey(Uuid),
  subcategoryId: Schema.optionalKey(Uuid),
  path: Schema.optionalKey(Schema.NonEmptyString),
  specialty: Schema.optionalKey(SpecializationCode),
  importance: Schema.optionalKey(
    Schema.Literals(['core', 'standard', 'supplementary', 'doubtful']),
  ),
  popularity: Schema.optionalKey(ExamReportBand),
  difficulty: Schema.optionalKey(Schema.Literals([1, 2, maximumDifficulty])),
  requiresDrawing: Schema.optionalKey(Schema.Boolean),
  requiresCalculation: Schema.optionalKey(Schema.Boolean),
  requiresExperience: Schema.optionalKey(Schema.Boolean),
  hasAnswer: Schema.optionalKey(Schema.Boolean),
  priority: Schema.optionalKey(Schema.Literals(['importance', 'popularity', 'oldest'])),
  limit: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maximumClaim })),
})
