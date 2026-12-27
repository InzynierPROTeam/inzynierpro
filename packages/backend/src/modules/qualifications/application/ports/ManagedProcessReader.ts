import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ManagedProcess } from '../../domain/ManagedProcess.js'

export class ManagedProcessReader extends Context.Service<
  ManagedProcessReader,
  {
    readonly process: (
      generalChamberId: GeneralChamberId,
    ) => Effect.Effect<ManagedProcess, InfrastructureError>
  }
>()('backend/qualifications/ManagedProcessReader') {}
