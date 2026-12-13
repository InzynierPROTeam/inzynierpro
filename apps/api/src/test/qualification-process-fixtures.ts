import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  formalitiesProcessStagePhase,
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option, Random, Schema } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { ExamCalendarRepository } from '~api/modules/exam-calendar/application/exam-calendar.repository.js'
import { CalendarSession } from '~api/modules/exam-calendar/domain/exam-session.model.js'
import {
  type ProcessStageDateEntry,
  type ProcessStagePublication,
  ProcessScheduleRepository,
} from '~api/modules/qualification-process/application/process-schedule.repository.js'
import type { ProcessStage } from '~api/modules/qualification-process/domain/process-stage.model.js'

import { runFixture } from './run-fixture.js'

export const engineersGeneralChamber = GeneralChamberId.make('50000000-0000-4000-8000-000000000001')

export const dolnoslaskaEngineers = DistrictChamberId.make('51000000-0000-4000-8000-000000000001')

export const kujawskoPomorskaEngineers = DistrictChamberId.make(
  '51000000-0000-4000-8000-000000000002',
)

export const lubelskaEngineers = DistrictChamberId.make('51000000-0000-4000-8000-000000000003')

export const seededEngineerStage = {
  application: ProcessStageId.make('56000000-0000-4000-8000-000000000102'),
  admissionDecision: ProcessStageId.make('56000000-0000-4000-8000-000000000103'),
  examFee: ProcessStageId.make('56000000-0000-4000-8000-000000000104'),
  writtenExam: ProcessStageId.make('56000000-0000-4000-8000-000000000105'),
}

export const fixtureSessionWrittenAt = '2027-03-09T23:00:00.000Z'

const warsawDay = (day: string) => DateTime.makeUnsafe(`${day}T00:00:00.000+01:00`)

const stageDate = (
  examSessionId: ExamSessionId,
  stageId: ProcessStageId,
  overrides: Partial<ProcessStageDateEntry> = {},
): ProcessStageDateEntry => ({
  id: ProcessStageDateId.make(crypto.randomUUID()),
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
          const examCalendarRepository = yield* ExamCalendarRepository
          const processScheduleRepository = yield* ProcessScheduleRepository

          const session = yield* Schema.decodeEffect(CalendarSession)({
            id: crypto.randomUUID(),
            generalChamberId: engineersGeneralChamber,
            name: 'Test-only guide session',
            writtenAt: fixtureSessionWrittenAt,
            oralPlanningAt: '2027-03-20T08:00:00.000Z',
            selectionClosesAt: '2027-03-20T08:00:00.000Z',
            isConfirmed: true,
          })

          yield* examCalendarRepository.create(session)

          const hiddenStage: ProcessStage & ProcessStagePublication = {
            id: ProcessStageId.make(crypto.randomUUID()),
            generalChamberId: engineersGeneralChamber,
            code: ProcessStageCode.make(`hidden-${crypto.randomUUID()}`),
            name: 'Hidden stage',
            phase: formalitiesProcessStagePhase,
            description: paragraphs('Stage description'),
            sourceUrl: 'https://example.com/hidden',
            checkedAt: DateTime.makeUnsafe('2026-11-20T12:00:00.000Z'),
            sortOrder: yield* Random.nextIntBetween(-2_000_000_000, -1),
            published: false,
          }

          yield* processScheduleRepository.createStage(hiddenStage)

          const dates = [
            stageDate(session.id, seededEngineerStage.application, {
              endsAt: Option.some(warsawDay('2027-01-15')),
            }),
            stageDate(session.id, seededEngineerStage.application, {
              districtChamberId: Option.some(dolnoslaskaEngineers),
              startsAt: warsawDay('2027-01-10'),
              endsAt: Option.some(warsawDay('2027-01-25')),
              sourceUrl: 'https://example.com/district',
            }),
            stageDate(session.id, seededEngineerStage.admissionDecision, {
              districtChamberId: Option.some(kujawskoPomorskaEngineers),
            }),
            stageDate(session.id, seededEngineerStage.examFee, {
              startsAt: warsawDay('2027-02-01'),
              isConfirmed: false,
            }),
            stageDate(session.id, seededEngineerStage.writtenExam, {
              startsAt: warsawDay('2027-02-15'),
            }),
            stageDate(session.id, hiddenStage.id),
          ]

          for (const date of dates) {
            yield* processScheduleRepository.createStageDate(date)
          }

          return ExamSessionId.make(session.id)
        }),
      ),
    ),
  )
