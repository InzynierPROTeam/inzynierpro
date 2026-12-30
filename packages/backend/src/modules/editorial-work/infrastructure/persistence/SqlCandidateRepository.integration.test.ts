import { expect } from '@effect/vitest'
import { Effect, Option, Layer } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { CandidateReader } from '../../application/ports/CandidateReader.js'
import { CandidateRepository } from '../../application/ports/CandidateRepository.js'
import { removeEditor } from '../../testing/CandidateStatements.js'
import * as SqlCandidateReader from './SqlCandidateReader.js'
import * as SqlCandidateRepository from './SqlCandidateRepository.js'

integration('SqlCandidateRepository', shared => {
  shared.layer(onTestDatabase(Layer.merge(SqlCandidateRepository.layer, SqlCandidateReader.layer)))(
    it => {
      it.effect('keeps decisions anonymous after the editor account is removed', () =>
        Effect.gen(function* () {
          const { userId: actorId } = yield* signedInVisitor
          const candidateRepository = yield* CandidateRepository

          const candidateReader = yield* CandidateReader

          const result = yield* candidateRepository.submit({
            origin: 'manual',
            label: 'Test',
            candidates: [{ kind: 'oral', question: 'Test?', metadata: {} }],
          })

          const { id } = result.candidates[0]
          yield* candidateRepository.record(actorId, id, { status: 'new' })
          yield* candidateRepository.decide(id, 'rejected', ['new'])
          yield* candidateRepository.record(actorId, id, { status: 'rejected', reason: 'outdated' })
          yield* (yield* removeEditor)(actorId)
          const history = yield* candidateReader.history(id, {})
          expect(history.data.map(event => event.actorId)).toEqual([Option.none(), Option.none()])
        }),
      )
    },
  )
})
