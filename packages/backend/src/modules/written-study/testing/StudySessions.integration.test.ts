import { expect } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { PageLimit } from '@inzpro/domain/common/pagination'
import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Layer, Option } from 'effect'
import { StreakActivityService } from '~backend/modules/streak/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import {
  addExamQuestion,
  examRuntime,
  publishExam,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { questionStatisticsOf, reviewCardOf } from '~backend/testing/WrittenStudyStatements.js'

import { StudySessionReader } from '../application/ports/StudySessionReader.js'
import * as SubmitAnswerCommand from '../application/SubmitAnswerCommand.js'
import * as StudyLearner from './StudyLearner.js'

const { studyLearner, learnerOn, refusalOf } = StudyLearner

const outcomeOf = <A, E extends { readonly _tag: string }, R>(request: Effect.Effect<A, E, R>) =>
  request.pipe(Effect.match({ onFailure: error => error._tag, onSuccess: () => 'accepted' }))

integration('a written study session', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('starts from the preview and is restored after a reload', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(3)
        const session = yield* learner.start(documentId)

        expect(session).toMatchObject({
          kind: 'study',
          status: 'active',
          progress: { total: 3, answered: 0, skipped: 0, percent: 0, currentQuestion: 1 },
          endedAt: null,
        })
        expect(yield* learner.read(session.id)).toEqual(session)
        expect(yield* learner.question(session.id, 1)).toMatchObject({
          questionId: questions[0]!.id,
          questionRevisionId: questions[0]!.revisionId,
          answer: null,
          explanationOpenedAt: null,
          noteOpenedAt: null,
          isWithdrawn: false,
          isFavorite: false,
          note: null,
        })
        expect(yield* learner.question(session.id, 4)).toBeNull()
      }),
    )

    it.effect('scores an answer, moves to the next open question and stays open', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(3)
        const session = yield* learner.start(documentId)

        const first = yield* learner.answer(session.id, 1)

        expect(first.question.answer).toMatchObject({ isCorrect: true, isAssisted: false })
        expect(first.session.progress).toMatchObject({ answered: 1, currentQuestion: 2 })

        const last = yield* learner.answer(session.id, 3, false)

        expect(last.question.answer).toMatchObject({ isCorrect: false })
        expect(last.session.progress).toMatchObject({ answered: 2, currentQuestion: 2 })
        expect(yield* learner.answer(session.id, 2)).toMatchObject({
          session: { status: 'active', progress: { answered: 3, percent: 100 } },
        })
        expect(yield* learner.preview({ documentId })).toMatchObject({
          questionSelection: 'covered',
          document: { completedQuestionCount: 3 },
        })
      }),
    )

    it.effect('returns the stored result for a retried answer and refuses another one', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)
        const first = yield* learner.answer(session.id, 1)
        const retried = yield* learner.answer(session.id, 1)

        expect(retried.awardedXp).toBe(0)
        expect(retried.question).toEqual(first.question)

        const changed = yield* Effect.flip(learner.answer(session.id, 1, false))

        expect(changed._tag).toBe('SessionAnswerAlreadySubmitted')
        expect((yield* learner.question(session.id, 1))!.answer).toEqual(first.question.answer)
      }),
    )

    it.effect('stores one of two concurrent answers, and both retries of the same one', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)
        const [first, second] = yield* learner.questions(session.id, 2)

        const answerOf = (question: typeof first, isCorrect: boolean) => ({
          questionRevisionId: question!.questionRevisionId,
          answerId: question!.answers.find(option => option.isCorrect === isCorrect)!.id,
        })

        const contested = yield* Effect.all(
          [
            outcomeOf(learner.submit(session.id, 1, answerOf(first, true))),
            outcomeOf(learner.submit(session.id, 1, answerOf(first, false))),
          ],
          { concurrency: 'unbounded' },
        )

        expect(contested.toSorted()).toEqual(['SessionAnswerAlreadySubmitted', 'accepted'])

        const retried = yield* Effect.all(
          [
            learner.submit(session.id, 2, answerOf(second, true)),
            learner.submit(session.id, 2, answerOf(second, true)),
          ],
          { concurrency: 'unbounded' },
        )

        expect(retried[0].question).toEqual(retried[1].question)
        expect(retried.filter(({ awardedXp }) => awardedXp > 0)).toHaveLength(1)
      }),
    )

    it.effect('refuses an option of another question or another revision', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)
        const [first, second] = yield* learner.questions(session.id, 2)

        expect(
          yield* Effect.all([
            refusalOf(
              learner.submit(session.id, 1, {
                questionRevisionId: first!.questionRevisionId,
                answerId: second!.answers[0]!.id,
              }),
            ),
            refusalOf(
              learner.submit(session.id, 1, {
                questionRevisionId: second!.questionRevisionId,
                answerId: first!.answers[0]!.id,
              }),
            ),
          ]),
        ).toEqual(['InvalidSessionAnswer', 'InvalidSessionAnswer'])
      }),
    )

    it.effect.each(['explanation', 'note'] as const)(
      'marks an answer assisted once after opening the %s',
      kind =>
        Effect.gen(function* () {
          const { learner, documentId, questions } = yield* studyLearner(1)

          yield* learner.saveNote(questions[0]!.id, 'Mind the unit')

          const session = yield* learner.start(documentId)
          const opened = yield* learner.open(session.id, 1, kind)
          const openedAt = kind === 'note' ? opened.noteOpenedAt : opened.explanationOpenedAt

          expect(openedAt).not.toBeNull()
          expect(yield* learner.open(session.id, 1, kind)).toEqual(opened)
          expect((yield* learner.answer(session.id, 1)).question.answer).toMatchObject({
            isAssisted: true,
          })
        }),
    )

    it.effect('records no opening of an empty note, and both openings when both are opened', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(2)

        yield* learner.saveNote(questions[1]!.id, 'Mind the unit')

        const session = yield* learner.start(documentId)

        expect((yield* learner.open(session.id, 1, 'note')).noteOpenedAt).toBeNull()
        expect((yield* learner.answer(session.id, 1)).question.answer).toMatchObject({
          isAssisted: false,
        })

        yield* learner.open(session.id, 2, 'note')

        const both = yield* learner.open(session.id, 2, 'explanation')

        expect(both.noteOpenedAt).not.toBeNull()
        expect(both.explanationOpenedAt).not.toBeNull()
      }),
    )

    it.effect('records no opening after the answer, in an ended session or once withdrawn', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(3)

        yield* Effect.forEach(questions, ({ id }) => learner.saveNote(id, 'Mind the unit'))

        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)
        yield* withdrawExamQuestion(questions[1]!.revisionId)

        const unopened = { noteOpenedAt: null, explanationOpenedAt: null }

        expect(yield* learner.open(session.id, 1, 'note')).toMatchObject(unopened)
        expect(yield* learner.open(session.id, 2, 'note')).toMatchObject(unopened)

        yield* learner.end(session.id)

        expect(yield* learner.open(session.id, 3, 'note')).toMatchObject(unopened)
      }),
    )

    it.effect('shows a withdrawn question, skips it and takes no answer for it', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(3)
        const session = yield* learner.start(documentId)

        yield* withdrawExamQuestion(questions[1]!.revisionId)

        const answered = yield* learner.answer(session.id, 1)

        expect(answered.session.progress).toMatchObject({
          total: 3,
          answered: 1,
          skipped: 1,
          percent: 50,
          currentQuestion: 3,
        })
        expect(yield* learner.question(session.id, 2)).toMatchObject({ isWithdrawn: true })

        const refused = yield* Effect.flip(learner.answer(session.id, 2))

        expect(refused._tag).toBe('SessionQuestionWithdrawn')

        yield* learner.answer(session.id, 3, false)
        yield* learner.end(session.id)

        expect(yield* learner.summary(session.id)).toMatchObject({
          result: { correct: 1, incorrect: 1, assisted: 0, correctPercent: 50 },
        })
      }),
    )

    it.effect('ends with a summary when every remaining question was withdrawn', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)

        yield* Effect.forEach(questions, question => withdrawExamQuestion(question.revisionId))

        expect(yield* learner.read(session.id)).toMatchObject({
          progress: { answered: 0, skipped: 2, percent: 0 },
        })

        yield* learner.end(session.id)

        expect(yield* learner.summary(session.id)).toMatchObject({
          status: 'ended',
          result: { correct: 0, incorrect: 0, assisted: 0, correctPercent: 0 },
        })
      }),
    )

    it.effect('keeps a scored answer whose revision was withdrawn afterwards', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)
        const answered = yield* learner.answer(session.id, 1)

        yield* withdrawExamQuestion(questions[0]!.revisionId)

        expect((yield* learner.question(session.id, 1))!.answer).toEqual(answered.question.answer)
        expect(yield* learner.read(session.id)).toMatchObject({
          progress: { answered: 1, skipped: 0 },
        })
      }),
    )

    it.effect('leaves the summary and results of an ended session unchanged by a withdrawal', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)
        yield* learner.end(session.id)

        const summary = yield* learner.summary(session.id)
        const results = yield* learner.results(session.id)

        yield* withdrawExamQuestion(questions[1]!.revisionId)

        expect(yield* learner.summary(session.id)).toEqual(summary)
        expect(yield* learner.results(session.id)).toEqual(results)
      }),
    )

    it.effect('either keeps the answer or skips the question when a withdrawal races it', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)

        const [answered] = yield* Effect.all(
          [
            outcomeOf(learner.answer(session.id, 1)),
            withdrawExamQuestion(questions[0]!.revisionId),
          ],
          { concurrency: 'unbounded' },
        )

        expect(['accepted', 'SessionQuestionWithdrawn']).toContain(answered)

        const { progress } = (yield* learner.read(session.id))!

        expect(progress.answered + progress.skipped).toBe(1)
      }),
    )

    it.effect('gives a summary and paged results only once the session is ended', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(3)
        const session = yield* learner.start(documentId)

        yield* learner.open(session.id, 1, 'explanation')
        yield* learner.answer(session.id, 1)
        yield* learner.answer(session.id, 2, false)

        expect(yield* learner.summary(session.id)).toBeNull()
        expect(yield* learner.results(session.id)).toEqual({ data: [], meta: { hasMore: false } })

        const ended = yield* learner.end(session.id)

        expect(ended.session).toMatchObject({ status: 'ended' })
        expect((yield* learner.end(session.id)).session).toEqual(ended.session)
        expect(yield* learner.summary(session.id)).toMatchObject({
          document: { id: documentId },
          result: { correct: 1, incorrect: 1, assisted: 1, correctPercent: 33 },
        })

        const limit = PageLimit.make(2)
        const first = yield* learner.results(session.id, { limit })

        const rest = yield* learner.results(session.id, {
          limit,
          cursor: first.meta.hasMore ? first.meta.nextCursor : undefined,
        })

        expect([...first.data, ...rest.data]).toEqual([
          { position: 1, answer: { isCorrect: true, isAssisted: true }, isWithdrawn: false },
          { position: 2, answer: { isCorrect: false, isAssisted: false }, isWithdrawn: false },
          { position: 3, answer: null, isWithdrawn: false },
        ])
      }),
    )

    it.effect('keeps the answers of an ended session and lets a new one answer again', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)
        const answered = yield* learner.answer(session.id, 1)

        yield* learner.end(session.id)

        const refused = yield* Effect.flip(learner.answer(session.id, 2))

        expect(refused._tag).toBe('StudySessionEnded')
        expect((yield* learner.question(session.id, 1))!.answer).toEqual(answered.question.answer)

        const next = yield* learner.start(documentId)

        expect(next.progress).toMatchObject({ total: 1, answered: 0 })

        yield* learner.answer(next.id, 1)
        yield* learner.end(next.id)

        const again = yield* learner.start(documentId)

        expect(yield* learner.preview({ documentId })).toMatchObject({
          questionSelection: 'covered',
        })
        expect(again.progress.total).toBe(2)
        expect((yield* learner.answer(again.id, 1)).question.answer).not.toBeNull()
      }),
    )

    it.effect('creates one unfinished session per document under concurrent starts', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(2)
        const offered = (yield* learner.preview({ documentId }))!

        const start = learner.study.StartSession({
          params: learner.path,
          payload: {
            documentId,
            questionCount: offered.settings.defaultQuestionCount,
            questionSelection: offered.questionSelection,
          },
        })

        const outcomes = yield* Effect.all([outcomeOf(start), outcomeOf(start)], {
          concurrency: 'unbounded',
        })

        expect(outcomes.toSorted()).toEqual(['StudySessionAlreadyStarted', 'accepted'])

        const session = (yield* learner.latest(documentId))!
        const before = yield* learner.questions(session.id, 2)
        const refused = yield* Effect.flip(start)

        expect(refused).toMatchObject({ sessionId: session.id, currentPosition: 1 })
        expect(yield* learner.questions(session.id, 2)).toEqual(before)
      }),
    )

    it.effect('keeps its pinned revisions and new sessions use the published ones', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const session = yield* learner.start(documentId)
        const pinned = (yield* learner.question(session.id, 1))!
        const added = yield* addExamQuestion(pathId, documentId)

        expect(yield* learner.question(session.id, 1)).toEqual(pinned)
        expect(yield* learner.read(session.id)).toMatchObject({ progress: { total: 1 } })

        yield* learner.end(session.id)

        const next = yield* learner.start(documentId)
        const drawn = yield* learner.questions(next.id, 2)

        expect(drawn.map(({ questionId }) => questionId)).toContain(added.id)
      }),
    )

    it.effect('leaves a session on a second document and each document keeps its own', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(2)
        const other = yield* StudyLearner.material(2)
        const first = yield* learner.start(documentId)
        const second = yield* learner.start(other.documentId)

        expect(yield* learner.latest()).toMatchObject({
          id: second.id,
          document: { id: other.documentId },
        })

        yield* learner.answer(first.id, 1)

        expect((yield* learner.latest())!.id).toBe(first.id)
        expect((yield* learner.latest(documentId))!.id).toBe(first.id)
        expect((yield* learner.latest(other.documentId))!.id).toBe(second.id)
      }),
    )

    it.effect('refuses empty, disallowed and outdated scopes', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(2)
        const empty = yield* StudyLearner.material(0)

        const start = (payload: Parameters<typeof learner.study.StartSession>[0]['payload']) =>
          learner.study.StartSession({ params: learner.path, payload })

        const offered = (yield* learner.preview({ documentId }))!
        const { questionSelection } = offered
        const questionCount = offered.settings.defaultQuestionCount

        yield* addExamQuestion(pathId, documentId)

        expect(
          yield* Effect.all([
            refusalOf(start({ documentId, questionCount, questionSelection })),
            refusalOf(start({ documentId: empty.documentId, questionCount, questionSelection })),
          ]),
        ).toEqual(['StaleSessionPreview', 'StaleSessionPreview'])
      }),
    )

    it.effect('stays private to its owner', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const stranger = yield* learnerOn(pathId)
        const session = yield* learner.start(documentId)

        expect(yield* stranger.read(session.id)).toBeNull()
        expect(yield* stranger.question(session.id, 1)).toBeNull()
        expect(yield* stranger.summary(session.id)).toBeNull()
        expect(yield* stranger.nextStep(session.id)).toBeNull()
        expect((yield* stranger.results(session.id)).data).toEqual([])
        expect(
          yield* Effect.all([
            refusalOf(stranger.end(session.id)),
            refusalOf(stranger.open(session.id, 1, 'explanation')),
            refusalOf(
              stranger.submit(session.id, 1, {
                questionRevisionId: (yield* learner.question(session.id, 1))!.questionRevisionId,
                answerId: (yield* learner.question(session.id, 1))!.answers[0]!.id,
              }),
            ),
          ]),
        ).toEqual(['StudySessionNotFound', 'SessionQuestionNotFound', 'SessionQuestionNotFound'])
      }),
    )

    it.effect('keeps the goal version it started under when the goal changes', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, configuration } = yield* studyLearner(2)
        const other = yield* StudyLearner.material(1)
        const studySessionReader = yield* StudySessionReader
        const session = yield* learner.start(documentId)
        const answered = yield* learner.answer(session.id, 1)

        yield* learner.client.Preparation.ChangeGoal({
          params: { qualificationPathId: pathId },
          payload: {
            examSessionId: configuration.examSessionId,
            oralExamDate: UtcIsoDateTime.make('2028-02-20T12:34:56.789Z'),
            expectedVersion: UserExamGoalVersion.make(1),
          },
        })

        const later = yield* learner.start(other.documentId)

        const goalVersionOf = (sessionId: StudySessionId) =>
          studySessionReader
            .find({ userId: learner.userId, pathId, sessionId })
            .pipe(Effect.map(found => Option.getOrThrow(found).goalVersion))

        expect([yield* goalVersionOf(session.id), yield* goalVersionOf(later.id)]).toEqual([1, 2])
        expect((yield* learner.question(session.id, 1))!.answer).toEqual(answered.question.answer)
        expect((yield* learner.answer(session.id, 2)).session.progress.answered).toBe(2)
      }),
    )

    it.effect('keeps the answer and coverage through an extension, a new goal and a restore', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, configuration } = yield* studyLearner(2)
        const path = { params: { qualificationPathId: pathId } }
        const session = yield* learner.start(documentId)
        const shown = (yield* learner.question(session.id, 1))!

        const payload = {
          questionRevisionId: shown.questionRevisionId,
          answerId: shown.answers.find(option => option.isCorrect)!.id,
        }

        const stored = yield* learner.submit(session.id, 1, payload)

        yield* learner.client.Preparation.ExtendPath(path)
        yield* learner.client.Preparation.ChangeGoal({
          ...path,
          payload: {
            examSessionId: configuration.examSessionId,
            oralExamDate: UtcIsoDateTime.make('2028-02-20T12:34:56.789Z'),
            expectedVersion: UserExamGoalVersion.make(2),
          },
        })
        yield* learner.client.Preparation.ArchivePath(path)
        yield* learner.client.Preparation.RestorePath(path)

        expect((yield* learner.question(session.id, 1))!.answer).toEqual(stored.question.answer)
        expect((yield* learner.read(session.id))!.progress).toEqual(stored.session.progress)
        expect(yield* learner.preview({ documentId })).toMatchObject({
          document: { completedQuestionCount: 1 },
        })
        expect(yield* learner.submit(session.id, 1, payload)).toEqual({
          ...stored,
          awardedXp: 0,
          rewards: { badges: [], roundReward: null },
        })
        expect((yield* learner.read(session.id))!.progress.answered).toBe(1)
      }),
    )

    it.effect('draws an exam question the same way as any other', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({ sections: [{ drawn: 1 }], passThreshold: 1 })
        const learner = yield* learnerOn(exam.pathId)
        const session = yield* learner.start(exam.sections[0]!.documentId)

        expect(session.progress.total).toBe(1)
      }),
    )

    it.effect('keeps nothing of an answer whose transaction fails, and takes a retry', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(2)
        const session = yield* learner.start(documentId)
        const shown = (yield* learner.question(session.id, 1))!
        const card = reviewCardOf(learner.userId, pathId, questions[0]!.id)

        const failed = yield* SubmitAnswerCommand.execute({
          userId: learner.userId,
          pathId,
          sessionId: session.id,
          position: shown.position,
          questionRevisionId: shown.questionRevisionId,
          answerId: shown.answers[0]!.id,
        }).pipe(
          Effect.provide(
            Layer.mock(StreakActivityService)({
              recordStreakAnswers: () =>
                Effect.fail(new InfrastructureError({ service: 'streak', cause: 'unavailable' })),
            }),
          ),
          Effect.flip,
        )

        expect(failed._tag).toBe('InfrastructureError')
        expect(yield* learner.read(session.id)).toEqual(session)
        expect((yield* learner.question(session.id, 1))!.answer).toBeNull()
        expect(yield* learner.preview({ documentId })).toMatchObject({
          document: { completedQuestionCount: 0 },
        })
        expect(yield* card).toEqual(Option.none())
        expect(yield* questionStatisticsOf(shown.questionRevisionId)).toEqual([])
        expect(yield* learner.client.LearningXp.GetLearningXp()).toMatchObject({ total: 0 })

        yield* learner.answer(session.id, 1)

        expect((yield* learner.read(session.id))!.progress.answered).toBe(1)
        expect(yield* questionStatisticsOf(shown.questionRevisionId)).toMatchObject([
          { answerCount: 1 },
        ])
      }),
    )
  })
})
