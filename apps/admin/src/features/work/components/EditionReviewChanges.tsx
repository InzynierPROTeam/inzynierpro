import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { EditionReviewChanges as EditionReviewChangesResponse } from '@inzpro/api-contracts/modules/work-items/responses'
import { defaultPageLimit } from '@inzpro/domain/common/pagination'
import type { EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { listEditionReviewChangesQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@inzpro/ui/components/accordion'
import { Button } from '@inzpro/ui/components/button'
import { UnitBody, isOutlineUnit } from '@inzpro/ui/components/document-units'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { ChevronDownIcon } from 'lucide-react'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { sectionLabel } from '~admin/features/sources/utils'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useWorkPage } from '../hooks/useWorkPage'
import { detailRoute } from '../utils'

type EditionReviewChangesProps = { count: EliUnitCount }

export const EditionReviewChanges = ({ count }: EditionReviewChangesProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()
  const { page, changePage } = useWorkPage('reviewPage')

  const visibleCount = Math.max(
    0,
    Math.min(defaultPageLimit, count - ((page ?? 1) - 1) * defaultPageLimit),
  )

  return (
    <SuspenseQueryWrapper
      fallback={
        count === 0 ? (
          <NoChangedUnits />
        ) : (
          <ChangesSkeleton
            count={visibleCount}
            paginated={count > defaultPageLimit || (page ?? 1) > 1}
          />
        )
      }
    >
      <SuspenseQuery
        options={listEditionReviewChangesQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { page },
        })}
        isDataEmpty={result => result.meta.total === 0}
        noDataFallback={<NoChangedUnits />}
      >
        {({ data, meta }) => (
          <>
            <Accordion
              className={changesListClassName}
              multiple
            >
              {data.map(change => (
                <ChangedUnit
                  key={change.after.address}
                  change={change}
                />
              ))}
            </Accordion>
            <PageControls
              meta={meta}
              onPageChange={changePage}
            />
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const changesListClassName = 'flex w-full min-w-0 flex-col gap-2'
const changeClassName = 'w-full min-w-0 rounded-xl border px-4 wrap-anywhere'
const triggerClassName = 'min-h-13 py-4'

type ChangedUnitProps = { change: EditionReviewChangesResponse['data'][number] }

const ChangedUnit = ({ change }: ChangedUnitProps) => (
  <AccordionItem
    value={change.after.address}
    className={changeClassName}
  >
    <AccordionTrigger className={triggerClassName}>
      {sectionLabel(change.after.address)}
    </AccordionTrigger>
    <AccordionContent>
      {change.instructions.length > 0 || change.manualInstructions.length > 0 ? (
        <ul className="text-muted-foreground mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
          {change.instructions.map(({ identifier, article, point, instruction }) => (
            <li key={JSON.stringify([identifier, article, point, instruction])}>
              {m['work.editionInstruction']({ identifier, article, point })}
              {instruction && <p>{instruction}</p>}
            </li>
          ))}
          {change.manualInstructions.map(instruction => (
            <li key={instruction}>{instruction}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          {m['work.editionUnrecordedInstruction']({ identifier: change.buildIdentifier })}
        </p>
      )}
      <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
        <ReviewUnit
          title={m['work.editionBefore']()}
          section={change.before}
          position={change.beforePosition === change.afterPosition ? null : change.beforePosition}
        />
        <ReviewUnit
          title={m['work.editionAfter']()}
          section={change.after}
          position={change.beforePosition === change.afterPosition ? null : change.afterPosition}
        />
      </div>
    </AccordionContent>
  </AccordionItem>
)

type ReviewUnitProps = { title: string; section: DocumentSection; position: number | null }

const ReviewUnit = ({ title, section, position }: ReviewUnitProps) => (
  <div className="bg-muted/40 min-w-0 rounded-lg p-3">
    <h3 className="mb-2 text-sm font-semibold">{title}</h3>
    {position !== null && (
      <p className="text-muted-foreground text-xs">{m['work.editionUnitPosition']({ position })}</p>
    )}
    {!isOutlineUnit(section) && section.title && <h4>{section.title}</h4>}
    <UnitBody
      section={section}
      heading="h4"
    />
  </div>
)

type ChangesSkeletonProps = { count: number; paginated: boolean }

const ChangesSkeleton = ({ count, paginated }: ChangesSkeletonProps) => (
  <>
    <div className={changesListClassName}>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={changeClassName}
        >
          <div className={`flex items-center justify-between gap-6 ${triggerClassName}`}>
            <Skeleton className="h-5 w-24" />
            <ChevronDownIcon
              aria-hidden="true"
              className="text-muted-foreground size-4 shrink-0"
            />
          </div>
        </div>
      ))}
    </div>
    {paginated && (
      <div
        className="flex gap-2"
        aria-hidden="true"
      >
        <Button
          variant="ghost"
          disabled
        >
          {m['common.previousPage']()}
        </Button>
        <Button
          variant="ghost"
          disabled
        >
          {m['common.nextPage']()}
        </Button>
      </div>
    )}
  </>
)

const NoChangedUnits = () => (
  <Empty className="w-full">
    <EmptyTitle>{m['work.editionNoChanges']()}</EmptyTitle>
  </Empty>
)
