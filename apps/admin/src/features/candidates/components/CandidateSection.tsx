import { PageNumber } from '@inzpro/domain/common/pagination'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { RejectionReason } from '@inzpro/domain/modules/candidates/candidate'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import {
  getCandidateQueryOptions,
  listCandidateHistoryQueryOptions,
} from '@inzpro/queries/modules/candidates/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { ItemLink } from '~admin/features/work/components/ItemLink'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { detailRoute } from '../utils'
import { CandidateDecisionForm } from './CandidateDecisionForm'

const workItemTarget = 'work_item'

export const CandidateSection = () => {
  const { session } = detailRoute.useRouteContext()
  const params = detailRoute.useParams()
  const query = detailRoute.useSearch()

  return (
    <section className="app-layout-section gap-6 wrap-anywhere">
      <BackLink fallback={{ to: '/candidates' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['candidates.question']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper>
        <SuspenseQuery
          options={getCandidateQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={value => value === null}
        >
          {record =>
            record && (
              <>
                <p className="text-muted-foreground">
                  {joinWithDivider([record.label, String(m[`candidates.${record.status}`]())])}
                </p>
                <article className="rounded-xl border p-5 whitespace-pre-wrap">
                  {record.question}
                </article>
                {record.images.map(image => (
                  <img
                    key={image.assetId}
                    className="max-w-full self-start rounded-xl"
                    src={image.url}
                    alt={
                      Array.from(
                        record.question.matchAll(/!\[([^\]\n]*)\]\(asset:([a-f0-9-]+)\)/g),
                      ).find(match => match[2] === image.assetId)?.[1] ?? m['candidates.evidence']()
                    }
                  />
                ))}
                {hasPermission(session, workItemsHandlePermission) &&
                  record.links
                    .filter(link => link.targetType === workItemTarget)
                    .map(link => (
                      <ItemLink
                        key={link.targetId}
                        id={WorkItemId.make(link.targetId)}
                      >
                        {m['candidates.work']()}
                      </ItemLink>
                    ))}
                <CandidateDecisionForm status={record.status} />
                <details>
                  <summary>{m['candidates.evidence']()}</summary>
                  <pre className="whitespace-pre-wrap">
                    {JSON.stringify(record.metadata, null, 2)}
                  </pre>
                </details>
                <h2 className="font-semibold">{m['candidates.history']()}</h2>
                <SuspenseQuery
                  options={listCandidateHistoryQueryOptions(apiHttpClient, session.user.id, {
                    params,
                    query,
                  })}
                  isDataEmpty={page => page.data.length === 0}
                >
                  {history => (
                    <>
                      <ol className="divide-y">
                        {history.data.map(event => (
                          <li
                            key={event.id}
                            className="py-2"
                          >
                            {joinWithDivider([
                              m[`candidates.${event.status}`](),
                              formatTime(event.createdAt),
                            ])}{' '}
                            {Schema.is(RejectionReason)(event.reason) &&
                              m[`candidates.${event.reason}`]()}{' '}
                            {event.note}
                          </li>
                        ))}
                      </ol>
                      {history.meta.page > 1 && (
                        <Link
                          to="/candidates/$id"
                          params={params}
                          search={{ page: PageNumber.make(history.meta.page - 1) }}
                        >
                          {m['candidates.previous']()}
                        </Link>
                      )}
                      {history.meta.page * history.meta.limit < history.meta.total && (
                        <Link
                          to="/candidates/$id"
                          params={params}
                          search={{ page: PageNumber.make(history.meta.page + 1) }}
                        >
                          {m['candidates.next']()}
                        </Link>
                      )}
                    </>
                  )}
                </SuspenseQuery>
              </>
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
