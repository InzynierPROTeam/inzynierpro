import { CategoryPathsPayload } from '@inzpro/api-contracts/modules/oral-categories/requests'
import { ManagedCategoryPayload } from '@inzpro/api-contracts/modules/oral-categories/requests'
import { CreatedOralCategory } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

import { ProposalWork } from '../application/work-items/ProposalWork.js'

const dependencies = [CurrentStaff, ProposalLimits, StaffChanges, Transaction, OralCategoryTree]

const proposal = {
  success: Schema.Struct({ workItemId: WorkItemId }),
  failure: ToolRefused,
  dependencies: [...dependencies, QualificationDirectory, ProposalWork],
}

export const OralCategoryToolkit = Toolkit.make(
  Tool.make('propose_topic_category', {
    ...proposal,
    description: 'Request staff approval of a topic with suggested paths.',
    parameters: Schema.Struct({ ...ManagedCategoryPayload.fields, ...CategoryPathsPayload.fields }),
  }).annotate(Tool.Destructive, false),
  Tool.make('propose_subcategory', {
    ...proposal,
    description:
      'Request staff approval of a child under an existing root. It inherits the document and paths.',
    parameters: Schema.Struct({
      ...ManagedCategoryPayload.fields,
      categoryId: OralQuestionCategoryId,
    }),
  }).annotate(Tool.Destructive, false),
  Tool.make('create_document_category', {
    description:
      'Create or reuse the oral category for this document and append it to each current in-scope path.',
    parameters: Schema.Struct({
      documentId: ReferenceDocumentId,
      name: ManagedCategoryPayload.fields.name,
    }),
    success: CreatedOralCategory,
    failure: ToolRefused,
    dependencies,
  }).annotate(Tool.Destructive, false),
)
