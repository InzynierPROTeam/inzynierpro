import { describe, expect, it } from '@effect/vitest'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  examDocumentOutsidePath,
  examThresholdOutOfRange,
  type InvalidExamBlueprintReason,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  firstExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { type ExamBlueprint } from '../domain/ExamBlueprint.js'
import { InvalidExamBlueprint } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'
import { ExamBlueprintNotFound } from './MockExamApplicationErrors.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'

const blueprintId = ExamBlueprintId.make(AttemptFixtures.uuid(4))
const { pathId } = AttemptFixtures.attemptKey
const law = ReferenceDocumentId.make(AttemptFixtures.uuid(700))

const draft = {
  durationMinutes: ExamDurationMinutes.make(10),
  passThreshold: QuestionCount.make(1),
  sections: [
    {
      name: ExamSectionName.make('Law'),
      questionCount: QuestionCount.make(2),
      documentIds: [law],
    },
  ],
}

const published: ExamBlueprint = {
  id: blueprintId,
  version: ExamBlueprintVersion.make(3),
  durationMinutes: draft.durationMinutes,
  passThreshold: draft.passThreshold,
  sections: [
    {
      position: ExamSectionPosition.make(1),
      name: ExamSectionName.make('Law'),
      questionCount: QuestionCount.make(2),
      documents: [{ id: law, title: 'Law' }],
    },
  ],
}

const stored = (
  latest: Option.Option<ExamBlueprint>,
  documentsOnPath: ReadonlyArray<typeof law> = [law],
) => {
  const journal = makeJournal()

  const layer = ExamBlueprintPublication.layer.pipe(
    Layer.provide(
      Layer.mock(ExamBlueprintRepository)({
        createIfMissing: () => journal.note('create if missing'),
        lock: () => journal.note('lock'),
        latest: () => journal.note('read latest').pipe(Effect.as(latest)),
        assignedPaths: () => Effect.succeed([pathId]),
        pathDocumentIds: () => Effect.succeed(documentsOnPath),
        addVersion: (_, version) => journal.note(`add version ${version}`),
        assign: () => journal.note('assign'),
      }),
    ),
  )

  return { journal, layer }
}

const publication = ExamBlueprintPublication.useSync(service => service)

describe('ExamBlueprintPublication', () => {
  it.effect.each([
    { latest: Option.none(), version: firstExamBlueprintVersion },
    { latest: Option.some(published), version: ExamBlueprintVersion.make(4) },
  ])('publishes version $version under the lock of the blueprint', ({ latest, version }) => {
    const { journal, layer } = stored(latest)

    return Effect.gen(function* () {
      const service = yield* publication

      expect(yield* service.publishVersion(blueprintId, draft)).toBe(version)
      expect(journal.entries).toEqual([
        'create if missing',
        'lock',
        'read latest',
        `add version ${version}`,
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect.each<{
    readonly flaw: string
    readonly changes: Partial<typeof draft>
    readonly documentsOnPath: ReadonlyArray<typeof law>
    readonly reason: InvalidExamBlueprintReason
  }>([
    {
      flaw: 'an unreachable threshold',
      changes: { passThreshold: QuestionCount.make(3) },
      documentsOnPath: [law],
      reason: examThresholdOutOfRange,
    },
    {
      flaw: 'a document missing from an assigned path',
      changes: {},
      documentsOnPath: [],
      reason: examDocumentOutsidePath,
    },
  ])('publishes nothing with $flaw', ({ changes, documentsOnPath, reason }) => {
    const { journal, layer } = stored(Option.none(), documentsOnPath)

    return Effect.gen(function* () {
      const service = yield* publication

      const failure = yield* Effect.flip(
        service.publishVersion(blueprintId, { ...draft, ...changes }),
      )

      expect(failure).toEqual(new InvalidExamBlueprint({ reason }))
      expect(journal.entries).toEqual(['create if missing', 'lock'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('assigns the blueprint to a path that has its documents', () => {
    const { journal, layer } = stored(Option.some(published))

    return Effect.gen(function* () {
      const service = yield* publication

      yield* service.assign(blueprintId, pathId)

      expect(journal.entries).toEqual(['lock', 'read latest', 'assign'])
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    {
      refused: 'without a published version',
      latest: Option.none(),
      documentsOnPath: [law],
      failure: new ExamBlueprintNotFound(),
    },
    {
      refused: 'to a path without its documents',
      latest: Option.some(published),
      documentsOnPath: [],
      failure: new InvalidExamBlueprint({ reason: examDocumentOutsidePath }),
    },
  ])('assigns nothing $refused', ({ latest, documentsOnPath, failure }) => {
    const { journal, layer } = stored(latest, documentsOnPath)

    return Effect.gen(function* () {
      const service = yield* publication

      expect(yield* Effect.flip(service.assign(blueprintId, pathId))).toEqual(failure)
      expect(journal.entries).not.toContain('assign')
    }).pipe(Effect.provide(layer))
  })
})
