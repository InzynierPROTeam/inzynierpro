import {
  imageStatuses,
  proposedImage,
  confirmedImage,
  imageAtEnd,
} from '@inzpro/domain/modules/learning-content/image-request'
import { imageRequestsQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderDescription,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link, getRouteApi } from '@tanstack/react-router'
import { constFalse } from 'effect/Function'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { ImageDecisionForm } from './ImageDecisionForm'

const route = getRouteApi('/_authenticated/_staff/image-requests')

export const ImageRequestsSection = () => {
  const status = route.useSearch().status ?? 'proposed'
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['images.title']()}</SectionHeaderTitle>
          <SectionHeaderDescription>{m['images.description']()}</SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <nav
        aria-label={m['images.title']()}
        className="flex flex-wrap gap-1 border-b pb-2"
      >
        {imageStatuses.map(value => (
          <Link
            key={value}
            to="/image-requests"
            search={{ status: value }}
            aria-current={status === value ? 'page' : undefined}
            className="hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground rounded-lg px-3 py-2 text-sm font-medium"
          >
            {m[`images.${value}`]()}
          </Link>
        ))}
      </nav>
      <SuspenseQueryWrapper
        fallback={
          <div className="flex min-w-0 flex-col gap-3 rounded-2xl border p-5">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-20 w-full" />
            <div className="flex flex-col gap-3 border-t pt-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-48 max-w-full" />
            </div>
          </div>
        }
      >
        <SuspenseQuery
          options={imageRequestsQueryOptions(apiHttpClient, session.user.id, {
            params: { status },
          })}
          isDataEmpty={constFalse}
        >
          {rows => (
            <>
              {rows.length === 0 && <p>{m['images.empty']()}</p>}
              {rows.map(({ id, proposal, decisionReason }) => (
                <article
                  key={id}
                  className="flex min-w-0 flex-col gap-3 rounded-2xl border p-5 wrap-anywhere"
                >
                  <p className="text-muted-foreground text-sm">
                    {joinWithDivider([
                      m[`images.${proposal.kind}`](),
                      m[`images.${proposal.reason}`](),
                      proposal.placement === imageAtEnd
                        ? m['images.end']()
                        : m['images.block']({ number: proposal.placement }),
                    ])}
                  </p>
                  <h2 className="text-lg font-semibold">{proposal.description}</h2>
                  <p className="text-sm">
                    {joinWithDivider([
                      m[`images.${proposal.field}`](),
                      proposal.questionId,
                      proposal.checkId,
                    ])}
                  </p>
                  {proposal.prompt && (
                    <p className="bg-muted rounded-xl p-4 whitespace-pre-wrap">{proposal.prompt}</p>
                  )}
                  {proposal.editionId && (
                    <p>
                      {m['images.edition']()} {proposal.editionId}{' '}
                      {proposal.page && (
                        <>
                          {m['images.page']()} {proposal.page}
                        </>
                      )}
                    </p>
                  )}
                  {decisionReason && <p>{decisionReason}</p>}
                  {(status === proposedImage || status === confirmedImage) && (
                    <ImageDecisionForm
                      id={id}
                      proposed={status === proposedImage}
                    />
                  )}
                </article>
              ))}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
