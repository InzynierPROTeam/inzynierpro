import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { otherExamConfiguration } from '~backend/testing/ExamContent.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OralCategoryReader } from '../../../application/ports/OralCategoryReader.js'
import { OralCategoryRepository } from '../../../application/ports/OralCategoryRepository.js'
import * as Editors from '../../../testing/Editors.js'
import { categoryWithDrafts } from '../../../testing/OralCategoryDrafts.js'

const details = { name: 'Instalacje', description: Option.some('Sieci i przyłącza.') }

const categoryOf = (id: string) =>
  OralCategoryReader.use(reader => reader.categories).pipe(
    Effect.map(categories => categories.find(category => category.id === id)),
  )

integration('the oral category repository', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('appends a category to a path, reorders the path and takes it off again', () =>
      Effect.gen(function* () {
        const oralCategoryRepository = yield* OralCategoryRepository
        const pathId = yield* pathOf(examConfiguration)
        const { id } = yield* oralCategoryRepository.create(details)

        yield* oralCategoryRepository.assign(pathId, id)
        yield* oralCategoryRepository.assign(pathId, id)

        const appended = yield* oralCategoryRepository.pathCategoryIds(pathId)

        const transaction = yield* Transaction

        yield* transaction.run(
          oralCategoryRepository.reorder(pathId, [id, ...appended.slice(0, -1)]),
        )

        expect(appended.at(-1)).toBe(id)
        expect((yield* oralCategoryRepository.pathCategoryIds(pathId))[0]).toBe(id)
        expect(yield* oralCategoryRepository.pathIds(id)).toEqual([pathId])

        yield* oralCategoryRepository.unassign(pathId, id)

        expect(yield* oralCategoryRepository.pathIds(id)).toEqual([])
      }),
    )

    it.effect('keeps independent root orders and one shared child order', () =>
      Effect.gen(function* () {
        const oralCategoryRepository = yield* OralCategoryRepository
        const first = yield* pathOf(examConfiguration)
        const second = yield* pathOf(otherExamConfiguration)
        const a = yield* oralCategoryRepository.create(details)
        const b = yield* oralCategoryRepository.create(details)
        const transaction = yield* Transaction
        yield* transaction.run(
          Effect.gen(function* () {
            for (const pathId of [first, second].toSorted()) {
              yield* oralCategoryRepository.lockPath(pathId)
              yield* oralCategoryRepository.assign(pathId, a.id)
              yield* oralCategoryRepository.assign(pathId, b.id)
            }

            const order = yield* oralCategoryRepository.pathCategoryIds(second)
            yield* oralCategoryRepository.reorder(second, [...order.slice(0, -2), b.id, a.id])
            yield* oralCategoryRepository.appendChild(a.id, 'Z')
            yield* oralCategoryRepository.appendChild(a.id, 'A')
          }),
        )
        expect(
          (yield* oralCategoryRepository.pathCategoryIds(first)).filter(
            id => id === a.id || id === b.id,
          ),
        ).toEqual([a.id, b.id])
        expect(
          (yield* oralCategoryRepository.pathCategoryIds(second)).filter(
            id => id === a.id || id === b.id,
          ),
        ).toEqual([b.id, a.id])
        expect((yield* categoryOf(a.id))?.children.map(child => child.name)).toEqual(['Z', 'A'])
      }),
    )
    it.effect('edits and removes a category, and knows one that holds questions', () =>
      Effect.gen(function* () {
        const oralCategoryRepository = yield* OralCategoryRepository
        const { categoryId } = yield* categoryWithDrafts(['Pytanie'])
        const { id } = yield* oralCategoryRepository.create(details)

        yield* oralCategoryRepository.edit(id, { name: 'Sieci', description: Option.none() })

        expect(yield* categoryOf(id)).toMatchObject({
          name: 'Sieci',
          description: Option.none(),
          questionCount: 0,
        })
        expect(yield* oralCategoryRepository.isUsed(id)).toBe(false)
        expect(yield* oralCategoryRepository.isUsed(categoryId)).toBe(true)

        yield* oralCategoryRepository.remove(id)

        expect(yield* oralCategoryRepository.lock(id)).toBe(false)
      }),
    )
  })
})
