import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Ref } from 'effect'

import { userId } from '../testing/SubmissionSamples.js'
import { ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'
import { RedactionRepository } from './ports/RedactionRepository.js'
import { SubmissionReader } from './ports/SubmissionReader.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'
import { SubmissionsAccountData } from './SubmissionsAccountData.js'

describe('SubmissionsAccountData', () => {
  it.effect('forgets the feedback and keeps the submissions without their author', () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<ReadonlyArray<unknown>>([])
      const note = (...call: ReadonlyArray<unknown>) => Ref.update(calls, seen => [...seen, call])

      const written = yield* SubmissionsAccountData.use(submissionsAccountData =>
        submissionsAccountData.forgetAccount(userId),
      ).pipe(
        Effect.provide(
          SubmissionsAccountData.layer.pipe(
            Layer.provide(
              Layer.mergeAll(
                Layer.mock(SubmissionReader)({
                  findWithFreeText: id => note('texts', id).pipe(Effect.as([])),
                }),
                Layer.mock(RedactionRepository)({ purgeByAuthor: id => note('originals', id) }),
                Layer.mock(ExamFeedbackRepository)({ forget: id => note('feedback', id) }),
                Layer.mock(SubmissionRepository)({
                  lockByAuthor: id => note('lock', id),
                  anonymizeAuthor: id => note('submissions', id),
                }),
              ),
            ),
          ),
        ),
      )

      expect(yield* Ref.get(calls)).toEqual([
        ['feedback', userId],
        ['lock', userId],
        ['texts', userId],
        ['originals', userId],
        ['submissions', userId],
      ])
      expect(written).toEqual([])
    }),
  )
})
