import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { hasPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import { workKindTask } from '@inzpro/domain/modules/work-items/work-item'
import {
  workKindChamberDataCheck,
  workKindChamberUpdateProposal,
  workKindEditionReview,
  workKindPersonalDataCheck,
  workKindSyllabusReview,
  workStatusMerged,
} from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderDescription,
  SectionHeaderActions,
} from '@inzpro/ui/components/section-header'
import { toast } from '@inzpro/ui/components/toast'
import { joinWithDivider } from '@inzpro/utils/string'
import { Copy } from 'lucide-react'
import { useState } from 'react'
import { CategoryReviewSection } from '~admin/features/oralCategories/components/CategoryReviewSection'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { label, workItemTitle } from '../utils'
import { Assignment } from './Assignment'
import { EditionReviewActions } from './EditionReviewActions'
import { ItemLink } from './ItemLink'
import { PriorityField } from './PriorityField'
import { WorkActions } from './WorkActions'

type WorkItemProfileProps = { item: WorkItem }

export const WorkItemProfile = ({ item }: WorkItemProfileProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const [review, setReview] = useState(false)

  const copyId = () =>
    void navigator.clipboard.writeText(item.id).then(
      () => toast.success({ title: m['work.copied']() }),
      () => toast.error({ title: m['work.copyError']() }),
    )

  return (
    <>
      <SectionHeader>
        <SectionHeaderContent className="basis-0">
          <SectionHeaderTitle
            className="[overflow-wrap:anywhere]"
            render={<h1 />}
          >
            {workItemTitle(item) ?? label(item.kind)}
          </SectionHeaderTitle>
          <SectionHeaderDescription>
            {joinWithDivider(
              [label(item.kind), label(item.status), formatTime(item.createdAt)],
              ' · ',
            )}
          </SectionHeaderDescription>
        </SectionHeaderContent>
        <SectionHeaderActions>
          {item.kind === workKindEditionReview ||
          item.kind === workKindSyllabusReview ||
          item.kind === workKindChamberDataCheck ||
          item.kind === workKindChamberUpdateProposal ? (
            <EditionReviewActions item={item} />
          ) : (
            <WorkActions item={item} />
          )}
        </SectionHeaderActions>
      </SectionHeader>
      <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
        <span className="font-mono break-all">{item.id}</span>
        <Button
          variant="ghost"
          size="icon-md"
          aria-label={m['work.copy']()}
          title={m['work.copy']()}
          onClick={copyId}
        >
          <Copy className="size-4" />
        </Button>
        {item.resolvingRevisionId && (
          <span className="break-all">
            {joinWithDivider([m['work.resolvingRevision'](), item.resolvingRevisionId], ' · ')}
          </span>
        )}
        {item.previousId && <ItemLink id={item.previousId}>{m['work.previous']()}</ItemLink>}
        {item.mergedInto && <ItemLink id={item.mergedInto}>{m['work.destination']()}</ItemLink>}
      </div>
      {item.kind === workKindPersonalDataCheck && <p>{m['work.personalDataCheckHint']()}</p>}
      {item.kind === workKindTask && hasPermission(session, sourcesManagePermission) && (
        <details onToggle={event => setReview(event.currentTarget.open)}>
          <summary className="cursor-pointer font-medium">
            {m['oralCategories.reviewProposal']()}
          </summary>
          {review && <CategoryReviewSection id={item.id} />}
        </details>
      )}
      {item.description && <p className="break-words whitespace-pre-wrap">{item.description}</p>}
      {item.status !== workStatusMerged && (
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <PriorityField item={item} />
          <Assignment item={item} />
        </div>
      )}
    </>
  )
}
