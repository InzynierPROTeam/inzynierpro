import { describe, expect, it } from '@effect/vitest'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionRepository } from '../ports/PersonalQuestionRepository.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as SaveQuestionNoteCommand from './SaveQuestionNoteCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('SaveQuestionNoteCommand', () => {
  const questionId = StudyFixtures.questionIdOf(1)
  const text = QuestionNoteText.make('Remember')

  const note = {
    text,
    updatedAt: StudyFixtures.openedAt,
    questionRevisionId: StudyFixtures.revisionIdOf(1),
    refersToEarlierWording: false,
  }

  const run = (onPath: boolean) => {
    const journal = makeJournal()

    const command = SaveQuestionNoteCommand.execute({ userId, pathId, questionId, text }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudyMaterialReader)({ isPathQuestion: () => Effect.succeed(onPath) }),
          Layer.mock(PersonalQuestionRepository)({
            saveNote: () => Effect.as(journal.note('save note'), note),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('answers with the note as stored', () =>
    Effect.gen(function* () {
      expect(yield* run(true).command).toEqual({ questionId, note: Option.some(note) })
    }),
  )

  it.effect('refuses a question outside the path and stores nothing', () =>
    Effect.gen(function* () {
      const { journal, command } = run(false)

      expect((yield* Effect.flip(command))._tag).toBe('QuestionNotOnPath')
      expect(journal.entries).toEqual([])
    }),
  )
})
