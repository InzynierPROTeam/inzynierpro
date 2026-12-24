import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { EditorialReader } from '../../application/ports/EditorialReader.js'
import * as Editors from '../../testing/Editors.js'
import * as PublishedQuestions from '../../testing/PublishedQuestions.js'
import * as SqlEditorialReader from './SqlEditorialReader.js'

const subjects = SqlEditorialReader.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlEditorialReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('finds questions by id and previews the named revisions', () =>
      Effect.gen(function* () {
        const editorialReader = yield* EditorialReader
        const { written, oral } = yield* PublishedQuestions.citingQuestions

        const found = yield* editorialReader.search({ search: written.questionId.toUpperCase() })

        const previews = yield* editorialReader.previews([written.revisionId, oral.revisionId], [])

        expect(found.data).toMatchObject([{ id: written.questionId }])
        expect(previews).toHaveLength(2)
        expect(previews).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ questionId: written.questionId, current: true }),
            expect.objectContaining({ questionId: oral.questionId, current: true }),
          ]),
        )
      }),
    )
  })
})
