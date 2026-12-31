import { expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'

import { CandidateConversions } from './CandidateConversions.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')

it.effect('preselects eligible recommendations and requires a reason to remove one', () =>
  Effect.gen(function* () {
    const candidateConversions = yield* CandidateConversions
    const selection = { candidateIds: [actorId] }
    const paths = yield* candidateConversions.paths(selection, 'oral', actorId, undefined)
    expect(paths).toEqual([actorId])
    expect(
      (yield* Effect.flip(candidateConversions.paths(selection, 'oral', actorId, [])))._tag,
    ).toBe('PathReviewRequired')
    expect(
      yield* candidateConversions.paths(
        { ...selection, pathReason: 'Different objective' },
        'oral',
        actorId,
        [],
      ),
    ).toEqual([])
  }).pipe(
    Effect.provide(
      CandidateConversions.layer.pipe(
        Layer.provide(
          Layer.mock(CandidateRepository)({
            recommendations: () => Effect.succeed([QualificationPathId.make(actorId)]),
          }),
        ),
      ),
    ),
  ),
)
