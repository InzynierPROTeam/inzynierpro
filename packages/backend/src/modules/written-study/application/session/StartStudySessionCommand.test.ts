import { describe, expect, it } from '@effect/vitest'
import {
  coveredQuestions,
  type SessionQuestionSelection,
  uncoveredQuestions,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as StartStudySessionCommand from './StartStudySessionCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('StartStudySessionCommand', () => {
  const run = ({
    found = true,
    selection = uncoveredQuestions,
    questionCount = 2,
  }: {
    readonly found?: boolean
    readonly selection?: SessionQuestionSelection
    readonly questionCount?: number
  } = {}) => {
    const journal = makeJournal()

    const command = StartStudySessionCommand.execute({
      userId,
      pathId,
      documentId: StudyFixtures.documentId,
      questionCount: ApplicationFixtures.count(questionCount),
      questionSelection: selection,
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          ApplicationFixtures.writtenView(journal),
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            document: () =>
              Effect.succeed(
                found ? Option.some(ApplicationFixtures.documentPool(2, 0)) : Option.none(),
              ),
            sessionCandidates: () =>
              Effect.succeed([ApplicationFixtures.candidate(1), ApplicationFixtures.candidate(2)]),
          }),
          Layer.mock(StudySessionRepository)({
            findUnfinished: () => Effect.succeedNone,
            create: session =>
              Effect.as(
                journal.note(`create ${session.questions.length} at goal ${session.goalVersion}`),
                StudyFixtures.sessionId,
              ),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('creates the session under the learner lock', () =>
    Effect.gen(function* () {
      const { journal, command } = run()

      expect(yield* command).toEqual(ApplicationFixtures.storedSession())
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'create 2 at goal 3',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect('refuses a document outside the path', () =>
    Effect.gen(function* () {
      const { command } = run({ found: false })

      expect((yield* Effect.flip(command))._tag).toBe('StudyDocumentNotFound')
    }),
  )

  const refusedScopes: ReadonlyArray<{
    readonly name: string
    readonly selection?: SessionQuestionSelection
    readonly questionCount?: number
  }> = [
    { name: 'another selection than the preview offered', selection: coveredQuestions },
    { name: 'a ApplicationFixtures.count the preview does not allow', questionCount: 1 },
  ]

  it.effect.each(refusedScopes)('refuses $name', changes =>
    Effect.gen(function* () {
      const { journal, command } = run(changes)

      expect((yield* Effect.flip(command))._tag).toBe('StaleSessionScope')
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )
})
