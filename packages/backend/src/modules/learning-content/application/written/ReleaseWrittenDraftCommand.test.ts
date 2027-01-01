import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import { releaseWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as fix from '../../testing/EditingStubs.js'
import { DraftReviewRepository } from '../ports/DraftReviewRepository.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'
import * as ReleaseWrittenDraftCommand from './ReleaseWrittenDraftCommand.js'

const world = (released: Option.Option<{ failedReview: boolean }>) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(StaffAccess, { require: recorder.answers('require more', undefined) }),
    Layer.mock(DraftReviewRepository, { release: recorder.answers('release', released) }),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.writtenQuestion)),
    }),
  )

  return { recorder, layer }
}

const release = ReleaseWrittenDraftCommand.execute({
  actorId: fix.actorId,
  target: { questionId: fix.writtenId, revisionId: fix.writtenDraftId, version: fix.version },
  reason: 'Source located.',
})

describe('releasing a held written draft', () => {
  it.effect('lets an editor release one waiting for correction', () => {
    const { recorder, layer } = world(Option.some({ failedReview: true }))

    return Effect.gen(function* () {
      yield* release

      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestion',
        'release',
        `activity ${releaseWrittenDraftOperation} ${fix.writtenId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('asks for the verify permission for one waiting for verification', () => {
    const { recorder, layer } = world(Option.some({ failedReview: false }))

    return Effect.gen(function* () {
      yield* release

      expect(recorder.calls.get('require more')).toEqual([fix.actorId, contentVerifyPermission])
    }).pipe(Effect.provide(layer))
  })

  it.effect('is refused for a draft that is not held', () => {
    const { recorder, layer } = world(Option.none())

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(release)

      expect(refused._tag).toBe('StaleDraft')
      expect(recorder.entries).toContain('rollback')
    }).pipe(Effect.provide(layer))
  })
})
