import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DateTime, Duration, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import {
  addExamDocument,
  addExamQuestion,
  attachExamQuestion,
  examRuntime,
  pathOf,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamQuestion,
  oralExamConfiguration,
  otherOralExamConfiguration,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { MaterialUpdateReader } from '../../application/ports/MaterialUpdateReader.js'
import { MaterialUpdateRepository } from '../../application/ports/MaterialUpdateRepository.js'
import { MaterialUpdateRunId } from '../../domain/MaterialUpdate.js'

const limit = PageLimit.make(10)

integration('SqlMaterialUpdateReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('reads the events of a window and the questions recorded for it', () =>
      Effect.gen(function* () {
        const materialUpdateReader = yield* MaterialUpdateReader
        const materialUpdateRepository = yield* MaterialUpdateRepository
        const secureRandom = yield* SecureRandom.SecureRandom
        const pathId = yield* pathOf(oralExamConfiguration)
        const documentId = yield* addExamDocument(pathId)
        const before = yield* DateTime.now
        const written = yield* addExamQuestion(pathId, documentId)
        const oral = yield* addOralExamQuestion(pathId, yield* addOralExamCategory(), 1)

        yield* withdrawExamQuestion(written.revisionId)
        yield* withdrawOralExamQuestion(oral.revisionId)

        const update = Option.getOrThrow(
          yield* materialUpdateRepository.start(
            pathId,
            MaterialUpdateRunId.make(yield* secureRandom.uuidV7()),
            Duration.days(1),
          ),
        )

        const events = yield* materialUpdateReader.questionEvents(pathId, update.window)

        const kindsOf = (found: ReadonlyArray<{ questionId: string; kind: string }>, id: string) =>
          found.flatMap(event => (event.questionId === id ? [event.kind] : [])).toSorted()

        const earlier = yield* materialUpdateReader.questionEvents(pathId, {
          from: DateTime.subtract(before, { days: 3 }),
          until: DateTime.subtract(before, { days: 2 }),
        })

        expect(kindsOf(events.written, written.id)).toEqual(['initial', 'withdrawal'])
        expect(kindsOf(events.oral, oral.id)).toEqual(['initial', 'withdrawal'])

        const later = yield* materialUpdateReader.questionEvents(pathId, {
          from: update.window.until,
          until: DateTime.add(update.window.until, { days: 1 }),
        })

        expect(earlier).toEqual({ written: [], oral: [] })
        expect(later).toEqual({ written: [], oral: [] })

        const otherPathId = yield* pathOf(otherOralExamConfiguration)

        yield* attachExamQuestion(otherPathId, documentId, written.id)

        const recorded = { pathId, materialUpdateId: update.id }

        yield* materialUpdateRepository.recordChanges(update.id, {
          written: [{ questionId: written.id, change: 'withdrawn' }],
          oral: [{ questionId: oral.id, change: 'withdrawn' }],
        })

        expect(yield* materialUpdateReader.exists(recorded)).toBe(true)
        expect(
          yield* materialUpdateReader.exists({
            ...recorded,
            pathId: otherPathId,
          }),
        ).toBe(false)
        expect(
          (yield* materialUpdateReader.writtenQuestions(recorded, { limit })).data,
        ).toMatchObject([{ questionId: written.id, change: 'withdrawn', isWithdrawn: true }])
        expect((yield* materialUpdateReader.oralQuestions(recorded, { limit })).data).toMatchObject(
          [{ questionId: oral.id, change: 'withdrawn', isWithdrawn: true }],
        )
      }),
    )

    it.effect('reads what a new scope version brought and who studies it', () =>
      Effect.gen(function* () {
        const materialUpdateReader = yield* MaterialUpdateReader
        const materialUpdateRepository = yield* MaterialUpdateRepository
        const secureRandom = yield* SecureRandom.SecureRandom
        const pathId = yield* pathOf(oralExamConfiguration)
        const documentId = yield* addExamDocument(pathId)
        const question = yield* addExamQuestion(pathId, documentId)

        const learner = yield* Learners.onboardedLearner({
          ...oralExamConfiguration,
          accessScope: 'written',
        })

        const { id: versionId } = yield* SourceFixtures.narrowPathScope(pathId, documentId)

        const { window } = Option.getOrThrow(
          yield* materialUpdateRepository.start(
            pathId,
            MaterialUpdateRunId.make(yield* secureRandom.uuidV7()),
            Duration.days(1),
          ),
        )

        expect(yield* materialUpdateReader.scopeChanges(pathId, window)).toEqual([
          { versionId, written: [{ questionId: question.id, change: 'withdrawn' }], oral: [] },
        ])
        expect(yield* materialUpdateReader.studying(pathId, versionId, [learner.userId])).toEqual([
          learner.userId,
        ])
        expect(yield* materialUpdateReader.studying(pathId, versionId, [])).toEqual([])
      }),
    )

    it.effect('counts the questions on a document whose required part changed as updated', () =>
      Effect.gen(function* () {
        const materialUpdateReader = yield* MaterialUpdateReader
        const materialUpdateRepository = yield* MaterialUpdateRepository
        const secureRandom = yield* SecureRandom.SecureRandom
        const pathId = yield* pathOf(oralExamConfiguration)
        const documentId = yield* addExamDocument(pathId)
        const written = yield* addExamQuestion(pathId, documentId)

        const oral = yield* addOralExamQuestion(pathId, yield* addOralExamCategory(), 1, {
          referencedDocumentId: documentId,
        })

        const { id: versionId } = yield* SourceFixtures.limitPathScope(pathId, documentId)

        const { window } = Option.getOrThrow(
          yield* materialUpdateRepository.start(
            pathId,
            MaterialUpdateRunId.make(yield* secureRandom.uuidV7()),
            Duration.days(1),
          ),
        )

        expect(yield* materialUpdateReader.scopeChanges(pathId, window)).toContainEqual({
          versionId,
          written: [{ questionId: written.id, change: 'updated' }],
          oral: [{ questionId: oral.id, change: 'updated' }],
        })
      }),
    )
  })
})
