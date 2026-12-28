import { Layer } from 'effect'
import { McpServer } from 'effect/ai'

import { AccountDeletion } from './application/AccountDeletion.js'
import { AccountSessions } from './application/AccountSessions.js'
import { UserLocks } from './application/UserLocks.js'
import { UserProfiles } from './application/UserProfiles.js'
import * as AuthHandlers from './http/AuthHandlers.js'
import * as ConnectedAppHandlers from './http/ConnectedAppHandlers.js'
import * as IdentityHandlers from './http/IdentityHandlers.js'
import * as ProfileSettingsHandlers from './http/ProfileSettingsHandlers.js'
import * as AuthAccountRepository from './infrastructure/integrations/AuthAccountRepository.js'
import * as AuthLoginSessionRepository from './infrastructure/integrations/AuthLoginSessionRepository.js'
import * as StaffMcpCallers from './infrastructure/integrations/StaffMcpCallers.js'
import * as SqlAccessTokenReader from './infrastructure/persistence/SqlAccessTokenReader.js'
import * as SqlAccountDeletionReader from './infrastructure/persistence/SqlAccountDeletionReader.js'
import * as SqlAccountDeletionRepository from './infrastructure/persistence/SqlAccountDeletionRepository.js'
import * as SqlConnectedAppReader from './infrastructure/persistence/SqlConnectedAppReader.js'
import * as SqlConnectedAppRepository from './infrastructure/persistence/SqlConnectedAppRepository.js'
import * as SqlLoginSessionReader from './infrastructure/persistence/SqlLoginSessionReader.js'
import * as SqlProfileReader from './infrastructure/persistence/SqlProfileReader.js'
import * as SqlUserLockRepository from './infrastructure/persistence/SqlUserLockRepository.js'
import { IdentityToolkit } from './mcp/IdentityToolkit.js'
import * as IdentityTools from './mcp/IdentityTools.js'

export const adapters = Layer.mergeAll(
  SqlConnectedAppReader.layer,
  SqlConnectedAppRepository.layer,
  SqlAccountDeletionReader.layer,
  SqlAccountDeletionRepository.layer,
  SqlLoginSessionReader.layer,
  SqlProfileReader.layer,
  SqlUserLockRepository.layer,
)

export const services = Layer.mergeAll(AccountDeletion.layer, UserLocks.layer, UserProfiles.layer)

export const sessions = AccountSessions.layer.pipe(Layer.provide(AuthLoginSessionRepository.layer))

export const auth = Layer.mergeAll(AuthAccountRepository.layer, sessions)

export const handlers = Layer.mergeAll(
  IdentityHandlers.layer,
  ProfileSettingsHandlers.layer,
  ConnectedAppHandlers.layer,
)

export const mcpTools = McpServer.toolkit(IdentityToolkit).pipe(Layer.provide(IdentityTools.layer))

export const mcpCallers = StaffMcpCallers.layer.pipe(Layer.provide(SqlAccessTokenReader.layer))

export const routes = AuthHandlers.layer
