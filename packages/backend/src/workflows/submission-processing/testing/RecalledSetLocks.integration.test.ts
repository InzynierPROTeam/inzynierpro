import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { RecalledQuestionText } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { recalledQuestionSets } from '~backend/database/tables/submissions.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { archiveExamPath, examConfiguration, examRuntime } from '~backend/testing/ExamContent.js'
import { lockTableWrites, overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as SubmitRecalledQuestionSetCommand from '../application/SubmitRecalledQuestionSetCommand.js'

const submissionOf = Effect.gen(function* () {
  const { userId, pathId } = yield* Learners.onboardedLearner(examConfiguration)
  const secureRandom = yield* SecureRandom.SecureRandom

  const submit = SubmitRecalledQuestionSetCommand.execute({
    userId,
    pathId,
    set: {
      submissionId: Uuid.make(yield* secureRandom.uuidV7()),
      context: {
        examSessionId: Learners.seededSession,
        districtChamberId: Option.none(),
        examPart: 'written',
        examDate: Option.none(),
      },
      items: [
        {
          text: RecalledQuestionText.make('Omów odbiór robót zanikających.'),
          wordingCertainty: 'verbatim',
          note: Option.none(),
        },
      ],
    },
  })

  return { userId, pathId, submit }
})

integration('the locks of a recalled question set', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuses a set sent while its path is being archived', () =>
      Effect.gen(function* () {
        const { userId, pathId, submit } = yield* submissionOf

        const [, refused] = yield* overlap(archiveExamPath(userId, pathId), Effect.flip(submit))

        expect(refused._tag).toBe('PathPermissionDenied')
      }),
    )

    it.effect('keeps a change of the account waiting until the set is received', () =>
      Effect.gen(function* () {
        const { userId, submit } = yield* submissionOf

        const [, [received]] = yield* overlapInTurn(
          lockTableWrites(recalledQuestionSets),
          submit,
          UserLocks.use(userLocks => userLocks.lockUser(userId)),
        )

        expect(received.set.items).toHaveLength(1)
      }),
    )
  })
})
