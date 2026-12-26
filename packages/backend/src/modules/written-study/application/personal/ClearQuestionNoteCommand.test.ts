import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionRepository } from '../ports/PersonalQuestionRepository.js'
import * as ClearQuestionNoteCommand from './ClearQuestionNoteCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('ClearQuestionNoteCommand', () => {
  it.effect('clears the note and answers without one', () =>
    Effect.gen(function* () {
      const journal = makeJournal()
      const questionId = StudyFixtures.questionIdOf(1)

      const result = yield* ClearQuestionNoteCommand.execute({ userId, pathId, questionId }).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            Layer.mock(PersonalQuestionRepository)({
              clearNote: () => journal.note('clear note'),
            }),
          ),
        ),
      )

      expect(result).toEqual({ questionId, note: Option.none() })
      expect(journal.entries).toEqual(['clear note'])
    }),
  )
})
