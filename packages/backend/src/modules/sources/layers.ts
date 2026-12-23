import * as SourcePdfHandlers from './http/SourcePdfHandlers.js'
import * as HttpEliClient from './infrastructure/integrations/HttpEliClient.js'

export const eliClient = HttpEliClient.layer

export const handlers = SourcePdfHandlers.layer
