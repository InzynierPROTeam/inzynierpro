import {
  type CreateWrittenQuestionEndpoint,
  type DiscardWrittenDraftEndpoint,
  type ReleaseWrittenDraftEndpoint,
  type GetWrittenQuestionEndpoint,
  type GetWrittenRevisionEndpoint,
  type ListWrittenPathChangesEndpoint,
  type ListWrittenQuestionsEndpoint,
  type ListWrittenRevisionsEndpoint,
  type ListWrittenWorkItemsEndpoint,
  type OpenWrittenDraftEndpoint,
  type PublishWrittenDraftEndpoint,
  type SaveWrittenDraftEndpoint,
  type SetWrittenQuestionPathsEndpoint,
  type VerifyWrittenDraftEndpoint,
  type WithdrawWrittenRevisionEndpoint,
} from '@inzpro/api-contracts/modules/written-content/api'
import { type Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import { type InferEndpointRequest } from '~api-client/lib/types.js'

export const listWrittenQuestions = (req: ListWrittenQuestionsRequest) =>
  apiAction(api => api.WrittenCatalogue.ListWrittenQuestions(req))

export type ListWrittenQuestionsRequest = InferEndpointRequest<typeof ListWrittenQuestionsEndpoint>

export type ListWrittenQuestionsRes = Effect.Success<ReturnType<typeof listWrittenQuestions>>

export type ListWrittenQuestionsError = Effect.Error<ReturnType<typeof listWrittenQuestions>>

export const getWrittenQuestion = (req: GetWrittenQuestionRequest) =>
  apiAction(api => api.WrittenCatalogue.GetWrittenQuestion(req))

export type GetWrittenQuestionRequest = InferEndpointRequest<typeof GetWrittenQuestionEndpoint>

export type GetWrittenQuestionRes = Effect.Success<ReturnType<typeof getWrittenQuestion>>

export type GetWrittenQuestionError = Effect.Error<ReturnType<typeof getWrittenQuestion>>

export const listWrittenRevisions = (req: ListWrittenRevisionsRequest) =>
  apiAction(api => api.WrittenCatalogue.ListWrittenRevisions(req))

export type ListWrittenRevisionsRequest = InferEndpointRequest<typeof ListWrittenRevisionsEndpoint>

export type ListWrittenRevisionsRes = Effect.Success<ReturnType<typeof listWrittenRevisions>>

export type ListWrittenRevisionsError = Effect.Error<ReturnType<typeof listWrittenRevisions>>

export const getWrittenRevision = (req: GetWrittenRevisionRequest) =>
  apiAction(api => api.WrittenCatalogue.GetWrittenRevision(req))

export type GetWrittenRevisionRequest = InferEndpointRequest<typeof GetWrittenRevisionEndpoint>

export type GetWrittenRevisionRes = Effect.Success<ReturnType<typeof getWrittenRevision>>

export type GetWrittenRevisionError = Effect.Error<ReturnType<typeof getWrittenRevision>>

export const listWrittenPathChanges = (req: ListWrittenPathChangesRequest) =>
  apiAction(api => api.WrittenCatalogue.ListWrittenPathChanges(req))

export type ListWrittenPathChangesRequest = InferEndpointRequest<
  typeof ListWrittenPathChangesEndpoint
>

export type ListWrittenPathChangesRes = Effect.Success<ReturnType<typeof listWrittenPathChanges>>

export type ListWrittenPathChangesError = Effect.Error<ReturnType<typeof listWrittenPathChanges>>

export const listWrittenWorkItems = (req: ListWrittenWorkItemsRequest) =>
  apiAction(api => api.WrittenCatalogue.ListWrittenWorkItems(req))

export type ListWrittenWorkItemsRequest = InferEndpointRequest<typeof ListWrittenWorkItemsEndpoint>

export type ListWrittenWorkItemsRes = Effect.Success<ReturnType<typeof listWrittenWorkItems>>

export type ListWrittenWorkItemsError = Effect.Error<ReturnType<typeof listWrittenWorkItems>>

export const createWrittenQuestion = (req: CreateWrittenQuestionRequest) =>
  apiAction(api => api.WrittenDrafts.CreateWrittenQuestion(req))

export type CreateWrittenQuestionRequest = InferEndpointRequest<
  typeof CreateWrittenQuestionEndpoint
>

export type CreateWrittenQuestionRes = Effect.Success<ReturnType<typeof createWrittenQuestion>>

export type CreateWrittenQuestionError = Effect.Error<ReturnType<typeof createWrittenQuestion>>

export const openWrittenDraft = (req: OpenWrittenDraftRequest) =>
  apiAction(api => api.WrittenDrafts.OpenWrittenDraft(req))

export type OpenWrittenDraftRequest = InferEndpointRequest<typeof OpenWrittenDraftEndpoint>

export type OpenWrittenDraftRes = Effect.Success<ReturnType<typeof openWrittenDraft>>

export type OpenWrittenDraftError = Effect.Error<ReturnType<typeof openWrittenDraft>>

export const saveWrittenDraft = (req: SaveWrittenDraftRequest) =>
  apiAction(api => api.WrittenQuestionEditing.SaveWrittenDraft(req))

export type SaveWrittenDraftRequest = InferEndpointRequest<typeof SaveWrittenDraftEndpoint>

export type SaveWrittenDraftRes = Effect.Success<ReturnType<typeof saveWrittenDraft>>

export type SaveWrittenDraftError = Effect.Error<ReturnType<typeof saveWrittenDraft>>

export const releaseWrittenDraft = (req: ReleaseWrittenDraftRequest) =>
  apiAction(api => api.WrittenQuestionEditing.ReleaseWrittenDraft(req))

export type ReleaseWrittenDraftRequest = InferEndpointRequest<typeof ReleaseWrittenDraftEndpoint>

export type ReleaseWrittenDraftRes = Effect.Success<ReturnType<typeof releaseWrittenDraft>>

export type ReleaseWrittenDraftError = Effect.Error<ReturnType<typeof releaseWrittenDraft>>

export const discardWrittenDraft = (req: DiscardWrittenDraftRequest) =>
  apiAction(api => api.WrittenDrafts.DiscardWrittenDraft(req))

export type DiscardWrittenDraftRequest = InferEndpointRequest<typeof DiscardWrittenDraftEndpoint>

export type DiscardWrittenDraftRes = Effect.Success<ReturnType<typeof discardWrittenDraft>>

export type DiscardWrittenDraftError = Effect.Error<ReturnType<typeof discardWrittenDraft>>

export const setWrittenQuestionPaths = (req: SetWrittenQuestionPathsRequest) =>
  apiAction(api => api.WrittenQuestionEditing.SetWrittenQuestionPaths(req))

export type SetWrittenQuestionPathsRequest = InferEndpointRequest<
  typeof SetWrittenQuestionPathsEndpoint
>

export type SetWrittenQuestionPathsRes = Effect.Success<ReturnType<typeof setWrittenQuestionPaths>>

export type SetWrittenQuestionPathsError = Effect.Error<ReturnType<typeof setWrittenQuestionPaths>>

export const verifyWrittenDraft = (req: VerifyWrittenDraftRequest) =>
  apiAction(api => api.WrittenQuestionEditing.VerifyWrittenDraft(req))

export type VerifyWrittenDraftRequest = InferEndpointRequest<typeof VerifyWrittenDraftEndpoint>

export type VerifyWrittenDraftRes = Effect.Success<ReturnType<typeof verifyWrittenDraft>>

export type VerifyWrittenDraftError = Effect.Error<ReturnType<typeof verifyWrittenDraft>>

export const publishWrittenDraft = (req: PublishWrittenDraftRequest) =>
  apiAction(api => api.WrittenDrafts.PublishWrittenDraft(req))

export type PublishWrittenDraftRequest = InferEndpointRequest<typeof PublishWrittenDraftEndpoint>

export type PublishWrittenDraftRes = Effect.Success<ReturnType<typeof publishWrittenDraft>>

export type PublishWrittenDraftError = Effect.Error<ReturnType<typeof publishWrittenDraft>>

export const withdrawWrittenRevision = (req: WithdrawWrittenRevisionRequest) =>
  apiAction(api => api.WrittenQuestionEditing.WithdrawWrittenRevision(req))

export type WithdrawWrittenRevisionRequest = InferEndpointRequest<
  typeof WithdrawWrittenRevisionEndpoint
>

export type WithdrawWrittenRevisionRes = Effect.Success<ReturnType<typeof withdrawWrittenRevision>>

export type WithdrawWrittenRevisionError = Effect.Error<ReturnType<typeof withdrawWrittenRevision>>
