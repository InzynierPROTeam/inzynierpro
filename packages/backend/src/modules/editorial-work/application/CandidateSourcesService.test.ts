import { expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'

import { CandidateSourcesService } from './CandidateSourcesService.js'
import { CandidateReader } from './ports/CandidateReader.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')

it.effect('keeps all linked sources for a revision', () =>
  Effect.gen(function* () {
    const candidateSourcesService = yield* CandidateSourcesService
    expect(yield* candidateSourcesService.forDraft(actorId)).toEqual([actorId])
  }).pipe(
    Effect.provide(
      CandidateSourcesService.layer.pipe(
        Layer.provide(
          Layer.mock(CandidateReader)({
            forDraft: id => Effect.succeed(id === actorId ? [actorId] : []),
          }),
        ),
      ),
    ),
  ),
)
