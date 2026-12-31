import { Schema } from 'effect'

export const newCandidate = 'new'
export const rejectedCandidate = 'rejected'
export const reviewCandidate = 'needs_review'

export const claimedCandidate = 'claimed'
export const convertedCandidate = 'converted'
export const duplicateCandidate = 'duplicate'
export const manualOrigin = 'manual'
export const initialOrigin = 'initial'
export const recalledOrigin = 'recalled'
export const mcpOrigin = 'mcp'
export const oralCandidate = 'oral'
export const writtenCandidate = 'written'
export const outOfScope = 'out_of_scope'
export const notAQuestion = 'not_a_question'
export const outdated = 'outdated'
export const unrepairable = 'unrepairable'

export const candidateStatuses = [
  newCandidate,
  claimedCandidate,
  convertedCandidate,
  duplicateCandidate,
  rejectedCandidate,
  reviewCandidate,
] as const

export const CandidateStatus = Schema.Literals(candidateStatuses)

export type CandidateStatus = typeof CandidateStatus.Type

export const candidateOrigins = [manualOrigin, initialOrigin, recalledOrigin, mcpOrigin] as const
export const CandidateOrigin = Schema.Literals(candidateOrigins)

export type CandidateOrigin = typeof CandidateOrigin.Type

export const candidateKinds = [oralCandidate, writtenCandidate] as const
export const CandidateKind = Schema.Literals(candidateKinds)

export type CandidateKind = typeof CandidateKind.Type

export const rejectionReasons = [outOfScope, outdated, unrepairable, notAQuestion] as const

export const RejectionReason = Schema.Literals(rejectionReasons)

export const candidateDecisionSources = (status: CandidateStatus): readonly CandidateStatus[] => {
  switch (status) {
    case newCandidate:
      return [rejectedCandidate, reviewCandidate]
    case rejectedCandidate:
      return [newCandidate, reviewCandidate, claimedCandidate]
    case reviewCandidate:
      return [newCandidate, claimedCandidate]
    default:
      return []
  }
}
