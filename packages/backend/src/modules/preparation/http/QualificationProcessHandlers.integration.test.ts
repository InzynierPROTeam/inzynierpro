import { expect } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Effect } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { anonymousClient } from '~backend/modules/qualifications/testing/CatalogueVisitor.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as Learners from '../testing/Learners.js'

integration('qualification process endpoints', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('show the guide of the seeded stages with the own oral date', () =>
      Effect.gen(function* () {
        const oralExamDate = UtcIsoDateTime.make('2027-06-10T09:00:00.000Z')

        const { client, params } = yield* Learners.onboardedLearner({
          ...Learners.configuration(),
          oralExamDate,
        })

        const guide = yield* client.QualificationProcess.GetProcessGuide({ params })
        const oralExam = guide.stages.find(stage => stage.code === 'oral-exam')

        expect(guide.examSession.id).toBe(Learners.seededSession)
        expect(guide.stages.every(stage => stage.sourceUrl.startsWith('https://'))).toBe(true)
        expect(oralExam?.date).toMatchObject({ scope: 'personal', startsAt: oralExamDate })
      }),
    )

    it.effect('refuse guests, other learners and items of no list', () =>
      Effect.gen(function* () {
        const owner = yield* Learners.onboardedLearner()
        const stranger = yield* signedInVisitor
        const guest = yield* anonymousClient
        const { params } = owner
        const checklist = yield* owner.client.QualificationProcess.OpenChecklist({ params })

        const unknown = {
          params: {
            ...params,
            checklistId: checklist.id,
            itemId: ChecklistItemId.make('58000000-0000-7000-8000-000000000999'),
          },
        }

        const refusals = yield* Effect.all(
          [
            guest.QualificationProcess.OpenChecklist({ params }),
            stranger.client.QualificationProcess.GetProcessGuide({ params }),
            stranger.client.QualificationProcess.OpenChecklist({ params }),
            stranger.client.QualificationProcess.GetChecklistHistory({ params, query: {} }),
            stranger.client.QualificationProcess.TickChecklistItem(unknown),
            stranger.client.QualificationProcess.UntickChecklistItem(unknown),
            owner.client.QualificationProcess.TickChecklistItem(unknown),
            owner.client.QualificationProcess.UntickChecklistItem(unknown),
          ],
          { mode: 'result' },
        )

        expect(refusals.map(Learners.tagOf)).toEqual([
          'Unauthenticated',
          'PathAccessDenied',
          'PathAccessDenied',
          'PathAccessDenied',
          'PathAccessDenied',
          'PathAccessDenied',
          'ChecklistItemNotFound',
          'ChecklistItemNotFound',
        ])
      }),
    )
  })
})
