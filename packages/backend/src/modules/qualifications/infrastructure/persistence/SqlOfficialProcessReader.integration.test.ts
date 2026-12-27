import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  formalitiesProcessStagePhase,
  ProcessStageCode,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OfficialProcessReader } from '../../application/ports/OfficialProcessReader.js'
import { ProcessEditingRepository } from '../../application/ports/ProcessEditingRepository.js'
import * as Qualifications from '../../layers.js'

const engineers = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
const architects = GeneralChamberId.make('50000000-0000-7000-8000-000000000002')
const myDistrict = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
const otherDistrict = DistrictChamberId.make('51000000-0000-7000-8000-000000000002')
const sessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000001')
const otherSessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000003')

const checkedAt = DateTime.makeUnsafe('2026-11-20T12:00:00.000Z')

const addStage = (name: string, sortOrder: number, published = true) =>
  QualificationFixtures.addProcessStage({
    generalChamberId: engineers,
    code: ProcessStageCode.make(name),
    name,
    description: paragraphs(name),
    phase: formalitiesProcessStagePhase,
    sortOrder,
    published,
    sourceUrl: 'https://example.com/stage',
    checkedAt,
  })

const addDate = (
  stageId: Effect.Success<ReturnType<typeof addStage>>,
  source: string,
  {
    examSessionId = sessionId,
    districtChamberId = Option.none<DistrictChamberId>(),
  }: {
    readonly examSessionId?: ExamSessionId
    readonly districtChamberId?: Option.Option<DistrictChamberId>
  } = {},
) =>
  QualificationFixtures.addProcessStageDate({
    stageId,
    examSessionId,
    districtChamberId,
    startsAt: checkedAt,
    endsAt: Option.none(),
    isConfirmed: true,
    sourceUrl: source,
    checkedAt,
  })

const addItem = (text: string, sortOrder: number, published = true, carriesOver = true) =>
  QualificationFixtures.addChecklistItem({
    generalChamberId: engineers,
    stageId: Option.none(),
    text,
    sortOrder,
    carriesOver,
    published,
    sourceUrl: 'https://example.com/item',
    checkedAt,
  })

integration('SqlOfficialProcessReader', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('reads published stages in order with the shared and own district dates', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const officialProcessReader = yield* OfficialProcessReader
          const second = yield* addStage('second', -10)
          const first = yield* addStage('first', -20)
          const hidden = yield* addStage('hidden', -30, false)

          yield* addDate(first, 'shared')
          yield* addDate(first, 'mine', { districtChamberId: Option.some(myDistrict) })
          yield* addDate(first, 'theirs', { districtChamberId: Option.some(otherDistrict) })
          yield* addDate(second, 'other session', { examSessionId: otherSessionId })
          yield* addDate(hidden, 'hidden')

          const mine = yield* officialProcessReader.schedule(
            engineers,
            sessionId,
            Option.some(myDistrict),
          )

          const shared = yield* officialProcessReader.schedule(engineers, sessionId, Option.none())

          const elsewhere = yield* officialProcessReader.schedule(
            architects,
            sessionId,
            Option.none(),
          )

          const own = (schedule: typeof mine) =>
            schedule.dates
              .filter(date => date.stageId === first || date.stageId === second)
              .map(date => date.sourceUrl)
              .toSorted()

          expect(mine.stages.slice(0, 2).map(stage => stage.id)).toEqual([first, second])
          expect(mine.stages.map(stage => stage.id)).not.toContain(hidden)
          expect(own(mine)).toEqual(['mine', 'shared'])
          expect(mine.dates.map(date => date.stageId)).not.toContain(hidden)
          expect(own(shared)).toEqual(['shared'])
          expect(elsewhere.stages.map(stage => stage.id)).not.toContain(first)
          expect(own(elsewhere)).toEqual([])
        }),
      ),
    )

    it.effect('tells the district whose date was removed about it, and nobody else', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const officialProcessReader = yield* OfficialProcessReader
          const processEditingRepository = yield* ProcessEditingRepository
          const stage = yield* addStage('removed', -40)

          const removed = yield* addDate(stage, 'mine', {
            districtChamberId: Option.some(myDistrict),
          })

          yield* processEditingRepository.removeDate(removed, checkedAt)

          const scheduleOf = (district: DistrictChamberId) =>
            officialProcessReader.schedule(engineers, sessionId, Option.some(district))

          const mine = yield* scheduleOf(myDistrict)

          expect(mine.dates.map(date => date.stageId)).not.toContain(stage)
          expect(mine.removedDistrictDates).toContainEqual(
            expect.objectContaining({ stageId: stage, removedAt: Option.some(checkedAt) }),
          )
          expect((yield* scheduleOf(otherDistrict)).removedDistrictDates).toEqual([])
        }),
      ),
    )

    it.effect('reads the published checklist items of a chamber in order', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const officialProcessReader = yield* OfficialProcessReader
          const later = yield* addItem('later', -10)
          const earlier = yield* addItem('earlier', -20)
          const hidden = yield* addItem('hidden', -30, false)

          const items = (yield* officialProcessReader.checklistItems(engineers)).map(
            item => item.id,
          )

          expect(items.slice(0, 2)).toEqual([earlier, later])
          expect(items).not.toContain(hidden)
          expect(
            (yield* officialProcessReader.checklistItems(architects)).map(item => item.id),
          ).not.toContain(later)
        }),
      ),
    )

    it.effect('reads the items of a chamber whose ticks carry over, published or not', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const officialProcessReader = yield* OfficialProcessReader
          const published = yield* addItem('published', -10)
          const hidden = yield* addItem('hidden', -20, false)
          const bound = yield* addItem('bound', -30, true, false)
          const ids = yield* officialProcessReader.carryingOverItemIds(engineers)

          expect(ids).toContain(published)
          expect(ids).toContain(hidden)
          expect(ids).not.toContain(bound)
          expect(yield* officialProcessReader.carryingOverItemIds(architects)).not.toContain(
            published,
          )
        }),
      ),
    )
  })
})
