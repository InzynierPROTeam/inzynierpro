import { CandidateText } from '@inzpro/api-contracts/modules/candidates/requests/format'
import { Uuid } from '@inzpro/domain/common/id'
import { CandidateStatus } from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

import { CandidateIntakeService } from '../application/CandidateIntakeService.js'

const maximumSubmission = 100

const SubmitCandidates = Tool.make('submit_candidates', {
  description:
    'Submit 1–100 private v2 candidates with a neutral label. Each requires kind (oral or written) and Markdown question. Omit externalId, personal data and assets. Invalid indices are zero-based. No partial writes.',
  parameters: Schema.Struct({
    label: CandidateText,
    description: Schema.optionalKey(CandidateText),
    candidates: Schema.Array(Schema.JsonObject).check(
      Schema.isMinLength(1),
      Schema.isMaxLength(maximumSubmission),
    ),
  }),
  success: Schema.Union([
    Schema.Struct({
      batchId: Uuid,
      candidates: Schema.Array(Schema.Struct({ id: Uuid, status: CandidateStatus })),
    }),
    Schema.Struct({ invalidIndices: Schema.Array(Schema.Int) }),
  ]),
  failure: ToolRefused,
  dependencies: [
    CurrentStaff,
    StaffAccess,

    ProposalLimits,
    Transaction,
    CandidateIntakeService,
  ],
})

export const CandidateToolkit = Toolkit.make(SubmitCandidates)
