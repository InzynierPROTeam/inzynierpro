import { WorkQuery } from '@inzpro/api-contracts/modules/work-items/requests'
import type { SyllabusReview, WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import type { Uuid } from '@inzpro/domain/common/id'
import {
  ascendingSort,
  PageNumber,
  PageLimit,
  defaultPageLimit,
  pageLimitOptions,
} from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  addedSyllabusItem,
  changedSyllabusItem,
  documentWithoutQuestionsAdvisory,
  invalidatedBlueprintAdvisory,
  outsidePartialScopeAdvisory,
  removedSyllabusItem,
  type SyllabusBlocker,
  type SyllabusChangeAspect,
} from '@inzpro/domain/modules/learning-content/syllabus'
import {
  missingStageDatesReason,
  staleContactsDays,
  staleContactsReason,
  unconfirmedDatesReason,
} from '@inzpro/domain/modules/work-items/chamber-data-check'
import {
  type WorkStatus,
  workStatusOpen,
  workStatusInProgress,
} from '@inzpro/domain/modules/work-items/work-item'
import { toast } from '@inzpro/ui/components/toast'
import { formatNumber } from '@inzpro/utils/number'
import { joinWithDivider } from '@inzpro/utils/string'
import { getRouteApi } from '@tanstack/react-router'
import { Match, Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

const chamberDataTitles = {
  [staleContactsReason]: (chamber: string) =>
    m['work.chamberData.staleContacts']({ chamber, days: staleContactsDays }),
  [unconfirmedDatesReason]: (chamber: string) =>
    m['work.chamberData.unconfirmedDates']({ chamber }),
  [missingStageDatesReason]: (chamber: string) =>
    m['work.chamberData.missingStageDates']({ chamber }),
}

export const workItemTitle = ({
  title,
  chamberDataReason,
}: Pick<WorkItem, 'title' | 'chamberDataReason'>) =>
  chamberDataReason && title ? chamberDataTitles[chamberDataReason](title) : title

export const workRoute = getRouteApi('/_authenticated/_staff/work/')
export const createTaskRoute = getRouteApi('/_authenticated/_staff/work/add')
export const detailRoute = getRouteApi('/_authenticated/_staff/work/$id')

const { kind, status, priority, assignee, pathId, sortBy, sortDirection, sourceId } =
  WorkQuery.fields

export const QueueSearch = Schema.Struct({
  kind,
  status,
  priority,
  assignee,
  pathId,
  sortBy,
  sortDirection,
  sourceId,
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
  hidden: Schema.optional(Schema.String),
})

export type QueueSearch = typeof QueueSearch.Type

export const chosenAssigneeId = (assignee: QueueSearch['assignee']) =>
  Schema.is(UserId)(assignee) ? assignee : undefined

export const workRequest = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
  sortBy: sort = 'priority',
  sortDirection: direction = ascendingSort,
  kind,
  status,
  priority,
  assignee,
  pathId,
  sourceId,
}: QueueSearch) => ({
  query: {
    kind,
    status,
    priority,
    assignee,
    pathId,
    sourceId,
    page,
    limit: PageLimit.make(pageSize),
    sortBy: sort,
    sortDirection: direction,
  },
})

const names = {
  priority: m['work.priority'],
  status: m['work.status'],
  kind: m['work.kind'],
  assignee: m['work.assignee'],
  unassigned: m['work.unassigned'],
  me: m['work.me'],
  active: m['work.active'],
  open: m['work.open'],
  in_progress: m['work.in_progress'],
  done: m['work.done'],
  dismissed: m['work.dismissed'],
  merged: m['work.merged'],
  low: m['work.low'],
  normal: m['work.normal'],
  high: m['work.high'],
  urgent: m['work.urgent'],
  question_issue: m['work.question_issue'],
  app_issue: m['work.app_issue'],
  recalled_questions: m['work.recalled_questions'],
  task: m['work.task'],
  personal_data_check: m['work.personal_data_check'],
  chamber_data_check: m['work.chamber_data_check'],
  content_proposal: m['work.content_proposal'],
  chamber_update_proposal: m['work.chamber_update_proposal'],
  general_chamber: m['work.general_chamber'],
  district_chamber: m['work.district_chamber'],
  reference_check: m['work.reference_check'],
  edition_review: m['work.edition_review'],
  syllabus_review: m['work.syllabus_review'],
  eli_build: m['work.eli_build'],
  note: m['work.note'],
  comment: m['work.comment'],
  candidate: m['work.candidate'],
  duplicate: m['work.duplicate'],
  unusable: m['work.unusable'],
  fix: m['work.fix'],
  developed: m['work.developed'],
  assessment: m['work.assessment'],
  attached: m['work.attached'],
  detached: m['work.detached'],
  moved: m['work.moved'],
  assignment: m['work.assignment'],
  redaction: m['work.redaction'],
  restored: m['work.restored'],
  verbatim: m['work.verbatim'],
  meaning_certain: m['work.meaning_certain'],
  unsure: m['work.unsure'],
  written: m['work.written'],
  oral: m['work.oral'],
  wrong_answer: m['work.wrong_answer'],
  unclear_content: m['work.unclear_content'],
  outdated_legal_basis: m['work.outdated_legal_basis'],
  explanation_error: m['work.explanation_error'],
  language_error: m['work.language_error'],
  other: m['work.other'],
  bug: m['work.bug'],
  idea: m['work.idea'],
  written_session: m['work.written_session'],
  oral_session: m['work.oral_session'],
  review: m['work.review'],
  favourites: m['work.favourites'],
  mock_exam_review: m['work.mock_exam_review'],
  read_only_card: m['work.read_only_card'],
  quiz: m['work.quiz'],
  written_question: m['work.written_question'],
  oral_question: m['work.oral_question'],
  knowledge_check: m['work.knowledge_check'],
  question_report: m['work.question_report'],
  app_report: m['work.app_report'],
  recalled_question_set: m['work.recalled_question_set'],
  text: m['work.text'],
  in: m['work.in'],
  out: m['work.out'],
}

const knownLabel = (key: string): key is keyof typeof names => Object.hasOwn(names, key)
export const label = (key: string) => (knownLabel(key) ? names[key]() : key)

const shortIdLength = 8

export const shortId = (id: string) => id.slice(-shortIdLength)

export const showWorkProgress = (request: Promise<unknown>) => {
  void toast.promise(request, {
    loading: { title: m['work.saving']() },
    success: { title: m['work.saved']() },
    error: { title: m['work.error']() },
  })
}

export const isActiveWorkStatus = (status: WorkStatus) =>
  status === workStatusOpen || status === workStatusInProgress

export const shouldOfferClosure = (
  item: Pick<WorkItem, 'status' | 'resolvingRevisionId'>,
  revisionId: Uuid | undefined,
) =>
  isActiveWorkStatus(item.status) &&
  revisionId !== undefined &&
  item.resolvingRevisionId === revisionId

export const syllabusBlockerNames: Record<SyllabusBlocker, () => string> = {
  notInterpreted: m['work.syllabusBlockerNotInterpreted'],
  unreadRows: m['work.syllabusBlockerUnreadRows'],
  failedBuild: m['work.syllabusBlockerFailedBuild'],
  pendingBuild: m['work.syllabusBlockerPendingBuild'],
  unpublishedEdition: m['work.syllabusBlockerUnpublishedEdition'],
  openBuildWarnings: m['work.syllabusBlockerOpenBuildWarnings'],
}

const syllabusAspectNames: Record<SyllabusChangeAspect, () => string> = {
  amendments: m['work.syllabusAspectAmendments'],
  applicability: m['work.syllabusAspectApplicability'],
  depth: m['work.syllabusAspectDepth'],
  partialScope: m['work.syllabusAspectScope'],
}

export const syllabusDifferenceText = ({
  change,
  title,
  aspects,
}: SyllabusReview['differences'][number]) =>
  Match.value(change).pipe(
    Match.when(addedSyllabusItem, () => m['work.syllabusAdded']({ title })),
    Match.when(removedSyllabusItem, () => m['work.syllabusRemoved']({ title })),
    Match.when(changedSyllabusItem, () =>
      m['work.syllabusChanged']({
        title,
        aspects: joinWithDivider(
          aspects.map(aspect => syllabusAspectNames[aspect]()),
          ', ',
        ),
      }),
    ),
    Match.exhaustive,
  )

export const documentNames = (documents: SyllabusReview['paths'][number]['addedDocuments']) =>
  joinWithDivider(
    documents.map(document => document.abbreviation),
    ', ',
  )

export const syllabusAdvisoryText = ({
  advisory,
  document,
  section,
  questionIds,
}: SyllabusReview['advisories'][number]) =>
  Match.value(advisory).pipe(
    Match.when(documentWithoutQuestionsAdvisory, () =>
      m['work.syllabusNoQuestions']({ title: document?.abbreviation ?? '' }),
    ),
    Match.when(outsidePartialScopeAdvisory, () =>
      m['work.syllabusOutsideScope']({
        title: document?.abbreviation ?? '',
        count: formatNumber(questionIds.length, getLocale()),
      }),
    ),
    Match.when(invalidatedBlueprintAdvisory, () =>
      m['work.syllabusShortSection']({ section: section ?? '' }),
    ),
    Match.exhaustive,
  )
