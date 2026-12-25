import { expect } from '@effect/vitest'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { pathResetConfirmation } from '@inzpro/domain/modules/path-reset/path-reset'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { PathAssignments } from '~backend/modules/preparation/public.js'
import * as WrittenLearners from '~backend/modules/written-study/testing/StudyLearner.js'
import { archiveExamPath, examRuntime, publishExam } from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamCheck,
  addOralExamQuestion,
  oralExamConfiguration,
  otherOralExamConfiguration,
} from '~backend/testing/OralExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as ResetPathCommand from '../application/ResetPathCommand.js'

type Learner = Effect.Success<ReturnType<typeof WrittenLearners.learnerOn>>

const studyContent = Effect.gen(function* () {
  const written = yield* WrittenLearners.material(2, oralExamConfiguration)
  const categoryId = yield* addOralExamCategory()
  const oralQuestion = yield* addOralExamQuestion(written.pathId, categoryId, 1)

  yield* addOralExamCheck(oralQuestion, 'true_false')

  return { ...written, categoryId }
})

const studyEverything = Effect.fnUntraced(function* (
  learner: Learner,
  content: Effect.Success<typeof studyContent>,
) {
  const { client, path } = learner
  const written = yield* learner.start(content.documentId)

  yield* learner.answer(written.id, 1)
  yield* learner.mark(content.questions[0]!.id)

  const categoryId = content.categoryId

  const offered = (yield* client.OralStudy.GetOralSessionPreview({
    params: path,
    query: { categoryId },
  }))!

  const oral = yield* client.OralStudy.StartOralSession({
    params: path,
    payload: { categoryId, questionCount: offered.settings.defaultQuestionCount },
  })

  const session = { params: { ...path, sessionId: oral.id } }
  const first = { params: { ...session.params, position: SessionQuestionPosition.make(1) } }
  const shown = (yield* client.OralStudy.GetOralSessionQuestion(first))!

  yield* client.OralStudy.SubmitOralSelfAssessment({
    ...first,
    payload: { oralRevisionId: shown.oralRevisionId, selfAssessment: 'easy' },
  })
  yield* client.OralStudy.EndOralSession(session)
  yield* client.OralStudy.StartOralSessionQuiz({
    ...session,
    payload: { formats: ['true_false'] },
  })

  const finished = yield* client.MockExams.StartMockExamAttempt({ params: path })

  yield* client.MockExams.FinishMockExamAttempt({
    params: { ...path, attemptId: finished.id },
  })

  const unfinished = yield* client.MockExams.StartMockExamAttempt({ params: path })

  yield* learner.plan()

  return { writtenId: written.id, oralId: oral.id, attemptIds: [finished.id, unfinished.id] }
})

const learningOf = Effect.fnUntraced(function* (
  { client }: Learner,
  pathId: QualificationPathId,
  studied: Effect.Success<ReturnType<typeof studyEverything>>,
) {
  const path = { qualificationPathId: pathId }

  return {
    written: yield* client.Study.GetSession({
      params: { ...path, sessionId: studied.writtenId },
    }),
    oral: yield* client.OralStudy.GetOralSession({
      params: { ...path, sessionId: studied.oralId },
    }),
    attempts: yield* Effect.forEach(studied.attemptIds, attemptId =>
      client.MockExams.GetMockExamAttempt({ params: { ...path, attemptId } }),
    ),
    history: (yield* client.MockExams.GetMockExamHistory({ params: path, query: {} }))!.data,
  }
})

const earnedBy = Effect.fnUntraced(function* ({ client }: Learner) {
  return {
    xp: yield* client.LearningXp.GetLearningXp(),
    streak: yield* client.Streak.GetStreak(),
  }
})

const assignmentOf = Effect.fnUntraced(function* (learner: Learner) {
  const { path } = yield* learner.client.Preparation.GetPath({ params: learner.path })

  return path!
})

const reset = (learner: Learner, expectedVersion: UserQualificationPathVersion) =>
  learner.client.PathReset.ResetPath({
    params: learner.path,
    payload: { confirmation: pathResetConfirmation, expectedVersion },
  })

const roundLearner = Effect.gen(function* () {
  const content = yield* studyContent
  const learner = yield* WrittenLearners.learnerOn(content.pathId, oralExamConfiguration)

  return { ...content, learner }
})

integration('resetting the learning of one path', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('removes the learning of every kind and keeps what was earned', () =>
      Effect.gen(function* () {
        const content = yield* studyContent

        yield* publishExam({
          sections: [{ drawn: 1 }],
          passThreshold: 1,
          configuration: oralExamConfiguration,
        })

        const learner = yield* WrittenLearners.learnerOn(content.pathId, oralExamConfiguration)
        const stranger = yield* WrittenLearners.learnerOn(content.pathId, oralExamConfiguration)
        const studied = yield* studyEverything(learner, content)
        const strangerStudied = yield* studyEverything(stranger, content)
        const earned = yield* earnedBy(learner)
        const assignment = yield* assignmentOf(learner)
        const strangerLearning = yield* learningOf(stranger, content.pathId, strangerStudied)

        expect(yield* reset(learner, assignment.version)).toEqual({
          qualificationPathId: content.pathId,
          version: assignment.version + 1,
        })
        expect(yield* learningOf(learner, content.pathId, studied)).toEqual({
          written: null,
          oral: null,
          attempts: [null, null],
          history: [],
        })
        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 0 })
        expect(yield* learner.plan()).toMatchObject({ completedQuestionCount: 0 })
        expect(yield* learner.favoritesPreview()).toMatchObject({ favoriteQuestionCount: 1 })
        expect(yield* earnedBy(learner)).toEqual(earned)
        expect(yield* assignmentOf(learner)).toEqual({
          ...assignment,
          version: assignment.version + 1,
        })
        expect(yield* learningOf(stranger, content.pathId, strangerStudied)).toEqual(
          strangerLearning,
        )
      }),
    )

    it.effect('keeps the learning of the other path of the same learner', () =>
      Effect.gen(function* () {
        const here = yield* WrittenLearners.studyLearner(1, oralExamConfiguration)
        const elsewhere = yield* WrittenLearners.material(1, otherOralExamConfiguration)

        yield* here.learner.client.Preparation.CompleteOnboarding({
          payload: otherOralExamConfiguration,
        })

        const otherPath = { qualificationPathId: elsewhere.pathId }

        const offered = (yield* here.learner.client.Study.GetSessionPreview({
          params: otherPath,
          query: { documentId: elsewhere.documentId },
        }))!

        const session = yield* here.learner.client.Study.StartSession({
          params: otherPath,
          payload: {
            documentId: elsewhere.documentId,
            questionCount: offered.settings!.defaultQuestionCount,
            questionSelection: offered.questionSelection,
          },
        })

        const { version } = yield* assignmentOf(here.learner)

        yield* reset(here.learner, version)

        expect(
          yield* here.learner.client.Study.GetSession({
            params: { ...otherPath, sessionId: session.id },
          }),
        ).toMatchObject({ id: session.id })
      }),
    )

    it.effect('refuses a repeated reset and keeps the learning made after the first', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* WrittenLearners.studyLearner(
          2,
          oralExamConfiguration,
        )

        const { version } = yield* assignmentOf(learner)

        yield* reset(learner, version)

        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)

        expect(yield* WrittenLearners.refusalOf(reset(learner, version))).toBe('PathResetConflict')
        expect(yield* learner.read(session.id)).toMatchObject({ id: session.id })
        expect(yield* assignmentOf(learner)).toMatchObject({ version: version + 1 })
      }),
    )

    it.effect('refuses the second of two resets sent with the same version', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* WrittenLearners.studyLearner(1, oralExamConfiguration)
        const { version } = yield* assignmentOf(learner)

        const once = ResetPathCommand.execute({
          userId: learner.userId,
          pathId,
          expectedVersion: version,
        })

        const [, second] = yield* overlap(once, WrittenLearners.refusalOf(once))

        expect(second).toBe('StaleUserQualificationPath')
        expect(yield* assignmentOf(learner)).toMatchObject({ version: version + 1 })
      }),
    )

    it.effect('resets after an answer that is still being saved, and removes it too', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* WrittenLearners.studyLearner(
          2,
          oralExamConfiguration,
        )

        const session = yield* learner.start(documentId)
        const { version } = yield* assignmentOf(learner)

        yield* overlap(
          learner.answerBeyondRateLimit(session.id, 1),
          ResetPathCommand.execute({ userId: learner.userId, pathId, expectedVersion: version }),
        )

        expect(yield* learner.read(session.id)).toBeNull()
        expect(yield* learner.plan()).toMatchObject({ completedQuestionCount: 0 })
      }),
    )

    it.effect('leaves an answer sent during a reset without its session', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* WrittenLearners.studyLearner(
          2,
          oralExamConfiguration,
        )

        const session = yield* learner.start(documentId)
        const { version } = yield* assignmentOf(learner)

        const [, answer] = yield* overlap(
          ResetPathCommand.execute({ userId: learner.userId, pathId, expectedVersion: version }),
          Effect.result(learner.answer(session.id, 1)),
        )

        expect(answer._tag).toBe('Failure')
        expect(yield* learner.plan()).toMatchObject({ completedQuestionCount: 0 })
      }),
    )

    it.effect('resets after the other changes of the account', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* WrittenLearners.studyLearner(1, oralExamConfiguration)
        const { version } = yield* assignmentOf(learner)

        const [, result] = yield* overlap(
          UserLocks.use(userLocks => userLocks.lockUser(learner.userId)),
          ResetPathCommand.execute({ userId: learner.userId, pathId, expectedVersion: version }),
        )

        expect(result.version).toBe(version + 1)
      }),
    )

    it.effect('takes the path before it removes anything, so an exam goes on meanwhile', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* roundLearner

        yield* publishExam({
          sections: [{ drawn: 1 }],
          passThreshold: 1,
          configuration: oralExamConfiguration,
        })

        const attempt = yield* learner.client.MockExams.StartMockExamAttempt({
          params: learner.path,
        })

        const { version } = yield* assignmentOf(learner)

        yield* overlap(
          PathAssignments.use(pathAssignments =>
            pathAssignments.lockForShare(learner.userId, pathId),
          ),
          ResetPathCommand.execute({ userId: learner.userId, pathId, expectedVersion: version }),
          {
            whileWaiting: learner.client.MockExams.FlagAttemptQuestion({
              params: {
                ...learner.path,
                attemptId: attempt.id,
                position: AttemptQuestionPosition.make(1),
              },
              payload: { isFlagged: true },
            }).pipe(Effect.timeout('10 seconds')),
          },
        )

        expect(
          yield* learner.client.MockExams.GetMockExamAttempt({
            params: { ...learner.path, attemptId: attempt.id },
          }),
        ).toBeNull()
      }),
    )

    it.effect('earns no reward for a round completed again after a reset', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* roundLearner

        const completeRound = Effect.gen(function* () {
          yield* learner.coverOthers(documentId)

          const session = yield* learner.start(documentId)
          const answers = yield* learner.answerAll(session.id, session.progress.total)

          yield* learner.end(session.id)

          return answers.filter(({ rewards }) => rewards.roundReward !== null).length
        })

        expect(yield* completeRound).toBe(1)

        const { version } = yield* assignmentOf(learner)

        yield* reset(learner, version)

        expect(yield* completeRound).toBe(0)
      }),
    )

    it.effect('resets a path that was archived', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* WrittenLearners.studyLearner(1, oralExamConfiguration)
        const { version } = yield* assignmentOf(learner)

        yield* archiveExamPath(learner.userId, pathId)

        const result = yield* ResetPathCommand.execute({
          userId: learner.userId,
          pathId,
          expectedVersion: (yield* assignmentOf(learner)).version,
        })

        expect(result.version).toBeGreaterThan(version)
      }),
    )
  })
})
