import { expect } from '@effect/vitest'
import { Cause, Effect, Exit } from 'effect'
import { contentRuleStatements } from '~backend/testing/ContentRuleStatements.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import * as SourceWorld from './SourceWorld.js'

const refusalOf = <A, E, R>(attempt: Effect.Effect<A, E, R>) =>
  Effect.exit(attempt).pipe(
    Effect.map(exit => (Exit.isFailure(exit) ? Cause.pretty(exit.cause) : 'accepted')),
  )

integration('a published edition', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('keeps its sections and relocations', () =>
      Effect.gen(function* () {
        const statements = yield* contentRuleStatements
        const documentId = yield* SourceWorld.storedDocument('immutable-sections')
        const editionId = yield* SourceWorld.storedEdition(documentId)

        yield* SourceWorld.storedSections(editionId)
        yield* statements.addRelocation({ editionId, from: 'art:5' })
        yield* SourceFixtures.publishEdition(editionId)

        const refusals = yield* Effect.forEach(
          [
            statements.rewriteSections(editionId),
            statements.deleteSections(editionId),
            statements.addSection(editionId),
            statements.addRelocation({ editionId, from: 'art:6' }),
            statements.rewriteRelocations(editionId),
            statements.deleteRelocations(editionId),
          ],
          refusalOf,
        )

        const immutable: unknown = expect.stringContaining('immutable')

        expect(refusals).toEqual(Array.from({ length: refusals.length }, () => immutable))
      }),
    )
  })
})
