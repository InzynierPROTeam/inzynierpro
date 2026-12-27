import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'

import * as fix from '../testing/BlueprintStubs.js'
import * as GetExamBlueprintOptionsQuery from './GetExamBlueprintOptionsQuery.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

const reading = GetExamBlueprintOptionsQuery.execute({ actorId: fix.actorId })

const world = ({ refused = false } = {}) =>
  Layer.mergeAll(
    fix.makeStaffJournal({ refused }).staff,
    Layer.mock(QualificationDirectory, { paths: Effect.succeed([]) }),
    Layer.mock(ExamBlueprintReader, {
      scopeDocuments: () =>
        Effect.succeed([{ pathId: fix.pathId, documentId: fix.lawId, title: 'Law' }]),
    }),
  )

describe('reading what an exam blueprint can be built from', () => {
  it.effect('lists the documents each path studies', () =>
    Effect.gen(function* () {
      expect(yield* reading).toEqual({
        paths: [],
        documents: [{ id: fix.lawId, title: 'Law', pathIds: [fix.pathId] }],
      })
    }).pipe(Effect.provide(world())),
  )

  it.effect('is refused to staff without the permission', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading))._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(world({ refused: true }))),
  )
})
