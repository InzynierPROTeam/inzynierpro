import { Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudySessionReader } from './ports/StudySessionReader.js'
import type { SessionKey } from './ports/StudySessionRepository.js'

export const readStoredStudySession = Effect.fn('StoredStudySession.readStoredStudySession')(
  function* (key: SessionKey) {
    const studySessionReader = yield* StudySessionReader

    return yield* Effect.fromOption(yield* studySessionReader.find(key))
  },
  InfrastructureError.wrap('StoredStudySession'),
)
