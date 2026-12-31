import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import type { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import {
  type OralSelfAssessment,
  type OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { addStudyEvidence } from '~backend/testing/ContentRuleStatements.js'
import { pathOf } from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamQuestion,
  oralExamConfiguration,
  otherOralExamConfiguration,
} from '~backend/testing/OralExamContent.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as GetCategoriesQuery from '../application/material/GetCategoriesQuery.js'
import { SessionQuizReader } from '../application/ports/SessionQuizReader.js'
import * as AnswerQuizCheckCommand from '../application/quiz/AnswerQuizCheckCommand.js'
import * as StartSessionQuizCommand from '../application/quiz/StartSessionQuizCommand.js'
import * as EndStudySessionCommand from '../application/session/EndStudySessionCommand.js'
import * as GetSessionPreviewQuery from '../application/session/GetSessionPreviewQuery.js'
import * as GetSessionQuestionQuery from '../application/session/GetSessionQuestionQuery.js'
import * as StartStudySessionCommand from '../application/session/StartStudySessionCommand.js'
import * as SubmitSelfAssessmentCommand from '../application/session/SubmitSelfAssessmentCommand.js'

export const daysIn = (days: number) => DateTime.add(catalogueTestTime, { days })

export const atDay = (days: number) =>
  BusinessClock.use(businessClock => businessClock.set(daysIn(days)))

export const material = Effect.fnUntraced(function* (
  questionCount: number,
  configuration: typeof oralExamConfiguration = oralExamConfiguration,
) {
  const pathId = yield* pathOf(configuration)
  const categoryId = yield* addOralExamCategory()

  const questions = yield* Effect.forEach(
    Array.from({ length: questionCount }, (_, index) => index + 1),
    position => addOralExamQuestion(pathId, categoryId, position),
  )

  yield* Effect.forEach(questions, (question, index) =>
    addStudyEvidence(question.id, questions.length - index, 'oral'),
  )

  return { pathId, categoryId, questions, configuration }
})

export const learnerOn = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  configuration: typeof oralExamConfiguration = oralExamConfiguration,
) {
  const visitor = yield* signedInVisitor

  yield* visitor.client.Preparation.CompleteOnboarding({ payload: configuration })

  const study = visitor.client.OralStudy
  const path = { qualificationPathId: pathId }
  const session = (sessionId: OralStudySessionId) => ({ params: { ...path, sessionId } })

  const questionAt = (sessionId: OralStudySessionId, position: number) => ({
    params: { ...path, sessionId, position: SessionQuestionPosition.make(position) },
  })

  const question = (sessionId: OralStudySessionId, position: number) =>
    study.GetOralSessionQuestion(questionAt(sessionId, position))

  const submit = (
    sessionId: OralStudySessionId,
    position: number,
    payload: Parameters<typeof study.SubmitOralSelfAssessment>[0]['payload'],
  ) => study.SubmitOralSelfAssessment({ ...questionAt(sessionId, position), payload })

  const assess = Effect.fnUntraced(function* (
    sessionId: OralStudySessionId,
    position: number,
    selfAssessment: OralSelfAssessment = 'easy',
  ) {
    const found = (yield* question(sessionId, position))!

    return yield* submit(sessionId, position, {
      oralRevisionId: found.oralRevisionId,
      selfAssessment,
    })
  })

  const preview = (query: Parameters<typeof study.GetOralSessionPreview>[0]['query'] = {}) =>
    study.GetOralSessionPreview({ params: path, query })

  const start = Effect.fnUntraced(function* (categoryId: OralQuestionCategoryId) {
    const offered = (yield* preview({ categoryId }))!

    return yield* study.StartOralSession({
      params: path,
      payload: {
        categoryId,
        questionCount: offered.settings.defaultQuestionCount,
        questionScope: pathOralQuestionScope,
      },
    })
  })

  const reviewPreview = (categoryId?: OralQuestionCategoryId) =>
    study.GetOralReviewPreview({ params: path, query: { categoryId } })

  const favoritesPreview = (categoryId?: OralQuestionCategoryId) =>
    study.GetOralFavoritesPreview({ params: path, query: { categoryId } })

  const startReview = Effect.fnUntraced(function* (categoryId?: OralQuestionCategoryId) {
    const offered = (yield* reviewPreview(categoryId))!

    return yield* study.StartOralReviewSession({
      params: path,
      payload: { categoryId, questionCount: offered.settings!.defaultQuestionCount },
    })
  })

  const startFavorites = Effect.fnUntraced(function* (categoryId?: OralQuestionCategoryId) {
    const offered = (yield* favoritesPreview(categoryId))!

    return yield* study.StartOralFavoritesSession({
      params: path,
      payload: { categoryId, questionCount: offered.settings!.defaultQuestionCount },
    })
  })

  const assessBeyondRateLimit = Effect.fnUntraced(function* (
    sessionId: OralStudySessionId,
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

      yield* SubmitSelfAssessmentCommand.execute({
        ...input,
        oralRevisionId: found.oralRevisionId,
        selfAssessment: 'easy',
      })
    }
  })

  const categories = Effect.fnUntraced(function* () {
    let page = yield* study.GetOralMaterials({ params: path, query: {} })
    const found = [...page.data]

    while (page.meta.hasMore) {
      page = yield* study.GetOralMaterials({
        params: path,
        query: { cursor: page.meta.nextCursor },
      })
      found.push(...page.data)
    }

    return found
  })

  const categoriesBeyondRateLimit = Effect.fnUntraced(function* () {
    const input = { userId: visitor.userId, pathId }
    let page = yield* GetCategoriesQuery.execute({ ...input, page: {} })
    const found = [...page.data]

    while (page.meta.hasMore) {
      page = yield* GetCategoriesQuery.execute({ ...input, page: { cursor: page.meta.nextCursor } })
      found.push(...page.data)
    }

    return found
  })

  const coverOthers = Effect.fnUntraced(function* (categoryId: OralQuestionCategoryId) {
    for (const category of yield* categoriesBeyondRateLimit()) {
      const uncovered = category.availableQuestionCount - category.completedQuestionCount

      if (category.id !== categoryId && uncovered > 0) {
        const offered = Option.getOrThrow(
          yield* GetSessionPreviewQuery.execute({
            userId: visitor.userId,
            pathId,
            categoryId: Option.some(category.id),
            fromCategoryId: Option.none(),
            questionScope: pathOralQuestionScope,
          }),
        )

        const session = yield* StartStudySessionCommand.execute({
          group: Option.none(),
          userId: visitor.userId,
          pathId,
          categoryId: category.id,
          questionCount: offered.settings.defaultQuestionCount,
          questionScope: pathOralQuestionScope,
        })

        yield* assessBeyondRateLimit(session.id, offered.settings.defaultQuestionCount)
        yield* EndStudySessionCommand.execute({
          userId: visitor.userId,
          pathId,
          sessionId: session.id,
        })
      }
    }
  })

  const onQuestion = (questionId: OralQuestionId) => ({ params: { ...path, questionId } })

  return {
    ...visitor,
    study,
    path,
    pathId,
    session,
    questionAt,
    question,
    questions: (sessionId: OralStudySessionId, count: number) =>
      Effect.forEach(
        Array.from({ length: count }, (_, index) => index + 1),
        position => Effect.map(question(sessionId, position), found => found!),
      ),
    submit,
    assess,
    assessBeyondRateLimit,
    assessAll: (sessionId: OralStudySessionId, count: number) =>
      Effect.forEach(
        Array.from({ length: count }, (_, index) => index + 1),
        position => assess(sessionId, position),
      ),
    preview,
    start,
    categories,
    coverOthers,
    reviewPreview,
    startReview,
    favoritesPreview,
    startFavorites,
    read: (sessionId: OralStudySessionId) => study.GetOralSession(session(sessionId)),
    end: (sessionId: OralStudySessionId) => study.EndOralSession(session(sessionId)),
    summary: (sessionId: OralStudySessionId) => study.GetOralSessionSummary(session(sessionId)),
    nextStep: (sessionId: OralStudySessionId) => study.GetOralSessionNextStep(session(sessionId)),
    results: (
      sessionId: OralStudySessionId,
      query: Parameters<typeof study.GetOralSessionResults>[0]['query'] = {},
    ) => study.GetOralSessionResults({ ...session(sessionId), query }),
    latest: (categoryId?: OralQuestionCategoryId) =>
      study.GetLatestOralSession({ params: path, query: { categoryId } }),
    mark: (questionId: OralQuestionId) => study.MarkOralFavoriteQuestion(onQuestion(questionId)),
    unmark: (questionId: OralQuestionId) =>
      study.UnmarkOralFavoriteQuestion(onQuestion(questionId)),
    saveNote: (questionId: OralQuestionId, text: string) =>
      study.SaveOralQuestionNote({
        ...onQuestion(questionId),
        payload: { text: QuestionNoteText.make(text) },
      }),
    clearNote: (questionId: OralQuestionId) => study.ClearOralQuestionNote(onQuestion(questionId)),
    details: (questionId: OralQuestionId) => study.GetOralQuestionDetails(onQuestion(questionId)),
    quiz: (sessionId: OralStudySessionId) => study.GetOralSessionQuiz(session(sessionId)),
    startQuiz: (
      sessionId: OralStudySessionId,
      formats: Parameters<typeof study.StartOralSessionQuiz>[0]['payload']['formats'] = [
        'single_choice',
      ],
    ) => study.StartOralSessionQuiz({ ...session(sessionId), payload: { formats } }),
    checks: (sessionId: OralStudySessionId) =>
      study.GetOralQuizChecks({ ...session(sessionId), query: {} }),
    answerCheck: (
      sessionId: OralStudySessionId,
      position: OralQuizCheckPosition,
      optionIds: Parameters<typeof study.AnswerOralQuizCheck>[0]['payload']['optionIds'],
    ) =>
      study.AnswerOralQuizCheck({
        params: { ...path, sessionId, position },
        payload: { optionIds },
      }),
    plan: () => study.GetOralDailyPlan({ params: path }),
    changePlan: (payload: Parameters<typeof study.ChangeOralDailyPlanSettings>[0]['payload']) =>
      study.ChangeOralDailyPlanSettings({ params: path, payload }),
  }
})

export const studyLearner = Effect.fnUntraced(function* (
  questionCount: number,
  configuration: typeof oralExamConfiguration = oralExamConfiguration,
) {
  const content = yield* material(questionCount, configuration)
  const learner = yield* learnerOn(content.pathId, configuration)

  return { ...content, learner }
})

export const studyNeighbours = Effect.fnUntraced(function* (questionCount: number) {
  const here = yield* studyLearner(questionCount)
  const elsewhere = yield* material(questionCount, otherOralExamConfiguration)

  yield* here.learner.client.Preparation.CompleteOnboarding({ payload: otherOralExamConfiguration })

  const stranger = yield* learnerOn(here.pathId)
  const { pathId, categoryId, questions } = here

  return {
    mine: { userId: here.learner.userId, pathId, categoryId, questions },
    myOtherPath: {
      userId: here.learner.userId,
      pathId: elsewhere.pathId,
      categoryId: elsewhere.categoryId,
      questions: elsewhere.questions,
    },
    stranger: { userId: stranger.userId, pathId, categoryId, questions },
  }
})

export type StudyNeighbour = Effect.Success<ReturnType<typeof studyNeighbours>>['mine']

export const refusalOf = <A, E extends { readonly _tag: string }, R>(
  operation: Effect.Effect<A, E, R>,
) => Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

export const studied = Effect.fnUntraced(function* (
  { userId, pathId, categoryId, questions }: StudyNeighbour,
  selfAssessment: OralSelfAssessment = 'easy',
) {
  const session = yield* StartStudySessionCommand.execute({
    group: Option.none(),
    userId,
    pathId,
    categoryId,
    questionCount: QuestionCount.make(questions.length),
    questionScope: pathOralQuestionScope,
  })

  const key = { userId, pathId, sessionId: session.id }
  const position = SessionQuestionPosition.make(1)
  const found = Option.getOrThrow(yield* GetSessionQuestionQuery.execute({ ...key, position }))

  yield* SubmitSelfAssessmentCommand.execute({
    ...key,
    position,
    oralRevisionId: found.oralRevisionId,
    selfAssessment,
  })

  return key
})

export const quizzed = Effect.fnUntraced(function* (neighbour: StudyNeighbour, isCorrect: boolean) {
  const sessionQuizReader = yield* SessionQuizReader
  const key = yield* studied(neighbour)

  yield* EndStudySessionCommand.execute(key)
  yield* StartSessionQuizCommand.execute({ ...key, formats: ['single_choice'] })

  const [check] = (yield* sessionQuizReader.checks(key, {})).data

  yield* AnswerQuizCheckCommand.execute({
    ...key,
    position: check!.position,
    optionIds: [check!.options.find(option => option.isCorrect === isCorrect)!.id],
  })
})
