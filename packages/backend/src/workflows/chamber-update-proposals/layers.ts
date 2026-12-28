import { Layer } from 'effect'
import { McpServer } from 'effect/ai'

import * as ChamberUpdateHandlers from './http/ChamberUpdateHandlers.js'
import { ChamberDataToolkit } from './mcp/ChamberDataToolkit.js'
import * as ChamberDataTools from './mcp/ChamberDataTools.js'

export const handlers = ChamberUpdateHandlers.layer

export const mcpTools = McpServer.toolkit(ChamberDataToolkit).pipe(
  Layer.provide(ChamberDataTools.layer),
)
