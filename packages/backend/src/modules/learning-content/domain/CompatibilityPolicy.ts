import { Option } from 'effect'

import type { ProposalBasis, ProposalSource } from './ContentProposal.js'

export const needsCompatibilityCheck = (
  basis: Option.Option<ProposalBasis>,
  sources: ReadonlyArray<ProposalSource>,
) =>
  Option.exists(basis, found => found.readRevisionId !== found.currentRevisionId) ||
  sources.some(source => source.changed)
