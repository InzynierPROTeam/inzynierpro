import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { PdfPage } from '../../domain/syllabi/SyllabusReadingModel.js'

export class SyllabusPdfReader extends Context.Service<
  SyllabusPdfReader,
  {
    readonly pages: (body: Uint8Array) => Effect.Effect<ReadonlyArray<PdfPage>, InfrastructureError>
  }
>()('backend/sources/SyllabusPdfReader') {}
