import {
  ChamberUpdate,
  ExamSessionUpdate,
  OfficeUpdate,
  StageDateUpdate,
  UpdatedChamber,
  WebsiteUpdate,
} from '@inzpro/api-contracts/modules/chamber-updates/requests'
import { chamberOwnerKinds } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { ProcessStageId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { ChamberProposalWork } from '~backend/modules/editorial-work/public.js'
import { ChamberRecords, ChamberUpdateProposals } from '~backend/modules/qualifications/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

const Chamber = Schema.Struct({
  kind: Schema.Literals(chamberOwnerKinds),
  id: Schema.String,
  shortName: Schema.String,
})

const Details = Schema.Struct({
  offices: Schema.Array(OfficeUpdate),
  websites: Schema.Array(WebsiteUpdate),
  stages: Schema.Array(Schema.Struct({ stageId: ProcessStageId, name: Schema.String })),
  stageDates: Schema.Array(StageDateUpdate),
  examSessions: Schema.Array(ExamSessionUpdate),
})

const ReadChamberData = Tool.make('read_chamber_data', {
  description:
    'Lists the chambers. With a chamber, also returns its offices, websites and, for a general chamber, its process stages, stage dates and exam sessions, each in the form propose_chamber_update takes.',
  parameters: Schema.Struct({ chamber: Schema.optionalKey(UpdatedChamber) }),
  success: Schema.Struct({
    chambers: Schema.Array(Chamber),
    details: Schema.optionalKey(Details),
  }),
  failure: ToolRefused,
  dependencies: [CurrentStaff, StaffAccess, ChamberRecords],
}).annotate(Tool.Readonly, true)

const ProposeChamberUpdate = Tool.make('propose_chamber_update', {
  description:
    'Proposes a change of chamber contacts or dates read from an official page, given as entry.sourceUrl. Send the whole record, starting from read_chamber_data. A null officeId or websiteId adds a new one. An editor applies or rejects it; nothing changes until then.',
  parameters: Schema.Struct({ change: ChamberUpdate }),
  success: Schema.Struct({ workItemId: WorkItemId }),
  failure: ToolRefused,
  dependencies: [
    CurrentStaff,
    ProposalLimits,
    StaffChanges,
    Transaction,
    ChamberRecords,
    ChamberProposalWork,
    ChamberUpdateProposals,
  ],
}).annotate(Tool.Destructive, false)

export const ChamberDataToolkit = Toolkit.make(ReadChamberData, ProposeChamberUpdate)
