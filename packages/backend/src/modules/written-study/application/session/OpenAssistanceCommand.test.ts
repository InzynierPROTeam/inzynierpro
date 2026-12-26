import { describe, expect, it } from '@effect/vitest'
import {
  noteAssistanceKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { WrittenStudySession } from '../../domain/session/WrittenStudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as OpenAssistanceCommand from './OpenAssistanceCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('OpenAssistanceCommand', () => {
  const run = (found: Option.Option<WrittenStudySession>) => {
    const journal = makeJournal()

    const command = OpenAssistanceCommand.execute({
      userId,
      pathId,
      sessionId: StudyFixtures.sessionId,
      position: SessionQuestionPosition.make(1),
      kind: noteAssistanceKind,
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          ApplicationFixtures.writtenView(journal),
          Layer.mock(StudySessionRepository)({
            find: () => Effect.succeed(found),
            save: (_, events) => journal.note(`save ${events.map(event => event._tag).join()}`),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('records the opened note under the learner lock', () =>
    Effect.gen(function* () {
      const { journal, command } = run(
        Option.some(
          StudyFixtures.studySession([StudyFixtures.sheetQuestion(1, { hasNote: true })]),
        ),
      )

      expect(yield* command).toEqual(ApplicationFixtures.storedQuestion)
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'save AssistanceOpened',
        'read question',
        'commit',
      ])
    }),
  )

  it.effect('refuses a session the learner does not have', () =>
    Effect.gen(function* () {
      const { journal, command } = run(Option.none())

      expect((yield* Effect.flip(command))._tag).toBe('SessionQuestionNotFound')
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )
})
