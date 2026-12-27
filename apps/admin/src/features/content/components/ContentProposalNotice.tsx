import type { ContentProposal } from '@inzpro/api-contracts/modules/content-proposals/responses'
import type { Uuid } from '@inzpro/domain/common/id'
import {
  contentEditPermission,
  hasPermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { contentProposalQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import { Alert, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { formatDateTime } from '@inzpro/utils/date'
import { Link } from '@tanstack/react-router'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { useClearCompatibilityFlagMutation } from '~admin/features/content/hooks/useClearCompatibilityFlagMutation'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { ProposalChange } from './ProposalChange'
import { ProposalSources } from './ProposalSources'

type ContentProposalNoticeProps = { revisionId: Uuid }

export const ContentProposalNotice: React.FC<ContentProposalNoticeProps> = ({ revisionId }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={null}>
      <SuspenseQuery
        options={contentProposalQueryOptions(apiHttpClient, session.user.id, {
          params: { revisionId },
        })}
        isDataEmpty={Predicate.isNull}
        noDataFallback={null}
      >
        {proposal => <Proposal proposal={proposal} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const dateTime = (value: string) => formatDateTime(value, undefined, getLocale())

type ProposalProps = { proposal: ContentProposal }

const Proposal: React.FC<ProposalProps> = ({ proposal }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section
      aria-label={m['contentProposals.title']()}
      className="bg-card flex min-w-0 flex-col gap-4 rounded-2xl border p-4"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-medium">{m['contentProposals.title']()}</h3>
        <p className="text-muted-foreground text-sm wrap-anywhere">
          {m['contentProposals.byline']({
            author: proposal.authorName ?? m['contentProposals.system'](),
            date: dateTime(proposal.createdAt),
            version: proposal.guidelinesVersion,
          })}
        </p>
        {hasPermission(session, workItemsHandlePermission) && (
          <Link
            to="/work/$id"
            params={{ id: proposal.workItemId }}
            className="text-sm underline underline-offset-3"
          >
            {m['contentProposals.workItem']()}
          </Link>
        )}
      </div>
      {proposal.awaitsCompatibilityCheck && <CompatibilityCheck proposal={proposal} />}
      {proposal.clearedAt && (
        <p className="text-muted-foreground text-sm">
          {m['contentProposals.checkedBy']({
            name: proposal.clearedByName ?? m['contentProposals.system'](),
            date: dateTime(proposal.clearedAt),
          })}
        </p>
      )}
      {proposal.questionChange && (
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm font-medium">{m['contentProposals.questionChanged']()}</h3>
          <ProposalChange
            change={proposal.questionChange}
            beforeLabel={m['contentProposals.readRevision']()}
            afterLabel={m['contentProposals.savedOver']()}
          />
        </div>
      )}
      <ProposalSources sources={proposal.sources} />
    </section>
  )
}

const CompatibilityCheck: React.FC<ProposalProps> = ({ proposal }) => {
  const { session } = staffRouteApi.useRouteContext()
  const mutation = useClearCompatibilityFlagMutation()

  const markChecked = () => {
    void toast.promise(mutation.mutateAsync({ params: { revisionId: proposal.revisionId } }), {
      loading: { title: m['contentProposals.marking']() },
      success: { title: m['contentProposals.marked']() },
      error: { title: m['contentProposals.markFailed']() },
    })
  }

  return (
    <Alert variant="destructive">
      <AlertTitle>{m['contentProposals.awaiting']()}</AlertTitle>
      <AlertDescription>
        <p>{m['contentProposals.awaitingDescription']()}</p>
        {hasPermission(session, contentEditPermission) && (
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            disabled={mutation.isPending}
            onClick={markChecked}
          >
            {m['contentProposals.markChecked']()}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
