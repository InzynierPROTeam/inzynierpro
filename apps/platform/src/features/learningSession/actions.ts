import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  endSession,
  type EndSessionRequest,
  markFavoriteQuestion,
  type MarkFavoriteQuestionRequest,
  recordSessionAssistance,
  type RecordSessionAssistanceRequest,
  startSession,
  type StartSessionRequest,
  submitSessionAnswer,
  type SubmitSessionAnswerRequest,
  unmarkFavoriteQuestion,
  type UnmarkFavoriteQuestionRequest,
} from '@inzpro/api-client/modules/written-study'
import { apiHttpClient } from '~platform/lib/api-client'

export const startStudySession = (req: StartSessionRequest) =>
  runApi(startSession(req), apiHttpClient)

export const recordStudySessionAssistance = (req: RecordSessionAssistanceRequest) =>
  runApi(recordSessionAssistance(req), apiHttpClient)

export const submitStudySessionAnswer = (req: SubmitSessionAnswerRequest) =>
  runApi(submitSessionAnswer(req), apiHttpClient)

export const endStudySession = (req: EndSessionRequest) => runApi(endSession(req), apiHttpClient)

export const markFavorite = (req: MarkFavoriteQuestionRequest) =>
  runApi(markFavoriteQuestion(req), apiHttpClient)

export const unmarkFavorite = (req: UnmarkFavoriteQuestionRequest) =>
  runApi(unmarkFavoriteQuestion(req), apiHttpClient)
