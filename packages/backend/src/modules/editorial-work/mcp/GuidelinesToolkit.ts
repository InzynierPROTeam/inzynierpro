import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

import { GuidelinesReader } from '../application/ports/GuidelinesReader.js'

const ReadGuidelines = Tool.make('read_guidelines', {
  description:
    'Returns the current editorial guidelines as Markdown, with their version number. Read them before you propose content.',
  success: Schema.Struct({ version: GuidelinesVersionNumber, markdown: Schema.String }),
  failure: ToolRefused,
  dependencies: [CurrentStaff, StaffAccess, GuidelinesReader],
}).annotate(Tool.Readonly, true)

export const GuidelinesToolkit = Toolkit.make(ReadGuidelines)
