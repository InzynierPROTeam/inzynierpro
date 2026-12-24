import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  formalitiesProcessStagePhase,
  ProcessStageCode,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option, Random } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import {
  addExamSession,
  addProcessStage,
  addProcessStageDate,
  type NewProcessStageDate,
} from '~backend/testing/QualificationFixtures.js'

import { runFixture } from './RunFixture.js'

export const engineersGeneralChamber = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

export const dolnoslaskaEngineers = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')

export const kujawskoPomorskaEngineers = DistrictChamberId.make(
  '51000000-0000-7000-8000-000000000002',
)

export const lubelskaEngineers = DistrictChamberId.make('51000000-0000-7000-8000-000000000003')

export const seededEngineerStage = {
  application: ProcessStageId.make('56000000-0000-7000-8000-000000000102'),
  admissionDecision: ProcessStageId.make('56000000-0000-7000-8000-000000000103'),
  examFee: ProcessStageId.make('56000000-0000-7000-8000-000000000104'),
  writtenExam: ProcessStageId.make('56000000-0000-7000-8000-000000000105'),
}

export const fixtureSessionWrittenAt = '2027-03-09T23:00:00.000Z'

const warsawDay = (day: string) => DateTime.makeUnsafe(`${day}T00:00:00.000+01:00`)

const stageDate = (
  examSessionId: ExamSessionId,
  stageId: ProcessStageId,
  overrides: Partial<NewProcessStageDate> = {},
): NewProcessStageDate => ({
  stageId,
  examSessionId,
  districtChamberId: Option.none(),
  startsAt: warsawDay('2027-01-05'),
  endsAt: Option.none(),
  isConfirmed: true,
  sourceUrl: 'https://example.com/shared',
  checkedAt: DateTime.makeUnsafe('2026-11-20T12:00:00.000Z'),
  ...overrides,
})

export const createProcessGuideFixture = () =>
  runFixture(
    Transaction.use(transaction =>
      transaction.run(
        Effect.gen(function* () {
          const examSessionId = yield* addExamSession({
            generalChamberId: engineersGeneralChamber,
            name: 'Test-only guide session',
            writtenAt: DateTime.makeUnsafe(fixtureSessionWrittenAt),
            oralPlanningAt: DateTime.makeUnsafe('2027-03-20T08:00:00.000Z'),
            selectionClosesAt: DateTime.makeUnsafe('2027-03-20T08:00:00.000Z'),
            isConfirmed: true,
          })

          const hiddenStageId = yield* addProcessStage({
            generalChamberId: engineersGeneralChamber,
            code: ProcessStageCode.make(`hidden-${SecureRandom.uuidV7Unsafe()}`),
            name: 'Hidden stage',
            phase: formalitiesProcessStagePhase,
            description: paragraphs('Stage description'),
            sourceUrl: 'https://example.com/hidden',
            checkedAt: DateTime.makeUnsafe('2026-11-20T12:00:00.000Z'),
            sortOrder: yield* Random.nextIntBetween(-2_000_000_000, -1),
            published: false,
          })

          const dates = [
            stageDate(examSessionId, seededEngineerStage.application, {
              endsAt: Option.some(warsawDay('2027-01-15')),
            }),
            stageDate(examSessionId, seededEngineerStage.application, {
              districtChamberId: Option.some(dolnoslaskaEngineers),
              startsAt: warsawDay('2027-01-10'),
              endsAt: Option.some(warsawDay('2027-01-25')),
              sourceUrl: 'https://example.com/district',
            }),
            stageDate(examSessionId, seededEngineerStage.admissionDecision, {
              districtChamberId: Option.some(kujawskoPomorskaEngineers),
            }),
            stageDate(examSessionId, seededEngineerStage.examFee, {
              startsAt: warsawDay('2027-02-01'),
              isConfirmed: false,
            }),
            stageDate(examSessionId, seededEngineerStage.writtenExam, {
              startsAt: warsawDay('2027-02-15'),
            }),
            stageDate(examSessionId, hiddenStageId),
          ]

          for (const date of dates) {
            yield* addProcessStageDate(date)
          }

          return examSessionId
        }),
      ),
    ),
  )
