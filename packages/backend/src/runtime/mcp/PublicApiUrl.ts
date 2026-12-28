import { Context } from 'effect'

export class PublicApiUrl extends Context.Service<PublicApiUrl, URL>()(
  'backend/runtime/mcp/PublicApiUrl',
) {}
