import { hasPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import {
  type WorkStatus,
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
  workStatusMerged,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { getEditionReviewQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Button } from '@inzpro/ui/components/button'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { Match } from 'effect'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { WarningLabel } from '~admin/features/sources/components/WarningLabel'
import { sourceCount, treeEditorAnchor, warningKey } from '~admin/features/sources/utils'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'
import { EditionReviewChanges } from './EditionReviewChanges'
import { PublishReviewedEdition } from './PublishReviewedEdition'

const summaryListClassName = 'flex list-disc flex-col gap-1 pl-5 text-sm'

const warningPanelClassName =
  'bg-muted/40 flex w-full flex-col gap-3 rounded-xl border p-4 text-sm wrap-anywhere'

type EditionReviewSectionProps = { status: WorkStatus }

export const EditionReviewSection = ({ status }: EditionReviewSectionProps) => (
  <section
    aria-label={m['work.edition_review']()}
    className="app-layout-section gap-5"
  >
    {Match.value(status).pipe(
      Match.whenOr(workStatusOpen, workStatusInProgress, () => <EditionReview awaiting />),
      Match.whenOr(workStatusDone, workStatusMerged, () => <EditionReview awaiting={false} />),
      Match.when(workStatusDismissed, () => <DiscardedEdition />),
      Match.exhaustive,
    )}
  </section>
)

type EditionReviewProps = { awaiting: boolean }

const EditionReview = ({ awaiting }: EditionReviewProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()
  const canManageSources = hasPermission(session, sourcesManagePermission)
  const canPublish = canManageSources && awaiting

  return (
    <SuspenseQueryWrapper
      fallback={<ReviewSkeleton controls={canPublish ? <Skeleton className="h-9 w-36" /> : null} />}
    >
      <SuspenseQuery
        options={getEditionReviewQueryOptions(apiHttpClient, session.user.id, {
          params,
        })}
        isDataEmpty={() => false}
      >
        {review => (
          <>
            <SectionHeader>
              <SectionHeaderContent>
                <SectionHeaderTitle className="wrap-anywhere">{review.label}</SectionHeaderTitle>
              </SectionHeaderContent>
            </SectionHeader>
            <ul className={summaryListClassName}>
              <li>{m['sources.eliUnits']({ count: sourceCount(review.unitCount) })}</li>
              <li>
                {m['work.editionAmendingActs']({
                  count: sourceCount(review.amendingActs.length),
                })}
                {review.amendingActs.length > 0 && (
                  <ul className="flex list-disc flex-col gap-1 pl-5">
                    {review.amendingActs.map(act => (
                      <li key={act}>{act}</li>
                    ))}
                  </ul>
                )}
              </li>
              {review.changedCount !== null &&
                review.addedCount !== null &&
                review.removedCount !== null && (
                  <>
                    <li>{m['sources.eliChanged']({ count: sourceCount(review.changedCount) })}</li>
                    <li>{m['sources.eliAdded']({ count: sourceCount(review.addedCount) })}</li>
                    <li>{m['sources.eliRemoved']({ count: sourceCount(review.removedCount) })}</li>
                  </>
                )}
              <li>{m['sources.eliWarnings']({ count: sourceCount(review.warnings.length) })}</li>
            </ul>
            {review.warnings.length > 0 && (
              <div className={warningPanelClassName}>
                <ul className="flex flex-col gap-2">
                  {review.warnings.map(warning => (
                    <li key={warningKey(warning)}>
                      <WarningLabel warning={warning} />
                    </li>
                  ))}
                </ul>
                {canManageSources && (
                  <Link
                    className="w-fit underline underline-offset-4"
                    to="/sources/editions/$editionId"
                    params={{ editionId: review.editionId }}
                    hash={treeEditorAnchor}
                  >
                    {m['work.editionTree']()}
                  </Link>
                )}
              </div>
            )}
            {canPublish &&
              (review.warnings.length > 0 ? <BlockedPublication /> : <PublishReviewedEdition />)}
            {review.changedCount === null ? (
              <MissingBaseline />
            ) : (
              <EditionReviewChanges count={review.changedCount} />
            )}
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const DiscardedEdition = () => (
  <Empty>
    <EmptyTitle>{m['work.editionDiscarded']()}</EmptyTitle>
  </Empty>
)

const summarySkeletonRows = ['units', 'amendments', 'changed', 'added', 'removed', 'warnings']

type ReviewSkeletonProps = { controls: React.ReactNode }

const ReviewSkeleton = ({ controls }: ReviewSkeletonProps) => (
  <>
    <SectionHeader>
      <SectionHeaderContent>
        <Skeleton className="h-7 w-72 max-w-full" />
      </SectionHeaderContent>
    </SectionHeader>
    <ul className={summaryListClassName}>
      {summarySkeletonRows.map(row => (
        <li key={row}>
          <Skeleton className="h-5 w-36 max-w-full" />
        </li>
      ))}
    </ul>
    <div className={warningPanelClassName}>
      <Skeleton className="h-5 w-2/3" />
    </div>
    {controls}
  </>
)

const MissingBaseline = () => (
  <Empty>
    <EmptyTitle>{m['work.editionMissingBaseline']()}</EmptyTitle>
  </Empty>
)

const blockedPublicationDescription = 'edition-publication-blocked'

const BlockedPublication = () => (
  <div className="flex flex-wrap items-center gap-3">
    <Button
      disabled
      aria-describedby={blockedPublicationDescription}
    >
      {m['sources.publish']()}
    </Button>
    <p
      id={blockedPublicationDescription}
      className="text-muted-foreground text-sm"
    >
      {m['work.editionPublishBlocked']()}
    </p>
  </div>
)
