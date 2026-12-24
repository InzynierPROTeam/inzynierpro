import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { DateTime, Effect, Result } from 'effect'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

export const engineersChamber = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
export const seededSession = ExamSessionId.make('90000000-0000-7000-8000-000000000001')
export const architectsSession = ExamSessionId.make('90000000-0000-7000-8000-000000000002')

export const firstGoalVersion = UserExamGoalVersion.make(1)
export const firstPathVersion = UserQualificationPathVersion.make(1)
export const onePerPage = PageLimit.make(1)

export const tagOf = (result: Result.Result<unknown, { readonly _tag: string }>) =>
  Result.isFailure(result) ? result.failure._tag : 'done'

const catalogueId = (prefix: string, number: number) =>
  `${prefix}000000-0000-7000-8000-${String(number).padStart(12, '0')}`

export const configuration = (kind = 1, scope = 1) =>
  CompleteOnboardingPayload.make({
    specializationId: SpecializationId.make(catalogueId('60', 1)),
    qualificationKindId: QualificationKindId.make(catalogueId('70', kind)),
    qualificationScopeId: QualificationScopeId.make(catalogueId('80', scope)),
    accessScope: 'both',
    examSessionId: seededSession,
    oralExamDate: null,
  })

export const onboardedLearner = Effect.fnUntraced(function* (
  payload: CompleteOnboardingPayload = configuration(),
) {
  const visitor = yield* signedInVisitor

  const { qualificationPathId } = yield* visitor.client.Preparation.CompleteOnboarding({
    payload,
  })

  return { ...visitor, pathId: qualificationPathId, params: { qualificationPathId } }
})

export const addLaterSession = QualificationFixtures.addExamSession({
  generalChamberId: engineersChamber,
  name: 'Later session',
  isConfirmed: false,
  writtenAt: DateTime.makeUnsafe('2027-11-19T08:00:00.000Z'),
  oralPlanningAt: DateTime.makeUnsafe('2027-12-03T08:00:00.000Z'),
  selectionClosesAt: DateTime.makeUnsafe('2027-12-31T08:00:00.000Z'),
})
