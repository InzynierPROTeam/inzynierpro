import {
  type CreateKnowledgeCheckEndpoint,
  type ListKnowledgeChecksEndpoint,
  type OpenKnowledgeCheckDraftEndpoint,
  type SaveKnowledgeCheckDraftEndpoint,
  type ReapproveKnowledgeCheckEndpoint,
  type WithdrawKnowledgeCheckRevisionEndpoint,
  type DiscardKnowledgeCheckDraftEndpoint,
  type ListOralKnowledgeChecksEndpoint,
  type ListKnowledgeCheckRevisionsEndpoint,
  type PublishKnowledgeCheckDraftEndpoint,
} from '@inzpro/api-contracts/modules/knowledge-check-content/api'
import { type Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import { type InferEndpointRequest } from '~api-client/lib/types.js'

export const listOralKnowledgeChecks = (req: ListOralKnowledgeChecksRequest) =>
  apiAction(api => api.KnowledgeCheckCatalogue.ListOralKnowledgeChecks(req))

export type ListOralKnowledgeChecksRequest = InferEndpointRequest<
  typeof ListOralKnowledgeChecksEndpoint
>

export type ListOralKnowledgeChecksRes = Effect.Success<ReturnType<typeof listOralKnowledgeChecks>>

export type ListOralKnowledgeChecksError = Effect.Error<ReturnType<typeof listOralKnowledgeChecks>>

export const listKnowledgeCheckRevisions = (req: ListKnowledgeCheckRevisionsRequest) =>
  apiAction(api => api.KnowledgeCheckCatalogue.ListKnowledgeCheckRevisions(req))

export type ListKnowledgeCheckRevisionsRequest = InferEndpointRequest<
  typeof ListKnowledgeCheckRevisionsEndpoint
>

export type ListKnowledgeCheckRevisionsRes = Effect.Success<
  ReturnType<typeof listKnowledgeCheckRevisions>
>

export type ListKnowledgeCheckRevisionsError = Effect.Error<
  ReturnType<typeof listKnowledgeCheckRevisions>
>

export const createKnowledgeCheck = (req: CreateKnowledgeCheckRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.CreateKnowledgeCheck(req))

export type CreateKnowledgeCheckRequest = InferEndpointRequest<typeof CreateKnowledgeCheckEndpoint>

export type CreateKnowledgeCheckRes = Effect.Success<ReturnType<typeof createKnowledgeCheck>>

export type CreateKnowledgeCheckError = Effect.Error<ReturnType<typeof createKnowledgeCheck>>

export const publishKnowledgeCheckDraft = (req: PublishKnowledgeCheckDraftRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft(req))

export type PublishKnowledgeCheckDraftRequest = InferEndpointRequest<
  typeof PublishKnowledgeCheckDraftEndpoint
>

export type PublishKnowledgeCheckDraftRes = Effect.Success<
  ReturnType<typeof publishKnowledgeCheckDraft>
>

export type PublishKnowledgeCheckDraftError = Effect.Error<
  ReturnType<typeof publishKnowledgeCheckDraft>
>

export const listKnowledgeChecks = (req: ListKnowledgeChecksRequest) =>
  apiAction(api => api.KnowledgeCheckCatalogue.ListKnowledgeChecks(req))

export type ListKnowledgeChecksRequest = InferEndpointRequest<typeof ListKnowledgeChecksEndpoint>

export type ListKnowledgeChecksRes = Effect.Success<ReturnType<typeof listKnowledgeChecks>>

export type ListKnowledgeChecksError = Effect.Error<ReturnType<typeof listKnowledgeChecks>>

export const openKnowledgeCheckDraft = (req: OpenKnowledgeCheckDraftRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.OpenKnowledgeCheckDraft(req))

export type OpenKnowledgeCheckDraftRequest = InferEndpointRequest<
  typeof OpenKnowledgeCheckDraftEndpoint
>

export type OpenKnowledgeCheckDraftRes = Effect.Success<ReturnType<typeof openKnowledgeCheckDraft>>

export type OpenKnowledgeCheckDraftError = Effect.Error<ReturnType<typeof openKnowledgeCheckDraft>>

export const saveKnowledgeCheckDraft = (req: SaveKnowledgeCheckDraftRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.SaveKnowledgeCheckDraft(req))

export type SaveKnowledgeCheckDraftRequest = InferEndpointRequest<
  typeof SaveKnowledgeCheckDraftEndpoint
>

export type SaveKnowledgeCheckDraftRes = Effect.Success<ReturnType<typeof saveKnowledgeCheckDraft>>

export type SaveKnowledgeCheckDraftError = Effect.Error<ReturnType<typeof saveKnowledgeCheckDraft>>

export const reapproveKnowledgeCheck = (req: ReapproveKnowledgeCheckRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.ReapproveKnowledgeCheck(req))

export type ReapproveKnowledgeCheckRequest = InferEndpointRequest<
  typeof ReapproveKnowledgeCheckEndpoint
>

export type ReapproveKnowledgeCheckRes = Effect.Success<ReturnType<typeof reapproveKnowledgeCheck>>

export type ReapproveKnowledgeCheckError = Effect.Error<ReturnType<typeof reapproveKnowledgeCheck>>

export const withdrawKnowledgeCheckRevision = (req: WithdrawKnowledgeCheckRevisionRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.WithdrawKnowledgeCheckRevision(req))

export type WithdrawKnowledgeCheckRevisionRequest = InferEndpointRequest<
  typeof WithdrawKnowledgeCheckRevisionEndpoint
>

export type WithdrawKnowledgeCheckRevisionRes = Effect.Success<
  ReturnType<typeof withdrawKnowledgeCheckRevision>
>

export type WithdrawKnowledgeCheckRevisionError = Effect.Error<
  ReturnType<typeof withdrawKnowledgeCheckRevision>
>

export const discardKnowledgeCheckDraft = (req: DiscardKnowledgeCheckDraftRequest) =>
  apiAction(api => api.KnowledgeCheckDrafts.DiscardKnowledgeCheckDraft(req))

export type DiscardKnowledgeCheckDraftRequest = InferEndpointRequest<
  typeof DiscardKnowledgeCheckDraftEndpoint
>

export type DiscardKnowledgeCheckDraftRes = Effect.Success<
  ReturnType<typeof discardKnowledgeCheckDraft>
>

export type DiscardKnowledgeCheckDraftError = Effect.Error<
  ReturnType<typeof discardKnowledgeCheckDraft>
>
