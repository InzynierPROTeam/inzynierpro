import { expect } from '@effect/vitest'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { GuidelinesReader } from '../../application/ports/GuidelinesReader.js'
import { GuidelinesRepository } from '../../application/ports/GuidelinesRepository.js'
import { guidelinesContent } from '../../testing/GuidelinesSamples.js'
import * as SqlGuidelinesReader from './SqlGuidelinesReader.js'
import * as SqlGuidelinesRepository from './SqlGuidelinesRepository.js'

const adapters = Layer.merge(SqlGuidelinesReader.layer, SqlGuidelinesRepository.layer)

integration('SqlGuidelinesRepository', shared => {
  shared.layer(onTestDatabase(adapters))(it => {
    it.effect('adds a version that becomes the latest one', () =>
      Effect.gen(function* () {
        const guidelinesRepository = yield* GuidelinesRepository
        const guidelinesReader = yield* GuidelinesReader

        const author = yield* signedInVisitor

        const latest = Option.getOrThrow(yield* guidelinesRepository.latestNumber('faq'))
        const number = GuidelinesVersionNumber.make(latest + 1)

        yield* guidelinesRepository.add({
          kind: 'faq',
          number,
          content: guidelinesContent('Dodane'),
          changeNote: 'Dodana',
          authorId: author.userId,
        })

        const added = Option.getOrThrow(yield* guidelinesReader.find({ kind: 'faq', number }))

        expect(yield* guidelinesRepository.latestNumber('faq')).toEqual(Option.some(number))
        expect(yield* guidelinesReader.findLatest('faq')).toEqual(Option.some(added))
        expect(added.content).toEqual(guidelinesContent('Dodane'))
        expect(Option.isSome(added.authorName)).toBe(true)
      }),
    )
  })
})
