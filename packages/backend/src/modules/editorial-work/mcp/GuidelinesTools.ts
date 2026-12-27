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
  read_guidelines: () =>
    CurrentStaff.use(({ userId }) =>
      GetGuidelinesQuery.execute({ actorId: userId, number: Option.none() }),
    ).pipe(
      Effect.map(({ number, content }) => ({ version: number, markdown: toMarkdown(content) })),
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(contentAccessRefusal),
        GuidelinesVersionNotFound: () => refuse(noGuidelines),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
