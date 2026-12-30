import { Schema } from 'effect'

export const newCandidate = 'new'
export const rejectedCandidate = 'rejected'
export const reviewCandidate = 'needs_review'

export const candidateStatuses = [
  newCandidate,
  'claimed',
  'converted',
  'duplicate',
  rejectedCandidate,
  reviewCandidate,
] as const

export const CandidateStatus = Schema.Literals(candidateStatuses)

export type CandidateStatus = typeof CandidateStatus.Type

export const candidateOrigins = ['manual', 'initial', 'recalled', 'mcp'] as const
export const CandidateOrigin = Schema.Literals(candidateOrigins)

export type CandidateOrigin = typeof CandidateOrigin.Type

export const candidateKinds = ['oral', 'written'] as const
export const CandidateKind = Schema.Literals(candidateKinds)

export type CandidateKind = typeof CandidateKind.Type

export const rejectionReasons = [
  'out_of_scope',
  'outdated',
  'unrepairable',
  'not_a_question',
] as const

export const RejectionReason = Schema.Literals(rejectionReasons)

export const candidateDecisionSources = (status: CandidateStatus): readonly CandidateStatus[] => {
  switch (status) {
    case newCandidate:
      return [rejectedCandidate, reviewCandidate]
    case rejectedCandidate:
      return [newCandidate, reviewCandidate]
    case reviewCandidate:
      return [newCandidate]
    default:
      return []
  }
}
