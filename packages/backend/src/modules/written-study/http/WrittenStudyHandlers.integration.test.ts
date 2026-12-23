import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor } from '@inzpro/domain/common/pagination'
import { DailyQuestionCount } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { defaultDailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  noteAssistanceKind,
  SessionQuestionPosition,
  StudySessionId,
  uncoveredQuestions,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { examRuntime, otherExamConfiguration } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { platformOrigin, signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import { learnerOn, studyLearner } from '../testing/StudyLearner.js'

type Client = Effect.Success<typeof signedInVisitor>['client']

type Request = Effect.Effect<unknown, { readonly _tag: string }>

const unknownSessionId = StudySessionId.make(StudyFixtures.uuid(990))

const unknownDocumentId = ReferenceDocumentId.make(StudyFixtures.uuid(991))

const unknownQuestionId = WrittenQuestionId.make(StudyFixtures.uuid(992))

const notACursor = Cursor.make('bm90LWpzb24')

const invalidCursor = new InvalidRequest({ message: 'Invalid pagination cursor.' })

const failuresOf = (requests: ReadonlyArray<Request>) =>
  Effect.forEach(requests, request => request.pipe(Effect.asVoid, Effect.flip))

const everyEndpoint = (
  client: Client,
  qualificationPathId: QualificationPathId,
): ReadonlyArray<Request> => {
  const study = client.Study
  const path = { params: { qualificationPathId } }
  const document = { params: { qualificationPathId, documentId: unknownDocumentId } }
  const session = { params: { qualificationPathId, sessionId: unknownSessionId } }
  const onQuestion = { params: { qualificationPathId, questionId: unknownQuestionId } }
  const count = QuestionCount.make(1)

  const question = {
    params: { ...session.params, position: SessionQuestionPosition.make(1) },
  }

  return [
    study.GetDocuments({ ...path, query: {} }),
    study.GetDocument(document),
    study.GetDocumentQuestions({ ...document, query: {} }),
    study.GetSessionPreview({ ...path, query: {} }),
    study.StartSession({
      ...path,
      payload: {
        documentId: unknownDocumentId,
        questionCount: count,
        questionSelection: uncoveredQuestions,
      },
    }),
    study.GetLatestSession({ ...path, query: {} }),
    study.GetSession(session),
    study.GetSessionSummary(session),
    study.GetSessionNextStep(session),
    study.GetSessionResults({ ...session, query: {} }),
    study.EndSession(session),
    study.GetSessionQuestion(question),
    study.RecordSessionAssistance({ ...question, payload: { kind: noteAssistanceKind } }),
    study.SubmitSessionAnswer({
      ...question,
      payload: {
        questionRevisionId: QuestionRevisionId.make(StudyFixtures.uuid(993)),
        answerId: QuestionAnswerId.make(StudyFixtures.uuid(994)),
      },
    }),
    study.GetReviewPreview({ ...path, query: {} }),
    study.GetReviewSession({ ...path, query: {} }),
    study.StartReviewSession({ ...path, payload: { questionCount: count } }),
    study.GetDailyPlan(path),
    study.ChangeDailyPlanSettings({
      ...path,
      payload: {
        preference: { mode: 'daily_count', dailyQuestionCount: DailyQuestionCount.make(20) },
        expectedVersion: defaultDailyPlanSettingsVersion,
      },
    }),
    study.MarkFavoriteQuestion(onQuestion),
    study.UnmarkFavoriteQuestion(onQuestion),
    study.GetFavoriteQuestions({ ...path, query: {} }),
    study.GetFavoritesPreview({ ...path, query: {} }),
    study.GetFavoritesSession({ ...path, query: {} }),
    study.StartFavoritesSession({ ...path, payload: { questionCount: count } }),
    study.GetQuestionNotes({ ...path, query: {} }),
    study.SaveQuestionNote({ ...onQuestion, payload: { text: QuestionNoteText.make('Note') } }),
    study.ClearQuestionNote(onQuestion),
    study.GetQuestionDetails(onQuestion),
  ]
}

integration('WrittenStudyHandlers', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const { pathId } = yield* studyLearner(0)
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const requests = everyEndpoint(client, pathId)

        expect(requests).toHaveLength(Object.keys(Api.groups.Study.endpoints).length)

        const refusals = yield* failuresOf(requests)

        expect(refusals).toEqual(requests.map(() => new Unauthenticated()))
      }),
    )

    it.effect('denies the path of another learner on every endpoint', () =>
      Effect.gen(function* () {
        const { pathId } = yield* studyLearner(0)
        const stranger = yield* signedInVisitor

        yield* stranger.client.Preparation.CompleteOnboarding({
          payload: otherExamConfiguration,
        })

        const requests = everyEndpoint(stranger.client, pathId)
        const refusals = yield* failuresOf(requests)

        expect(refusals).toEqual(requests.map(() => new PathAccessDenied()))
      }),
    )

    it.effect('rejects a page cursor it did not issue on every list', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(1)
        const query = { cursor: notACursor }
        const { study, path } = learner
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)
        yield* learner.end(session.id)

        const refusals = yield* failuresOf([
          study.GetDocuments({ params: path, query }),
          study.GetDocumentQuestions({ params: { ...path, documentId }, query }),
          study.GetFavoriteQuestions({ params: path, query }),
          study.GetQuestionNotes({ params: path, query }),
          learner.results(session.id, query),
        ])

        expect(refusals).toEqual([1, 2, 3, 4, 5].map(() => invalidCursor))
      }),
    )

    it.effect('rejects requests outside the contract', () =>
      Effect.gen(function* () {
        const { pathId } = yield* studyLearner(1)
        const learner = yield* learnerOn(pathId)
        const root = `${learner.baseUrl}/api/v1/study/paths/${pathId}`

        const statusOf = (url: string, body?: string) =>
          Effect.promise(() =>
            learner.jar.fetch(new URL(url), {
              method: body === undefined ? 'GET' : 'POST',
              headers: { 'content-type': 'application/json' },
              body: body ?? null,
            }),
          ).pipe(Effect.map(response => response.status))

        expect(yield* statusOf(`${root}/documents?limit=101`)).toBe(400)
        expect(
          yield* statusOf(
            `${root}/sessions/${unknownSessionId}/questions/1/assistance`,
            '{"kind":"answer-key"}',
          ),
        ).toBe(400)
        expect(yield* statusOf(`${root}/sessions/not-a-session`)).toBe(400)
      }),
    )

    it.effect('lets the platform mark questions and save notes from the browser', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studyLearner(1)
        const root = `${learner.baseUrl}/api/v1/study/paths/${learner.pathId}`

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
