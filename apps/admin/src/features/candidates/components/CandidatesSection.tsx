import { PageNumber } from '@inzpro/domain/common/pagination'
import { candidateStatuses, candidateKinds } from '@inzpro/domain/modules/candidates/candidate'
import {
  listCandidateBatchesQueryOptions,
  listCandidatesQueryOptions,
} from '@inzpro/queries/modules/candidates/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderActions,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { cx } from 'tailwind-variants'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { queueRoute, queueRequest } from '../utils'

type PagesProps = {
  field: 'page' | 'batches'
  meta: { page: number; total: number; limit: number }
}

const Pages = ({ field, meta }: PagesProps) => {
  const search = queueRoute.useSearch()

  return (
    <div className="flex gap-4 text-sm">
      {meta.page > 1 && (
        <Link
          to="/candidates"
          search={{ ...search, [field]: PageNumber.make(meta.page - 1) }}
        >
          {m['candidates.previous']()}
        </Link>
      )}
      {meta.total > meta.page * meta.limit && (
        <Link
          to="/candidates"
          search={{ ...search, [field]: PageNumber.make(meta.page + 1) }}
        >
          {m['candidates.next']()}
        </Link>
      )}
    </div>
  )
}

export const CandidatesSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = queueRoute.useSearch()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['candidates.title']()}</SectionHeaderTitle>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <Button render={<Link to="/candidates/add" />}>{m['candidates.add']()}</Button>
        </SectionHeaderActions>
      </SectionHeader>
      <h2 className="font-semibold">{m['candidates.batches']()}</h2>
      <SuspenseQueryWrapper>
        <SuspenseQuery
          options={listCandidateBatchesQueryOptions(apiHttpClient, session.user.id, {
            query: { page: search.batches },
          })}
          isDataEmpty={page => page.data.length === 0}
        >
          {page => (
            <>
              <div className="flex flex-wrap gap-2">
                {page.data.map(batch => (
                  <Link
                    className="hover:bg-muted rounded-lg border px-3 py-2 text-sm wrap-anywhere"
                    key={batch.id}
                    to="/candidates"
                    search={{ batchId: batch.id, batches: search.batches }}
                  >
                    {joinWithDivider([batch.label, String(batch.count)])}
                  </Link>
                ))}
              </div>
              <Pages
                meta={page.meta}
                field="batches"
              />
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link to="/candidates">{m['candidates.all']()}</Link>
        {candidateStatuses.map(status => (
          <Link
            className={cx(search.status === status && 'font-bold underline')}
            key={status}
            to="/candidates"
            search={{ ...search, status, page: undefined }}
          >
            {m[`candidates.${status}`]()}
          </Link>
        ))}
        {candidateKinds.map(kind => (
          <Link
            className={cx(search.kind === kind && 'font-bold underline')}
            key={kind}
            to="/candidates"
            search={{ ...search, kind, page: undefined }}
          >
            {m[`candidates.${kind}`]()}
          </Link>
        ))}
      </nav>
      <SuspenseQueryWrapper>
        <SuspenseQuery
          options={listCandidatesQueryOptions(apiHttpClient, session.user.id, queueRequest(search))}
          isDataEmpty={page => page.data.length === 0}
        >
          {page => (
            <>
              <ul className="divide-y rounded-xl border">
                {page.data.map(row => (
                  <li key={row.id}>
                    <Link
                      to="/candidates/$id"
                      params={{ id: row.id }}
                      className="hover:bg-muted flex flex-col gap-1 p-4 wrap-anywhere"
                    >
                      <span className="text-muted-foreground text-xs">
                        {joinWithDivider([
                          m[`candidates.${row.kind}`](),
                          String(m[`candidates.${row.status}`]()),
                        ])}
                      </span>
                      <span className="line-clamp-2">
                        {row.question.replace(/!\[[^\]]*\]\(asset:[^)]+\)/g, '')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Pages
                meta={page.meta}
                field="page"
              />
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
