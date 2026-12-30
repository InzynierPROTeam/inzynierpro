import { RejectionReason } from '@inzpro/domain/modules/candidates/candidate'
import { getCandidateQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { detailRoute } from '../utils'
import { CandidateDecisionForm } from './CandidateDecisionForm'

export const CandidateSection = () => {
  const { session } = detailRoute.useRouteContext()
  const params = detailRoute.useParams()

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
                <CandidateDecisionForm status={record.status} />
                <details>
                  <summary>{m['candidates.evidence']()}</summary>
                  <pre className="whitespace-pre-wrap">
                    {JSON.stringify(record.metadata, null, 2)}
                  </pre>
                </details>
                <h2 className="font-semibold">{m['candidates.history']()}</h2>
                <ol className="divide-y">
                  {record.history.map(event => (
                    <li
                      key={event.createdAt}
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
              </>
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
