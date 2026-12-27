import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import { EliClient } from '../ports/EliClient.js'
import { SourceReader } from '../ports/SourceReader.js'

type Input = { readonly actorId: UserId; readonly citation: string }

export const execute = Effect.fn('Sources.LookupCitationQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const identifier = readCitation(input.citation)

  if (Option.isNone(identifier)) {
    return yield* new SyllabusNotFound()
  }

  const eliClient = yield* EliClient
  const sourceReader = yield* SourceReader
  const { metadata } = yield* eliClient.publication(identifier.value)
  const document = yield* sourceReader.byEliIdentifier(metadata.documentIdentifier)

  return { identifier: identifier.value, title: metadata.title, document }
})
