import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { examDocumentOutsidePath } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  firstExamBlueprintVersion,
  nextExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import {
  addExamDocument,
  assignBlueprint,
  examConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
  publishBlueprintVersion,
} from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamBlueprintPublication } from '../../application/ExamBlueprintPublication.js'
import { ExamBlueprintRepository } from '../../application/ports/ExamBlueprintRepository.js'
import { InvalidExamBlueprint } from '../../domain/MockExamErrors.js'

const newBlueprintId = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => ExamBlueprintId.make(id)),
  Effect.provide(SecureRandom.layerWebCrypto),
)

const draftOf = Effect.fnUntraced(function* (
  minutes: number,
  configuration: typeof examConfiguration = examConfiguration,
) {
  const pathId = yield* pathOf(configuration)

  return {
    durationMinutes: ExamDurationMinutes.make(minutes),
    passThreshold: QuestionCount.make(1),
    sections: [
      {
        name: ExamSectionName.make('First'),
        questionCount: QuestionCount.make(2),
        documentIds: [yield* addExamDocument(pathId)],
      },
      {
        name: ExamSectionName.make('Second'),
        questionCount: QuestionCount.make(1),
        documentIds: [yield* addExamDocument(pathId)],
      },
    ],
  }
})

const secondVersion = nextExamBlueprintVersion(firstExamBlueprintVersion)

integration('SqlExamBlueprintRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('creates a blueprint once, without versions or paths', () =>
      Effect.gen(function* () {
        const examBlueprintRepository = yield* ExamBlueprintRepository
        const blueprintId = yield* newBlueprintId

        yield* examBlueprintRepository.createIfMissing(blueprintId)
        yield* examBlueprintRepository.createIfMissing(blueprintId)

        expect(yield* examBlueprintRepository.latest(blueprintId)).toEqual(Option.none())
        expect(yield* examBlueprintRepository.assignedPaths(blueprintId)).toEqual([])
      }),
    )

    it.effect('keeps every version and answers with the latest one', () =>
      Effect.gen(function* () {
        const examBlueprintRepository = yield* ExamBlueprintRepository
        const blueprintId = yield* newBlueprintId
        const first = yield* draftOf(10)
        const second = yield* draftOf(30)

        yield* examBlueprintRepository.createIfMissing(blueprintId)
        yield* examBlueprintRepository.addVersion(blueprintId, firstExamBlueprintVersion, first)
        yield* examBlueprintRepository.addVersion(blueprintId, secondVersion, second)

        expect(yield* examBlueprintRepository.latest(blueprintId)).toEqual(
          Option.some({
            id: blueprintId,
            version: secondVersion,
            durationMinutes: 30,
            passThreshold: 1,
            sections: second.sections.map(({ documentIds, ...section }, index) => ({
              ...section,
              position: index + 1,
              documents: documentIds.map(id => ({ id, title: `Exam document ${id}` })),
            })),
          }),
        )
      }),
    )

    it.effect('moves a path to the blueprint assigned to it last', () =>
      Effect.gen(function* () {
        const examBlueprintRepository = yield* ExamBlueprintRepository
        const earlier = yield* newBlueprintId
        const later = yield* newBlueprintId
        const pathId = yield* pathOf(otherExamConfiguration)

        yield* examBlueprintRepository.createIfMissing(earlier)
        yield* examBlueprintRepository.createIfMissing(later)
        yield* examBlueprintRepository.assign(pathId, earlier)

        const assignedFirst = yield* examBlueprintRepository.assignedPaths(earlier)

        yield* examBlueprintRepository.assign(pathId, later)

        expect(assignedFirst).toEqual([pathId])
        expect(yield* examBlueprintRepository.assignedPaths(earlier)).toEqual([])
        expect(yield* examBlueprintRepository.assignedPaths(later)).toEqual([pathId])
      }),
    )

    it.effect('lists the documents of a path in the order they were attached', () =>
      Effect.gen(function* () {
        const examBlueprintRepository = yield* ExamBlueprintRepository
        const pathId = yield* pathOf(examConfiguration)
        const attached = [yield* addExamDocument(pathId), yield* addExamDocument(pathId)]

        const documentIds = yield* examBlueprintRepository.pathDocumentIds(pathId)

        expect(documentIds.slice(-attached.length)).toEqual(attached)
      }),
    )

    it.effect('numbers two publications of a blueprint made at once one after another', () =>
      Effect.gen(function* () {
        const examBlueprintPublication = yield* ExamBlueprintPublication
        const blueprintId = yield* newBlueprintId
        const draft = yield* draftOf(10)

        yield* publishBlueprintVersion(blueprintId, draft)

        const versions = yield* overlap(
          examBlueprintPublication.publishVersion(blueprintId, draft),
          publishBlueprintVersion(blueprintId, draft),
        )

        expect(versions).toEqual([secondVersion, ExamBlueprintVersion.make(3)])
      }),
    )

    it.effect('refuses a path that does not fit the version being published meanwhile', () =>
      Effect.gen(function* () {
        const examBlueprintPublication = yield* ExamBlueprintPublication
        const blueprintId = yield* newBlueprintId
        const pathId = yield* pathOf(examConfiguration)

        yield* publishBlueprintVersion(blueprintId, yield* draftOf(10))

        const [, refusal] = yield* overlap(
          examBlueprintPublication.publishVersion(
            blueprintId,
            yield* draftOf(10, otherExamConfiguration),
          ),
          assignBlueprint(blueprintId, pathId).pipe(Effect.flip),
        )

        expect(refusal).toEqual(new InvalidExamBlueprint({ reason: examDocumentOutsidePath }))
      }),
    )
  })
})
