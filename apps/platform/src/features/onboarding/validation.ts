import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'

import { maxOnboardingStep } from './config'

export const OnboardingSearch = Schema.Struct({
  specjalnosc: Schema.optional(SpecializationId),
  rodzaj: Schema.optional(QualificationKindId),
  zakres: Schema.optional(QualificationScopeId),
  krok: Schema.optional(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maxOnboardingStep })),
  ),
  egzamin: Schema.optional(ExamAccessScope),
  sesja: Schema.optional(ExamSessionId),
})

export type OnboardingSearch = typeof OnboardingSearch.Type
