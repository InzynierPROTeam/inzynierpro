import {
  type AddOralRegionalLinkEndpoint,
  type CreateOralQuestionEndpoint,
  type DiscardOralDraftEndpoint,
  type ReleaseOralDraftEndpoint,
  type GetOralQuestionEndpoint,
  type GetOralRevisionEndpoint,
  type ListOralCategoriesEndpoint,
  type ListOralChambersEndpoint,
  type ListOralQuestionsEndpoint,
  type ListOralRegionalLinksEndpoint,
  type ListOralRevisionsEndpoint,
  type ListOralStructureChangesEndpoint,
  type ListOralWorkItemsEndpoint,
  type OpenOralDraftEndpoint,
  type PublishOralDraftEndpoint,
  type RemoveOralRegionalLinkEndpoint,
  type ReorderOralQuestionEndpoint,
  type SaveOralDraftEndpoint,
  type SetOralQuestionPathsEndpoint,
  type VerifyOralDraftEndpoint,
  type WithdrawOralRevisionEndpoint,
} from '@inzpro/api-contracts/modules/oral-content/api'
import { type Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import { type InferEndpointRequest } from '~api-client/lib/types.js'

export const listOralQuestions = (req: ListOralQuestionsRequest) =>
  apiAction(api => api.OralCatalogue.ListOralQuestions(req))

export type ListOralQuestionsRequest = InferEndpointRequest<typeof ListOralQuestionsEndpoint>

export type ListOralQuestionsRes = Effect.Success<ReturnType<typeof listOralQuestions>>

export type ListOralQuestionsError = Effect.Error<ReturnType<typeof listOralQuestions>>

export const getOralQuestion = (req: GetOralQuestionRequest) =>
  apiAction(api => api.OralCatalogue.GetOralQuestion(req))

export type GetOralQuestionRequest = InferEndpointRequest<typeof GetOralQuestionEndpoint>

export type GetOralQuestionRes = Effect.Success<ReturnType<typeof getOralQuestion>>

export type GetOralQuestionError = Effect.Error<ReturnType<typeof getOralQuestion>>

export const listOralRevisions = (req: ListOralRevisionsRequest) =>
  apiAction(api => api.OralCatalogue.ListOralRevisions(req))

export type ListOralRevisionsRequest = InferEndpointRequest<typeof ListOralRevisionsEndpoint>

export type ListOralRevisionsRes = Effect.Success<ReturnType<typeof listOralRevisions>>

export type ListOralRevisionsError = Effect.Error<ReturnType<typeof listOralRevisions>>

export const getOralRevision = (req: GetOralRevisionRequest) =>
  apiAction(api => api.OralCatalogue.GetOralRevision(req))

export type GetOralRevisionRequest = InferEndpointRequest<typeof GetOralRevisionEndpoint>

export type GetOralRevisionRes = Effect.Success<ReturnType<typeof getOralRevision>>

export type GetOralRevisionError = Effect.Error<ReturnType<typeof getOralRevision>>

export const listOralStructureChanges = (req: ListOralStructureChangesRequest) =>
  apiAction(api => api.OralCatalogue.ListOralStructureChanges(req))

export type ListOralStructureChangesRequest = InferEndpointRequest<
  typeof ListOralStructureChangesEndpoint
>

export type ListOralStructureChangesRes = Effect.Success<
  ReturnType<typeof listOralStructureChanges>
>

export type ListOralStructureChangesError = Effect.Error<
  ReturnType<typeof listOralStructureChanges>
>

export const listOralWorkItems = (req: ListOralWorkItemsRequest) =>
  apiAction(api => api.OralCatalogue.ListOralWorkItems(req))

export type ListOralWorkItemsRequest = InferEndpointRequest<typeof ListOralWorkItemsEndpoint>

export type ListOralWorkItemsRes = Effect.Success<ReturnType<typeof listOralWorkItems>>

export type ListOralWorkItemsError = Effect.Error<ReturnType<typeof listOralWorkItems>>

export const listOralRegionalLinks = (req: ListOralRegionalLinksRequest) =>
  apiAction(api => api.OralCatalogue.ListOralRegionalLinks(req))

export type ListOralRegionalLinksRequest = InferEndpointRequest<
  typeof ListOralRegionalLinksEndpoint
>

export type ListOralRegionalLinksRes = Effect.Success<ReturnType<typeof listOralRegionalLinks>>

export type ListOralRegionalLinksError = Effect.Error<ReturnType<typeof listOralRegionalLinks>>

export const listOralCategories = (req: ListOralCategoriesRequest) =>
  apiAction(api => api.OralCatalogue.ListOralCategories(req))

export type ListOralCategoriesRequest = InferEndpointRequest<typeof ListOralCategoriesEndpoint>

export type ListOralCategoriesRes = Effect.Success<ReturnType<typeof listOralCategories>>

export type ListOralCategoriesError = Effect.Error<ReturnType<typeof listOralCategories>>

export const listOralChambers = (req: ListOralChambersRequest) =>
  apiAction(api => api.OralCatalogue.ListOralChambers(req))

export type ListOralChambersRequest = InferEndpointRequest<typeof ListOralChambersEndpoint>

export type ListOralChambersRes = Effect.Success<ReturnType<typeof listOralChambers>>

export type ListOralChambersError = Effect.Error<ReturnType<typeof listOralChambers>>

export const createOralQuestion = (req: CreateOralQuestionRequest) =>
  apiAction(api => api.OralDrafts.CreateOralQuestion(req))

export type CreateOralQuestionRequest = InferEndpointRequest<typeof CreateOralQuestionEndpoint>

export type CreateOralQuestionRes = Effect.Success<ReturnType<typeof createOralQuestion>>

export type CreateOralQuestionError = Effect.Error<ReturnType<typeof createOralQuestion>>

export const openOralDraft = (req: OpenOralDraftRequest) =>
  apiAction(api => api.OralDrafts.OpenOralDraft(req))

export type OpenOralDraftRequest = InferEndpointRequest<typeof OpenOralDraftEndpoint>

export type OpenOralDraftRes = Effect.Success<ReturnType<typeof openOralDraft>>

export type OpenOralDraftError = Effect.Error<ReturnType<typeof openOralDraft>>

export const saveOralDraft = (req: SaveOralDraftRequest) =>
  apiAction(api => api.OralQuestionEditing.SaveOralDraft(req))

export type SaveOralDraftRequest = InferEndpointRequest<typeof SaveOralDraftEndpoint>

export type SaveOralDraftRes = Effect.Success<ReturnType<typeof saveOralDraft>>

export type SaveOralDraftError = Effect.Error<ReturnType<typeof saveOralDraft>>

export const verifyOralDraft = (req: VerifyOralDraftRequest) =>
  apiAction(api => api.OralQuestionEditing.VerifyOralDraft(req))

export type VerifyOralDraftRequest = InferEndpointRequest<typeof VerifyOralDraftEndpoint>

export type VerifyOralDraftRes = Effect.Success<ReturnType<typeof verifyOralDraft>>

export type VerifyOralDraftError = Effect.Error<ReturnType<typeof verifyOralDraft>>

export const publishOralDraft = (req: PublishOralDraftRequest) =>
  apiAction(api => api.OralDrafts.PublishOralDraft(req))

export type PublishOralDraftRequest = InferEndpointRequest<typeof PublishOralDraftEndpoint>

export type PublishOralDraftRes = Effect.Success<ReturnType<typeof publishOralDraft>>

export type PublishOralDraftError = Effect.Error<ReturnType<typeof publishOralDraft>>

export const withdrawOralRevision = (req: WithdrawOralRevisionRequest) =>
  apiAction(api => api.OralQuestionEditing.WithdrawOralRevision(req))

export type WithdrawOralRevisionRequest = InferEndpointRequest<typeof WithdrawOralRevisionEndpoint>

export type WithdrawOralRevisionRes = Effect.Success<ReturnType<typeof withdrawOralRevision>>

export type WithdrawOralRevisionError = Effect.Error<ReturnType<typeof withdrawOralRevision>>

export const releaseOralDraft = (req: ReleaseOralDraftRequest) =>
  apiAction(api => api.OralQuestionEditing.ReleaseOralDraft(req))

export type ReleaseOralDraftRequest = InferEndpointRequest<typeof ReleaseOralDraftEndpoint>

export type ReleaseOralDraftRes = Effect.Success<ReturnType<typeof releaseOralDraft>>

export type ReleaseOralDraftError = Effect.Error<ReturnType<typeof releaseOralDraft>>

export const discardOralDraft = (req: DiscardOralDraftRequest) =>
  apiAction(api => api.OralDrafts.DiscardOralDraft(req))

export type DiscardOralDraftRequest = InferEndpointRequest<typeof DiscardOralDraftEndpoint>

export type DiscardOralDraftRes = Effect.Success<ReturnType<typeof discardOralDraft>>

export type DiscardOralDraftError = Effect.Error<ReturnType<typeof discardOralDraft>>

export const setOralQuestionPaths = (req: SetOralQuestionPathsRequest) =>
  apiAction(api => api.OralQuestionEditing.SetOralQuestionPaths(req))

export type SetOralQuestionPathsRequest = InferEndpointRequest<typeof SetOralQuestionPathsEndpoint>

export type SetOralQuestionPathsRes = Effect.Success<ReturnType<typeof setOralQuestionPaths>>

export type SetOralQuestionPathsError = Effect.Error<ReturnType<typeof setOralQuestionPaths>>

export const reorderOralQuestion = (req: ReorderOralQuestionRequest) =>
  apiAction(api => api.OralQuestionEditing.ReorderOralQuestion(req))

export type ReorderOralQuestionRequest = InferEndpointRequest<typeof ReorderOralQuestionEndpoint>

export type ReorderOralQuestionRes = Effect.Success<ReturnType<typeof reorderOralQuestion>>

export type ReorderOralQuestionError = Effect.Error<ReturnType<typeof reorderOralQuestion>>

export const addOralRegionalLink = (req: AddOralRegionalLinkRequest) =>
  apiAction(api => api.OralQuestionEditing.AddOralRegionalLink(req))

export type AddOralRegionalLinkRequest = InferEndpointRequest<typeof AddOralRegionalLinkEndpoint>

export type AddOralRegionalLinkRes = Effect.Success<ReturnType<typeof addOralRegionalLink>>

export type AddOralRegionalLinkError = Effect.Error<ReturnType<typeof addOralRegionalLink>>

export const removeOralRegionalLink = (req: RemoveOralRegionalLinkRequest) =>
  apiAction(api => api.OralQuestionEditing.RemoveOralRegionalLink(req))

export type RemoveOralRegionalLinkRequest = InferEndpointRequest<
  typeof RemoveOralRegionalLinkEndpoint
>

export type RemoveOralRegionalLinkRes = Effect.Success<ReturnType<typeof removeOralRegionalLink>>

export type RemoveOralRegionalLinkError = Effect.Error<ReturnType<typeof removeOralRegionalLink>>
