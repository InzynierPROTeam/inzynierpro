import { Api } from '@inzpro/api-contracts/api'
import { InfrastructureBoundary } from '~backend/runtime/http/InfrastructureBoundary.js'

export class ServerApi extends Api.middleware(InfrastructureBoundary) {}
