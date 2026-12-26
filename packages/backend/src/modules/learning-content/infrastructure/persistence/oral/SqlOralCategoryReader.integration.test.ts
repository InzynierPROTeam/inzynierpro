import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { OralCategoryReader } from '../../../application/ports/OralCategoryReader.js'
import * as Editors from '../../../testing/Editors.js'
import { categoryWithDrafts } from '../../../testing/OralCategoryDrafts.js'

integration('the oral category reader', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('gives each category its paths and counts its questions', () =>
      Effect.gen(function* () {
        const { categoryId, pathId } = yield* categoryWithDrafts(['Pierwsze', 'Drugie'])
        const categories = yield* OralCategoryReader.use(reader => reader.categories)

        expect(categories.find(category => category.id === categoryId)).toMatchObject({
          questionCount: 2,
          paths: [{ pathId }],
        })
      }),
    )
  })
})
