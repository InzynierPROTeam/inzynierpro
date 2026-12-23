import { expect } from '@effect/vitest'
import { Percent } from '@inzpro/domain/common/percent'
import { ExamActiveSeconds } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect } from 'effect'
import { examRuntime, publishExam } from '~backend/testing/ExamContent.js'
import { dailyStatistics, scoreStatistics } from '~backend/testing/ExamStatisticsStatements.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamStatisticsRepository } from '../../application/ports/ExamStatisticsRepository.js'

const today = DateTime.makeUnsafe('2026-11-13T00:00:00.000Z')
const tomorrow = DateTime.makeUnsafe('2026-11-14T00:00:00.000Z')

const publishedBlueprint = publishExam({ sections: [{ drawn: 1 }], passThreshold: 1 }).pipe(
  Effect.map(({ blueprintId, version }) => ({ blueprintId, version })),
)

const finishedExam = (
  { blueprintId, version }: Effect.Success<typeof publishedBlueprint>,
  { studyDay = today, percent = 50, isPassed = false, activeSeconds = 60 } = {},
) =>
  ExamStatisticsRepository.use(repository =>
    repository.recordFinishedExam({
      blueprintId,
      blueprintVersion: version,
      studyDay,
      percent: Percent.make(percent),
      isPassed,
      activeSeconds: ExamActiveSeconds.make(activeSeconds),
    }),
  )

integration('SqlExamStatisticsRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('adds up the finished exams of a day and counts each score', () =>
      Effect.gen(function* () {
        const blueprint = yield* publishedBlueprint

        yield* finishedExam(blueprint)
        yield* finishedExam(blueprint, { isPassed: true, activeSeconds: 30 })
        yield* finishedExam(blueprint, { percent: 100, isPassed: true })
        yield* finishedExam(blueprint, { studyDay: tomorrow })

        expect(yield* dailyStatistics(blueprint)).toEqual([
          { studyDay: today, finishedCount: 3, passedCount: 2, activeSeconds: 150 },
          { studyDay: tomorrow, finishedCount: 1, passedCount: 0, activeSeconds: 60 },
        ])
        expect(yield* scoreStatistics(blueprint)).toEqual([
          { studyDay: today, percent: 50, attemptCount: 2 },
          { studyDay: today, percent: 100, attemptCount: 1 },
          { studyDay: tomorrow, percent: 50, attemptCount: 1 },
        ])
      }),
    )

    it.effect('loses neither of two exams recorded at once', () =>
      Effect.gen(function* () {
        const blueprint = yield* publishedBlueprint

        yield* overlap(finishedExam(blueprint), finishedExam(blueprint))

        expect(yield* dailyStatistics(blueprint)).toMatchObject([{ finishedCount: 2 }])
        expect(yield* scoreStatistics(blueprint)).toMatchObject([{ attemptCount: 2 }])
      }),
    )
  })
})
