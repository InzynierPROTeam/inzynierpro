import { Effect } from 'effect'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as CreateDocumentCategoryCommand from '../application/CreateDocumentCategoryCommand.js'
import * as ProposeCategoryCommand from '../application/ProposeCategoryCommand.js'
import { OralCategoryToolkit } from './OralCategoryToolkit.js'

const propose = (input: Parameters<typeof ProposeCategoryCommand.execute>[0]['input']) =>
  Effect.gen(function* () {
    const { userId } = yield* CurrentStaff
    yield* (yield* ProposalLimits).take(userId)

    return yield* ProposeCategoryCommand.execute({ actorId: userId, input })
  }).pipe(
    Effect.catchTags({
      StaffPermissionMissing: () => refuse('Requires content:edit.'),
      WorkChangeRefused: () => refuse('Unknown category or qualification path.'),
      InfrastructureError: reportInfrastructureFailure,
    }),
  )

export const layer = OralCategoryToolkit.toLayer({
  propose_topic_category: propose,
  propose_subcategory: propose,
  create_document_category: ({ documentId, name }) =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff
      yield* (yield* ProposalLimits).take(userId)

      return yield* CreateDocumentCategoryCommand.execute({ userId, documentId, name })
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse('Requires content:edit.'),
        QuestionDocumentNotFound: () => refuse('Unknown reference document.'),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
