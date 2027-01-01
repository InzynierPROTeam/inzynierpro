import { expect } from '@effect/vitest'
import { Effect, Option, Layer } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { CandidateReader } from '../../application/ports/CandidateReader.js'
import { CandidateRepository } from '../../application/ports/CandidateRepository.js'
import { ageClaim, removeEditor } from '../../testing/CandidateStatements.js'
import * as SqlCandidateReader from './SqlCandidateReader.js'
import * as SqlCandidateRepository from './SqlCandidateRepository.js'

integration('SqlCandidateRepository', shared => {
  shared.layer(onTestDatabase(Layer.merge(SqlCandidateRepository.layer, SqlCandidateReader.layer)))(
    it => {
      it.effect('hands each candidate to only one concurrent claimant', () =>
        Effect.gen(function* () {
          const { userId } = yield* signedInVisitor
          const candidateRepository = yield* CandidateRepository

          const { batchId, candidates } = yield* candidateRepository.submit({
            origin: 'manual',
            label: 'Batch',
            candidates: [{ kind: 'oral', question: 'Test?', metadata: {} }],
          })

          const claim = candidateRepository.claim(userId, { batchId, limit: 5 }, 'claimed')
          const batches = yield* Effect.all([claim, claim], { concurrency: 'unbounded' })
          expect(batches.flat()).toMatchObject([{ id: candidates[0].id, status: 'claimed' }])
        }),
      )

      it.effect('returns expired claims to the pool on read and during the worker sweep', () =>
        Effect.gen(function* () {
          const { userId } = yield* signedInVisitor
          const candidateRepository = yield* CandidateRepository
          const candidateReader = yield* CandidateReader

          const { batchId, candidates } = yield* candidateRepository.submit({
            origin: 'manual',
            label: 'Expiry',
            candidates: [{ kind: 'oral', question: 'Test?', metadata: {} }],
          })

          const { id } = candidates[0]
          yield* candidateRepository.claim(userId, { batchId, limit: 1 }, 'claimed')
          yield* (yield* ageClaim)(id)
          yield* candidateRepository.expire('new')
          expect(Option.getOrThrow(yield* candidateReader.find(id)).status).toBe('new')
          yield* candidateRepository.claim(userId, { batchId, limit: 1 }, 'claimed')
          yield* (yield* ageClaim)(id)
          yield* candidateRepository.expire('new')
          expect(
            (yield* candidateReader.history(id, {})).data.filter(row => row.status === 'new'),
          ).toHaveLength(2)
        }),
      )

      it.effect('only the claimant can resolve a live claim through MCP', () =>
        Effect.gen(function* () {
          const { userId } = yield* signedInVisitor
          const other = yield* signedInVisitor
          const candidateRepository = yield* CandidateRepository

          const { batchId, candidates } = yield* candidateRepository.submit({
            origin: 'manual',
            label: 'Ownership',
            candidates: [{ kind: 'oral', question: 'Test?', metadata: {} }],
          })

          const { id } = candidates[0]
          yield* candidateRepository.claim(userId, { batchId, limit: 1 }, 'claimed')
          expect(
            yield* candidateRepository.decide(id, 'needs_review', ['claimed'], other.userId),
          ).toBe(false)
          expect(yield* candidateRepository.decide(id, 'needs_review', ['claimed'], userId)).toBe(
            true,
          )
        }),
      )

      it.effect('filters editorial material before limiting a claim', () =>
        Effect.gen(function* () {
          const { userId } = yield* signedInVisitor
          const candidateRepository = yield* CandidateRepository

          const { batchId } = yield* candidateRepository.submit({
            origin: 'manual',
            label: 'Filter',
            candidates: [
              { kind: 'oral', question: 'Other?', metadata: {} },
              {
                kind: 'oral',
                question: 'Target?',
                metadata: {
                  assessment: { requiresDrawing: false, difficulty: 2 },
                  answer: 'Answer',
                  statistics: { independentReports: 3 },
                },
              },
            ],
          })

          expect(
            yield* candidateRepository.claim(
              userId,
              {
                batchId,
                limit: 1,
                hasAnswer: true,
                requiresDrawing: false,
                difficulty: 2,
                popularity: 'medium',
              },
              'claimed',
            ),
          ).toMatchObject([{ question: 'Target?' }])
        }),
      )

      it.effect('merges evidence and preserves two distinct drafts for one candidate', () =>
        Effect.gen(function* () {
          const { userId } = yield* signedInVisitor
          const candidateRepository = yield* CandidateRepository
          const candidateReader = yield* CandidateReader

          const { batchId, candidates } = yield* candidateRepository.submit({
            origin: 'manual',
            label: 'Variants',
            candidates: [
              {
                kind: 'oral',
                question: 'Test?',
                metadata: { statistics: { independentReports: 3 } },
              },
              {
                kind: 'oral',
                question: 'Test?',
                metadata: { statistics: { independentReports: 2 } },
              },
            ],
          })

          yield* candidateRepository.claim(userId, { batchId, limit: 2 }, 'claimed')
          const ids = candidates.map(row => row.id)
          expect(
            yield* candidateRepository.convert(
              userId,
              ids,
              'oral',
              batchId,
              'converted',
              'Reviewed',
            ),
          ).toBe(true)
          expect(
            yield* candidateRepository.convert(
              userId,
              [candidates[0].id],
              'oral',
              userId,
              'converted',
              'Exception',
            ),
          ).toBe(true)
          expect(
            Option.getOrThrow(yield* candidateReader.find(candidates[0].id)).links,
          ).toHaveLength(2)
          expect(yield* candidateReader.forDraft(batchId)).toHaveLength(2)
        }),
      )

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
