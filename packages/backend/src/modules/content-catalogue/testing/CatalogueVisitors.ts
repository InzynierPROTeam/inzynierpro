import { Api } from '@inzpro/api-contracts/api'
import { contentEditPermission, noTeamAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { Effect, Layer } from 'effect'
import { HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

export const catalogueRuntime = Layer.merge(examRuntime, onTestDatabase(staffModule))

export const editorVisitor = staffVisitor({
  role: staffRole,
  permissions: [contentEditPermission],
})

export const outsiderVisitor = staffVisitor(noTeamAccess)

export const signedOutClient = Effect.gen(function* () {
  const httpServer = yield* HttpServer.HttpServer

  return yield* HttpApiClient.make(Api, {
    baseUrl: HttpServer.formatAddress(httpServer.address),
  })
})
