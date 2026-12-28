import { Layer } from 'effect'
import { McpServer } from 'effect/ai'

import * as IntakeHandlers from './http/IntakeHandlers.js'
import * as WorkSubmissionHandlers from './http/WorkSubmissionHandlers.js'
import { WorkItemContextToolkit } from './mcp/WorkItemContextToolkit.js'
import * as WorkItemContextTools from './mcp/WorkItemContextTools.js'

export const handlers = Layer.mergeAll(IntakeHandlers.layer, WorkSubmissionHandlers.layer)

export const mcpTools = McpServer.toolkit(WorkItemContextToolkit).pipe(
  Layer.provide(WorkItemContextTools.layer),
)
