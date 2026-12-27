import type { ChamberUpdateProposal as Proposal } from '@inzpro/api-contracts/modules/chamber-updates/responses'
import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { chambersManagePermission, hasPermission } from '@inzpro/domain/common/permission'
import { workStatusInProgress, workStatusOpen } from '@inzpro/domain/modules/work-items/work-item'
import { Alert, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { toast } from '@inzpro/ui/components/toast'
import { formatDateTime } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { Predicate } from 'effect'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { useApplyChamberUpdateMutation } from '../hooks/useApplyChamberUpdateMutation'
import { useRejectChamberUpdateMutation } from '../hooks/useRejectChamberUpdateMutation'
import { chamberUpdateRows } from '../lib/chamber-update-rows'

type ChamberUpdateProposalProps = { item: WorkItem; proposal: Proposal }

export const ChamberUpdateProposal = ({ item, proposal }: ChamberUpdateProposalProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const { change, before, recordName } = proposal
  const isOpen = item.status === workStatusOpen || item.status === workStatusInProgress

  return (
    <section
      aria-labelledby="chamber-update"
      className="app-layout-section gap-4"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle id="chamber-update">{m['chamberUpdates.title']()}</SectionHeaderTitle>
          <SectionHeaderDescription className="wrap-anywhere">
            {joinWithDivider(
              [
                recordName,
                before === null ? m['chamberUpdates.new']() : null,
                m['chamberUpdates.byline']({
                  author: proposal.authorName ?? m['chamberUpdates.system'](),
                  date: formatDateTime(proposal.createdAt, undefined, getLocale()),
                }),
              ].filter(Predicate.isNotNull),
              ' · ',
            )}
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <p className="text-sm wrap-anywhere">
        {m['chamberUpdates.source']()}
        {': '}
        <a
          href={change.entry.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-3"
        >
          {change.entry.sourceUrl}
        </a>
      </p>
      {isOpen && proposal.isOutdated && (
        <Alert variant="destructive">
          <AlertTitle>{m['chamberUpdates.outdatedTitle']()}</AlertTitle>
          <AlertDescription>{m['chamberUpdates.outdatedDescription']()}</AlertDescription>
        </Alert>
      )}
      <ChamberUpdateComparison proposal={proposal} />
      {isOpen && hasPermission(session, chambersManagePermission) && (
        <ChamberUpdateDecision
          itemId={item.id}
          isOutdated={proposal.isOutdated}
        />
      )}
    </section>
  )
}

const ChamberUpdateComparison = ({ proposal }: Pick<ChamberUpdateProposalProps, 'proposal'>) => (
  <dl className="bg-card divide-y rounded-2xl border text-sm">
    {chamberUpdateRows(proposal.change, proposal.before).map(row => (
      <div
        key={row.field}
        className="grid min-w-0 gap-1 p-3 sm:grid-cols-[12rem_1fr_1fr] sm:gap-3"
      >
        <dt className="font-medium">
          {row.label}
          {row.isChanged && (
            <span className="text-destructive block text-xs">{m['chamberUpdates.changed']()}</span>
          )}
        </dt>
        <dd className="text-muted-foreground min-w-0 wrap-anywhere">
          <span className="block text-xs">{m['chamberUpdates.before']()}</span>
          {row.before ?? m['chamberUpdates.none']()}
        </dd>
        <dd className="min-w-0 wrap-anywhere">
          <span className="text-muted-foreground block text-xs">{m['chamberUpdates.after']()}</span>
          {row.after ?? m['chamberUpdates.none']()}
        </dd>
      </div>
    ))}
  </dl>
)

type ChamberUpdateDecisionProps = { itemId: WorkItem['id']; isOutdated: boolean }

const ChamberUpdateDecision = ({ itemId, isOutdated }: ChamberUpdateDecisionProps) => {
  const apply = useApplyChamberUpdateMutation()
  const reject = useRejectChamberUpdateMutation()
  const isPending = apply.isPending || reject.isPending

  const applyUpdate = () =>
    void toast.promise(apply.mutateAsync({ params: { itemId } }), {
      loading: { title: m['chamberUpdates.applying']() },
      success: { title: m['chamberUpdates.applied']() },
      error: { title: m['chamberUpdates.failed']() },
    })

  const rejectUpdate = () =>
    void toast.promise(reject.mutateAsync({ params: { itemId } }), {
      loading: { title: m['chamberUpdates.rejecting']() },
      success: { title: m['chamberUpdates.rejected']() },
      error: { title: m['chamberUpdates.failed']() },
    })

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        type="button"
        disabled={isPending || isOutdated}
        onClick={applyUpdate}
      >
        {m['chamberUpdates.apply']()}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={rejectUpdate}
      >
        {m['chamberUpdates.reject']()}
      </Button>
    </div>
  )
}
