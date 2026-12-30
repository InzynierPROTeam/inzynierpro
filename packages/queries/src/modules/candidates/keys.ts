import type {
  ListCandidateBatchesRequest,
  ListCandidatesRequest,
  GetCandidateRequest,
} from '@inzpro/api-client/modules/candidates'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const candidateKeys = {
  all: ['candidates'] as const,
  account: (id: UserId) => [...candidateKeys.all, id] as const,
  listCandidateBatches: (id: UserId, req: ListCandidateBatchesRequest) =>
    [...candidateKeys.account(id), 'listCandidateBatches', req] as const,
  listCandidates: (id: UserId, req: ListCandidatesRequest) =>
    [...candidateKeys.account(id), 'listCandidates', req] as const,
  getCandidate: (id: UserId, req: GetCandidateRequest) =>
    [...candidateKeys.account(id), 'getCandidate', req] as const,
}
