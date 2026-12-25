import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'

export type AssessmentStatistic = {
  readonly oralRevisionId: OralRevisionId
  readonly selfAssessment: OralSelfAssessment
  readonly studyDay: DateTimeUtc
}

export type CheckStatistic = {
  readonly knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId
  readonly isCorrect: boolean
  readonly studyDay: DateTimeUtc
}
