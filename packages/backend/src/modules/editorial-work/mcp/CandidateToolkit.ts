import { CandidateText } from '@inzpro/api-contracts/modules/candidates/requests/format'
import { CandidateContext } from '@inzpro/api-contracts/modules/candidates/responses'
import { Uuid } from '@inzpro/domain/common/id'
import {
  CandidateStatus,
  CandidateKind,
  RejectionReason,
} from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'

import { CandidateEditingService } from '../application/CandidateEditingService.js'
import { CandidateIntakeService } from '../application/CandidateIntakeService.js'
import { ClaimFilters } from '../domain/ClaimFilters.js'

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

export const CandidateToolkit = Toolkit.make(
  SubmitCandidates,
  Tool.make('read_candidate', {
    description:
      'Read sanitized material, assessment, classification and evidence hints, private temporary references and explained matches. Fetch full sources separately. Preserve distinct objectives and variants.',
    parameters: Schema.Struct({ id: Uuid }),
    success: Schema.Struct({
      ...CandidateContext.fields,
      matches: Schema.Array(
        Schema.Struct({
          id: Uuid,
          kind: Schema.String,
          question: Schema.String,
          state: Schema.String,
          reasons: Schema.Array(Schema.String),
          revisionId: Schema.NullOr(Uuid),
        }),
      ),
    }),
    failure: ToolRefused,
    dependencies: [CandidateEditingService, CurrentStaff, StaffAccess, FileStorage, Transaction],
  }),
  Tool.make('resolve_candidate', {
    description:
      'Resolve your live claim. Provide a specific blocker for needs_review, a rejection reason, or a duplicate target.',
    parameters: Schema.Struct({
      id: Uuid,
      decision: Schema.Union([
        Schema.Struct({ status: Schema.Literal('needs_review'), note: CandidateText }),
        Schema.Struct({
          status: Schema.Literal('rejected'),
          reason: RejectionReason,
          note: Schema.optionalKey(CandidateText),
        }),
        Schema.Struct({
          status: Schema.Literal('duplicate'),
          target: Schema.Struct({
            targetType: Schema.Literals(['question', 'candidate']),
            targetId: Uuid,
          }),
        }),
      ]),
    }),
    success: Schema.Struct({ id: Uuid, status: CandidateStatus }),
    failure: ToolRefused,
    dependencies: [
      CandidateEditingService,
      CurrentStaff,
      StaffChanges,
      ProposalLimits,
      Transaction,
    ],
  }),
  Tool.make('next_candidates', {
    description:
      'Claim new candidates for two hours. Default 5, maximum 20. Read each with read_candidate.',
    parameters: Schema.Struct({
      ...ClaimFilters.fields,
      limit: Schema.optionalKey(ClaimFilters.fields.limit),
    }),
    success: Schema.Struct({
      candidates: Schema.Array(
        Schema.Struct({
          id: Uuid,
          batchId: Uuid,
          status: CandidateStatus,
          question: Schema.String,
          kind: CandidateKind,
        }),
      ),
    }),
    failure: ToolRefused,
    dependencies: [
      CandidateEditingService,
      CurrentStaff,
      StaffChanges,
      ProposalLimits,
      Transaction,
    ],
  }),
)
