import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { contentVerifyPermission, hasPermission } from '@inzpro/domain/common/permission'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  type WorkStatus,
  workStatusOpen,
  workStatusInProgress,
  workStatusDone,
  workStatusDismissed,
  workStatusMerged,
} from '@inzpro/domain/modules/work-items/work-item'
import { getReferenceCheckQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Match, Schema } from 'effect'
import { ActionDialog } from '~admin/components/ActionDialog'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { confirmReferenceCheck } from '../actions'
import { detailRoute } from '../utils'
import { ReferenceDecisionForm } from './ReferenceDecisionForm'
import { ReferenceFragmentComparison } from './ReferenceFragmentComparison'

type ReferenceCheckDetailsSectionProps = { status: WorkStatus }

export const ReferenceCheckDetailsSection = ({ status }: ReferenceCheckDetailsSectionProps) => {
  const params = detailRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()

  const active = Match.value(status).pipe(
    Match.whenOr(workStatusOpen, workStatusInProgress, () => true),
    Match.whenOr(workStatusDone, workStatusDismissed, workStatusMerged, () => false),
    Match.exhaustive,
  )

  const confirm = async (reasoning: typeof VerificationReasoning.Type) => {
    await confirmReferenceCheck({ params, payload: { reasoning } })
  }

  return (
    <section
      aria-label={m['work.reference_check']()}
      className="app-layout-section gap-5"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>{m['work.referenceComparison']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper
        fallback={<ReferenceComparisonSkeleton />}
        errorFallback={props =>
          !active && Schema.is(WorkConflict)(props.error) ? (
            <DiscardedComparison />
          ) : (
            <DefaultErrorFallback {...props} />
          )
        }
      >
        <SuspenseQuery
          options={getReferenceCheckQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {check => (
            <>
              {check.fragments.map(fragment => (
                <ReferenceFragmentComparison
                  key={JSON.stringify([fragment.beforeAddress, fragment.afterAddress])}
                  fragment={fragment}
                  beforeLabel={check.beforeLabel}
                  afterLabel={check.afterLabel}
                  active={active && check.canResolve}
                />
              ))}
              {active && check.canResolve && hasPermission(session, contentVerifyPermission) && (
                <div>
                  <ActionDialog
                    title={m['work.referenceConfirm']()}
                    description={check.afterLabel}
                  >
                    {close => (
                      <ReferenceDecisionForm
                        close={close}
                        onResolve={confirm}
                      />
                    )}
                  </ActionDialog>
                </div>
              )}
              {check.verification && (
                <div className="text-sm wrap-anywhere">
                  <h2 className="font-semibold">{m['work.referenceVerified']()}</h2>
                  <p>{check.verification}</p>
                </div>
              )}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

const DiscardedComparison = () => (
  <Empty>
    <EmptyTitle>{m['work.referenceDiscarded']()}</EmptyTitle>
  </Empty>
)

const ReferenceComparisonSkeleton = () => (
  <div className="grid w-full min-w-0 gap-4 md:grid-cols-2">
    <div className="bg-muted/40 flex min-w-0 flex-col gap-2 rounded-lg p-3">
      <Skeleton className="h-5 w-48 max-w-full" />
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-5 w-full" />
    </div>
    <div className="bg-muted/40 flex min-w-0 flex-col gap-2 rounded-lg p-3">
      <Skeleton className="h-5 w-48 max-w-full" />
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-5 w-full" />
    </div>
  </div>
)
