import { generalGuidelines } from '@inzpro/domain/modules/guidelines/guidelines'
import { toMarkdown } from '@inzpro/rich-content/to-markdown'
import { Effect, Option } from 'effect'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import {
  contentAccessRefusal,
  refuse,
  reportInfrastructureFailure,
} from '~backend/runtime/mcp/ToolBoundary.js'

import * as GetGuidelinesQuery from '../application/guidelines/GetGuidelinesQuery.js'
import { GuidelinesToolkit } from './GuidelinesToolkit.js'

const noGuidelines = 'There are no editorial guidelines yet.'

export const layer = GuidelinesToolkit.toLayer({
  read_guidelines: ({ kind }) =>
    CurrentStaff.use(({ userId }) =>
      Effect.forEach(
        kind === generalGuidelines ? ([kind] as const) : ([generalGuidelines, kind] as const),
        requested =>
          GetGuidelinesQuery.execute({
            actorId: userId,
            kind: requested,
            number: Option.none(),
          }).pipe(
            Effect.map(({ number, content }) => ({
              kind: requested,
              version: number,
              markdown: toMarkdown(content),
            })),
          ),
        { concurrency: 'unbounded' },
      ),
    ).pipe(
      Effect.map(guidelines => ({ guidelines })),
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(contentAccessRefusal),
        GuidelinesVersionNotFound: () => refuse(noGuidelines),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
