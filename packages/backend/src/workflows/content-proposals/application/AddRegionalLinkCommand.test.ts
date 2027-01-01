import { expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer, Option } from 'effect'
import { RegionalLinks } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as AddRegionalLinkCommand from './AddRegionalLinkCommand.js'

it.effect('commits a standalone regional link without a draft save', () => {
  const recorder = fix.makeRecorder()

  return Effect.gen(function* () {
    yield* AddRegionalLinkCommand.execute({
      actorId: fix.actorId,
      link: {
        questionId: fix.oralId,
        districtChamberId: DistrictChamberId.make('51000000-0000-7000-8000-000000000001'),
        recalledSetId: Option.none(),
        sourceKind: Option.none(),
      },
    })
    expect(recorder.entries).toEqual(['begin', 'link', 'commit'])
  }).pipe(
    Effect.provide(
      Layer.merge(
        recorder.staff(),
        Layer.mock(RegionalLinks)({ add: recorder.answers('link', undefined) }),
      ),
    ),
  )
})
