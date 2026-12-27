import { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { WorkItemDescriptions, WorkItemSources } from '~backend/modules/editorial-work/public.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

const Text = Schema.NullOr(Schema.String)

const Recall = Schema.Struct({
  position: Schema.Int,
  text: Schema.String,
  wordingCertainty: Schema.String,
  note: Text,
  assessment: Text,
  questionId: Schema.NullOr(Uuid),
})

export const WorkItemContextSource = Schema.Struct({
  type: Schema.String,
  path: Text,
  category: Text,
  comment: Text,
  text: Text,
  location: Text,
  revisionId: Schema.NullOr(Uuid),
  questionId: Schema.NullOr(Uuid),
  examPart: Text,
  examDate: Text,
  examSession: Text,
  chamber: Text,
  recalls: Schema.Array(Recall),
})

export type WorkItemContextSource = typeof WorkItemContextSource.Type

export const WorkItemContext = Schema.Struct({
  id: WorkItemId,
  kind: Schema.String,
  status: Schema.String,
  priority: Schema.String,
  title: Text,
  description: Schema.String,
  chamberDataReason: Text,
  questions: Schema.Array(Schema.Struct({ kind: QuestionContentRevisionKind, questionId: Uuid })),
  sources: Schema.Struct({
    total: Schema.Int,
    page: PageNumber,
    items: Schema.Array(WorkItemContextSource),
  }),
})

const ReadWorkItem = Tool.make('read_work_item', {
  description:
    'Returns a work item with the questions it concerns and what learners reported, without who reported it. Sources are paged.',
  parameters: Schema.Struct({
    workItemId: WorkItemId,
    sourcePage: Schema.optionalKey(PageNumber),
  }),
  success: WorkItemContext,
  failure: ToolRefused,
  dependencies: [
    CurrentStaff,
    StaffAccess,
    WorkItemDescriptions,
    WorkItemSources,
    SubmissionsForEditors,
    EditorialQuestions,
  ],
}).annotate(Tool.Readonly, true)

export const WorkItemContextToolkit = Toolkit.make(ReadWorkItem)
