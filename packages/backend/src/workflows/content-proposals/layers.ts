import { Layer } from 'effect'
import { McpServer } from 'effect/ai'

import * as ContentProposalHandlers from './http/ContentProposalHandlers.js'
import { ContentProposalToolkit } from './mcp/ContentProposalToolkit.js'
import * as ContentProposalTools from './mcp/ContentProposalTools.js'
import { DraftReviewToolkit } from './mcp/DraftReviewToolkit.js'
import * as DraftReviewTools from './mcp/DraftReviewTools.js'

export const handlers = ContentProposalHandlers.layer

export const mcpTools = Layer.merge(
  McpServer.toolkit(DraftReviewToolkit).pipe(Layer.provide(DraftReviewTools.layer)),
  McpServer.toolkit(ContentProposalToolkit).pipe(Layer.provide(ContentProposalTools.layer)),
)
