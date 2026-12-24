import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor } from '@inzpro/domain/common/pagination'
import { DailyQuestionCount } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { defaultDailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { otherOralExamConfiguration } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { platformOrigin, signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import { learnerOn, studyLearner } from '../testing/StudyLearner.js'

type Client = Effect.Success<typeof signedInVisitor>['client']

type Request = Effect.Effect<unknown, { readonly _tag: string }>

const unknownSessionId = OralStudySessionId.make(StudyFixtures.uuid(990))

const unknownCategoryId = OralQuestionCategoryId.make(StudyFixtures.uuid(991))

const unknownQuestionId = OralQuestionId.make(StudyFixtures.uuid(992))

const notACursor = Cursor.make('bm90LWpzb24')

const invalidCursor = new InvalidRequest({ message: 'Invalid pagination cursor.' })

const failuresOf = (requests: ReadonlyArray<Request>) =>
  Effect.forEach(requests, request => request.pipe(Effect.asVoid, Effect.flip))

const everyEndpoint = (
  client: Client,
  qualificationPathId: QualificationPathId,
): ReadonlyArray<Request> => {
  const study = client.OralStudy
  const path = { params: { qualificationPathId } }
  const category = { params: { qualificationPathId, categoryId: unknownCategoryId } }
  const session = { params: { qualificationPathId, sessionId: unknownSessionId } }
  const onQuestion = { params: { qualificationPathId, questionId: unknownQuestionId } }
  const count = QuestionCount.make(1)
  const question = { params: { ...session.params, position: SessionQuestionPosition.make(1) } }
  const check = { params: { ...session.params, position: OralQuizCheckPosition.make(1) } }

  return [
    study.GetOralMaterials({ ...path, query: {} }),
    study.GetOralCategory(category),
    study.GetOralCategoryQuestions({ ...category, query: {} }),
    study.GetOralSessionPreview({ ...path, query: {} }),
    study.StartOralSession({
      ...path,
      payload: { categoryId: unknownCategoryId, questionCount: count },
    }),
    study.GetLatestOralSession({ ...path, query: {} }),
    study.GetOralSession(session),
    study.GetOralSessionSummary(session),
    study.GetOralSessionNextStep(session),
    study.GetOralSessionResults({ ...session, query: {} }),
    study.EndOralSession(session),
    study.GetOralSessionQuestion(question),
    study.SubmitOralSelfAssessment({
      ...question,
      payload: {
        oralRevisionId: OralRevisionId.make(StudyFixtures.uuid(993)),
        selfAssessment: 'easy',
      },
    }),
    study.GetOralReviewPreview({ ...path, query: {} }),
    study.GetOralReviewSession({ ...path, query: {} }),
    study.StartOralReviewSession({ ...path, payload: { questionCount: count } }),
    study.GetOralDailyPlan(path),
    study.ChangeOralDailyPlanSettings({
      ...path,
      payload: {
        preference: { mode: 'daily_count', dailyQuestionCount: DailyQuestionCount.make(20) },
        expectedVersion: defaultDailyPlanSettingsVersion,
      },
    }),
    study.MarkOralFavoriteQuestion(onQuestion),
    study.UnmarkOralFavoriteQuestion(onQuestion),
    study.GetOralFavoriteQuestions({ ...path, query: {} }),
    study.GetOralFavoritesPreview({ ...path, query: {} }),
    study.GetOralFavoritesSession({ ...path, query: {} }),
    study.StartOralFavoritesSession({ ...path, payload: { questionCount: count } }),
    study.GetOralQuestionNotes({ ...path, query: {} }),
    study.SaveOralQuestionNote({ ...onQuestion, payload: { text: QuestionNoteText.make('Note') } }),
    study.ClearOralQuestionNote(onQuestion),
    study.GetOralQuestionDetails(onQuestion),
    study.GetOralSessionQuiz(session),
    study.StartOralSessionQuiz({ ...session, payload: { formats: ['single_choice'] } }),
    study.GetOralQuizChecks({ ...session, query: {} }),
    study.AnswerOralQuizCheck({ ...check, payload: { optionIds: [] } }),
  ]
}

integration('OralStudyHandlers', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const { pathId } = yield* studyLearner(0)
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const requests = everyEndpoint(client, pathId)

        expect(requests).toHaveLength(Object.keys(Api.groups.OralStudy.endpoints).length)

        const refusals = yield* failuresOf(requests)

        expect(refusals).toEqual(requests.map(() => new Unauthenticated()))
      }),
    )

    it.effect('denies the path of another learner on every endpoint', () =>
      Effect.gen(function* () {
        const { pathId } = yield* studyLearner(0)
        const stranger = yield* signedInVisitor

        yield* stranger.client.Preparation.CompleteOnboarding({
          payload: otherOralExamConfiguration,
        })

        const requests = everyEndpoint(stranger.client, pathId)
        const refusals = yield* failuresOf(requests)

        expect(refusals).toEqual(requests.map(() => new PathAccessDenied()))
      }),
    )

    it.effect('rejects a page cursor it did not issue on every list', () =>
      Effect.gen(function* () {
        const { learner, categoryId } = yield* studyLearner(1)
        const query = { cursor: notACursor }
        const { study, path } = learner
        const session = yield* learner.start(categoryId)

        yield* learner.assess(session.id, 1)
        yield* learner.end(session.id)

        const refusals = yield* failuresOf([
          study.GetOralMaterials({ params: path, query }),
          study.GetOralCategoryQuestions({ params: { ...path, categoryId }, query }),
          study.GetOralFavoriteQuestions({ params: path, query }),
          study.GetOralQuestionNotes({ params: path, query }),
          learner.results(session.id, query),
        ])

        expect(refusals).toEqual([1, 2, 3, 4, 5].map(() => invalidCursor))
      }),
    )

    it.effect('rejects requests outside the contract', () =>
      Effect.gen(function* () {
        const { pathId } = yield* studyLearner(1)
        const learner = yield* learnerOn(pathId)
        const root = `${learner.baseUrl}/api/v1/study/paths/${pathId}/oral`

        const statusOf = (url: string, body?: string) =>
          Effect.promise(() =>
            learner.jar.fetch(new URL(url), {
              method: body === undefined ? 'GET' : 'POST',
              headers: { 'content-type': 'application/json' },
              body: body ?? null,
            }),
          ).pipe(Effect.map(response => response.status))

        expect(yield* statusOf(`${root}?limit=101`)).toBe(400)
        expect(
          yield* statusOf(
            `${root}/sessions/${unknownSessionId}/questions/1/self-assessment`,
            '{"selfAssessment":"perfect"}',
          ),
        ).toBe(400)
        expect(yield* statusOf(`${root}/sessions/not-a-session`)).toBe(400)
      }),
    )

    it.effect('lets the platform mark questions and save notes from the browser', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studyLearner(1)
        const root = `${learner.baseUrl}/api/v1/study/paths/${learner.pathId}/oral`

        for (const resource of ['favorites', 'notes']) {
          for (const method of ['PUT', 'DELETE']) {
            const preflight = yield* Effect.promise(() =>
              fetch(`${root}/${resource}/${questions[0]!.id}`, {
                method: 'OPTIONS',
                headers: { origin: platformOrigin, 'access-control-request-method': method },
              }),
            )

            expect(preflight.headers.get('access-control-allow-methods')).toContain(method)
          }
        }
      }),
    )
  })
})
