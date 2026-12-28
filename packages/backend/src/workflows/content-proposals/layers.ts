import { Layer } from 'effect'
import { McpServer } from 'effect/ai'

import * as ContentProposalHandlers from './http/ContentProposalHandlers.js'
import { ContentProposalToolkit } from './mcp/ContentProposalToolkit.js'
import * as ContentProposalTools from './mcp/ContentProposalTools.js'

export const handlers = ContentProposalHandlers.layer

export const mcpTools = McpServer.toolkit(ContentProposalToolkit).pipe(
  Layer.provide(ContentProposalTools.layer),
)
