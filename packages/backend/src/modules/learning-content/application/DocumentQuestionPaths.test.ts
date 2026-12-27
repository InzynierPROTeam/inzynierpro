import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { DocumentQuestionPaths } from './DocumentQuestionPaths.js'
import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'

const actorId = UserId.make('0198a000-0000-7000-8000-00000000000a')
const pathId = QualificationPathId.make('0198a000-0000-7000-8000-000000000040')
const documentId = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000010')
const questionId = WrittenQuestionId.make('0198a000-0000-7000-8000-000000000070')

describe('DocumentQuestionPaths', () => {
  it.effect('puts the questions of a new document on the path and records it', () => {
    const journal = makeJournal()

    const layer = DocumentQuestionPaths.layer.pipe(
      Layer.provide(
        Layer.mock(WrittenQuestionRepository)({
          assignDocuments: () => Effect.succeed([questionId]),
          addPathChanges: ({ changes }) =>
            journal.note(changes.map(change => `${change.change} ${change.pathId}`).join()),
        }),
      ),
    )

    return Effect.gen(function* () {
      yield* DocumentQuestionPaths.use(paths => paths.assign(actorId, pathId, [documentId]))

      expect(journal.entries).toEqual([`added ${pathId}`])
    }).pipe(Effect.provide(layer))
  })
})
