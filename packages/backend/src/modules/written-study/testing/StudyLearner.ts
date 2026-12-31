import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  type SessionAssistanceKind,
  SessionQuestionPosition,
  type StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { addStudyEvidence } from '~backend/testing/ContentRuleStatements.js'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as GetDocumentsQuery from '../application/material/GetDocumentsQuery.js'
import * as EndStudySessionCommand from '../application/session/EndStudySessionCommand.js'
import * as GetSessionPreviewQuery from '../application/session/GetSessionPreviewQuery.js'
import * as GetSessionQuestionQuery from '../application/session/GetSessionQuestionQuery.js'
import * as StartStudySessionCommand from '../application/session/StartStudySessionCommand.js'
import * as SubmitAnswerCommand from '../application/session/SubmitAnswerCommand.js'

export const daysIn = (days: number) => DateTime.add(catalogueTestTime, { days })

export const atDay = (days: number) =>
  BusinessClock.use(businessClock => businessClock.set(daysIn(days)))

export const otherPathConfiguration = otherExamConfiguration

export const material = Effect.fnUntraced(function* (
  questionCount: number,
  configuration: typeof examConfiguration = examConfiguration,
) {
  const pathId = yield* pathOf(configuration)
  const documentId = yield* addExamDocument(pathId)

  const questions = yield* Effect.forEach(Array.from({ length: questionCount }), () =>
    addExamQuestion(pathId, documentId),
  )

  yield* Effect.forEach(questions, (question, index) =>
    addStudyEvidence(question.id, questions.length - index, 'written'),
  )

  return { pathId, documentId, questions, configuration }
})

export const learnerOn = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  configuration: typeof examConfiguration = examConfiguration,
) {
  const visitor = yield* signedInVisitor

  yield* visitor.client.Preparation.CompleteOnboarding({ payload: configuration })

  const study = visitor.client.Study
  const path = { qualificationPathId: pathId }
  const session = (sessionId: StudySessionId) => ({ params: { ...path, sessionId } })

  const questionAt = (sessionId: StudySessionId, position: number) => ({
    params: { ...path, sessionId, position: SessionQuestionPosition.make(position) },
  })

  const question = (sessionId: StudySessionId, position: number) =>
    study.GetSessionQuestion(questionAt(sessionId, position))

  const submit = (
    sessionId: StudySessionId,
    position: number,
    payload: Parameters<typeof study.SubmitSessionAnswer>[0]['payload'],
  ) => study.SubmitSessionAnswer({ ...questionAt(sessionId, position), payload })

  const answer = Effect.fnUntraced(function* (
    sessionId: StudySessionId,
    position: number,
    isCorrect = true,
  ) {
    const found = (yield* question(sessionId, position))!

    return yield* submit(sessionId, position, {
      questionRevisionId: found.questionRevisionId,
      answerId: found.answers.find(option => option.isCorrect === isCorrect)!.id,
    })
  })

  const preview = (query: Parameters<typeof study.GetSessionPreview>[0]['query'] = {}) =>
    study.GetSessionPreview({ params: path, query })

  const start = Effect.fnUntraced(function* (documentId: ReferenceDocumentId) {
    const offered = (yield* preview({ documentId }))!

    return yield* study.StartSession({
      params: path,
      payload: {
        documentId,
        questionCount: offered.settings.defaultQuestionCount,
        questionSelection: offered.questionSelection,
      },
    })
  })

  const reviewPreview = (documentId?: ReferenceDocumentId) =>
    study.GetReviewPreview({ params: path, query: { documentId } })

  const favoritesPreview = (documentId?: ReferenceDocumentId) =>
    study.GetFavoritesPreview({ params: path, query: { documentId } })

  const startReview = Effect.fnUntraced(function* (documentId?: ReferenceDocumentId) {
    const offered = (yield* reviewPreview(documentId))!

    return yield* study.StartReviewSession({
      params: path,
      payload: {
        documentId,
        questionCount: offered.settings!.defaultQuestionCount,
      },
    })
  })

  const startFavorites = Effect.fnUntraced(function* (documentId?: ReferenceDocumentId) {
    const offered = (yield* favoritesPreview(documentId))!

    return yield* study.StartFavoritesSession({
      params: path,
      payload: {
        documentId,
        questionCount: offered.settings!.defaultQuestionCount,
      },
    })
  })

  const answerBeyondRateLimit = Effect.fnUntraced(function* (
    sessionId: StudySessionId,
    count: number,
  ) {
    for (let index = 1; index <= count; index += 1) {
      const input = {
        userId: visitor.userId,
        pathId,
        sessionId,
        position: SessionQuestionPosition.make(index),
      }

      const found = Option.getOrThrow(yield* GetSessionQuestionQuery.execute(input))

      yield* SubmitAnswerCommand.execute({
        ...input,
        questionRevisionId: found.questionRevisionId,
        answerId: found.answers.find(option => option.isCorrect)!.id,
      })
    }
  })

  const documents = Effect.fnUntraced(function* () {
    let page = yield* study.GetDocuments({ params: path, query: {} })
    const found = [...page.data]

    while (page.meta.hasMore) {
      page = yield* study.GetDocuments({ params: path, query: { cursor: page.meta.nextCursor } })
      found.push(...page.data)
    }

    return found
  })

  const documentsBeyondRateLimit = Effect.fnUntraced(function* () {
    const input = { userId: visitor.userId, pathId }
    let page = yield* GetDocumentsQuery.execute({ ...input, page: {} })
    const found = [...page.data]

    while (page.meta.hasMore) {
      page = yield* GetDocumentsQuery.execute({ ...input, page: { cursor: page.meta.nextCursor } })
      found.push(...page.data)
    }

    return found
  })

  const coverOthers = Effect.fnUntraced(function* (documentId: ReferenceDocumentId) {
    for (const document of yield* documentsBeyondRateLimit()) {
      const uncovered = document.availableQuestionCount - document.completedQuestionCount

      if (document.id !== documentId && uncovered > 0) {
        const offered = Option.getOrThrow(
          yield* GetSessionPreviewQuery.execute({
            userId: visitor.userId,
            pathId,
            documentId: Option.some(document.id),
            fromDocumentId: Option.none(),
          }),
        )

        const session = yield* StartStudySessionCommand.execute({
          userId: visitor.userId,
          pathId,
          documentId: document.id,
          questionCount: offered.settings!.defaultQuestionCount,
          questionSelection: offered.questionSelection,
        })

        yield* answerBeyondRateLimit(session.id, offered.settings!.defaultQuestionCount)
        yield* EndStudySessionCommand.execute({
          userId: visitor.userId,
          pathId,
          sessionId: session.id,
        })
      }
    }
  })

  const onQuestion = (questionId: WrittenQuestionId) => ({ params: { ...path, questionId } })

  return {
    ...visitor,
    study,
    path,
    pathId,
    session,
    questionAt,
    question,
    questions: (sessionId: StudySessionId, count: number) =>
      Effect.forEach(
        Array.from({ length: count }, (_, index) => index + 1),
        position => Effect.map(question(sessionId, position), found => found!),
      ),
    submit,
    answer,
    answerBeyondRateLimit,
    answerAll: (sessionId: StudySessionId, count: number) =>
      Effect.forEach(
        Array.from({ length: count }, (_, index) => index + 1),
        position => answer(sessionId, position),
      ),
    open: (sessionId: StudySessionId, position: number, kind: SessionAssistanceKind) =>
      study.RecordSessionAssistance({
        ...questionAt(sessionId, position),
        payload: { kind },
      }),
    preview,
    start,
    documents,
    coverOthers,
    reviewPreview,
    startReview,
    favoritesPreview,
    startFavorites,
    read: (sessionId: StudySessionId) => study.GetSession(session(sessionId)),
    end: (sessionId: StudySessionId) => study.EndSession(session(sessionId)),
    summary: (sessionId: StudySessionId) => study.GetSessionSummary(session(sessionId)),
    nextStep: (sessionId: StudySessionId) => study.GetSessionNextStep(session(sessionId)),
    results: (
      sessionId: StudySessionId,
      query: Parameters<typeof study.GetSessionResults>[0]['query'] = {},
    ) => study.GetSessionResults({ ...session(sessionId), query }),
    latest: (documentId?: ReferenceDocumentId) =>
      study.GetLatestSession({ params: path, query: { documentId } }),
    mark: (questionId: WrittenQuestionId) => study.MarkFavoriteQuestion(onQuestion(questionId)),
    unmark: (questionId: WrittenQuestionId) => study.UnmarkFavoriteQuestion(onQuestion(questionId)),
    saveNote: (questionId: WrittenQuestionId, text: string) =>
      study.SaveQuestionNote({
        ...onQuestion(questionId),
        payload: { text: QuestionNoteText.make(text) },
      }),
    clearNote: (questionId: WrittenQuestionId) => study.ClearQuestionNote(onQuestion(questionId)),
    details: (questionId: WrittenQuestionId) => study.GetQuestionDetails(onQuestion(questionId)),
    plan: () => study.GetDailyPlan({ params: path }),
    changePlan: (payload: Parameters<typeof study.ChangeDailyPlanSettings>[0]['payload']) =>
      study.ChangeDailyPlanSettings({ params: path, payload }),
  }
})

export const studyLearner = Effect.fnUntraced(function* (
  questionCount: number,
  configuration: typeof examConfiguration = examConfiguration,
) {
  const content = yield* material(questionCount, configuration)
  const learner = yield* learnerOn(content.pathId, configuration)

  return { ...content, learner }
})

export const studyNeighbours = Effect.fnUntraced(function* (questionCount: number) {
  const here = yield* studyLearner(questionCount)
  const elsewhere = yield* material(questionCount, otherPathConfiguration)

  yield* here.learner.client.Preparation.CompleteOnboarding({ payload: otherPathConfiguration })

  const stranger = yield* learnerOn(here.pathId)
  const { pathId, documentId, questions } = here

  return {
    mine: { userId: here.learner.userId, pathId, documentId, questions },
    myOtherPath: {
      userId: here.learner.userId,
      pathId: elsewhere.pathId,
      documentId: elsewhere.documentId,
      questions: elsewhere.questions,
    },
    stranger: { userId: stranger.userId, pathId, documentId, questions },
  }
})

export type StudyNeighbour = Effect.Success<ReturnType<typeof studyNeighbours>>['mine']

export const refusalOf = <A, E extends { readonly _tag: string }, R>(
  operation: Effect.Effect<A, E, R>,
) => Effect.map(Effect.flip(operation), ({ _tag }) => _tag)
