import { expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import {
  actorId,
  publishingStubs,
  oralQuestion,
  oralQuestionId,
  oralRevisionId,
  version,
} from '../testing/PublishingStubs.js'
import { PublicationBatchReader } from './ports/PublicationBatchReader.js'
import * as PublishBatchCommand from './PublishBatchCommand.js'

it.effect(
  'publishes the oral revision and its work item and records the staff activity together',
  () => {
    const { layer, entries } = publishingStubs()

    return Effect.gen(function* () {
      yield* PublishBatchCommand.execute({
        actorId,
        kind: 'oral',
        groupId: oralQuestion.categoryId,
        drafts: [
          {
            questionId: oralQuestionId,
            revisionId: oralRevisionId,
            version,
            changeKind: Option.none(),
          },
        ],
      })
      expect(entries).toEqual([
        'begin',
        'lock access',
        'require content:publish',
        'publish',
        `publish fix ${oralRevisionId}`,
        'record publish_oral_draft',
        'commit',
      ])
    }).pipe(
      Effect.provide(
        Layer.merge(
          layer,
          Layer.mock(PublicationBatchReader)({ contains: () => Effect.succeed(true) }),
        ),
      ),
    )
  },
)
