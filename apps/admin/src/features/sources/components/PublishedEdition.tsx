import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { formatWarsawIsoDate } from '@inzpro/utils/date'
import { m } from '~admin/paraglide/messages.js'

import { sourceCount } from '../utils'
import { textKindNames } from '../utils'
import { AnalyzeEditionImpact } from './AnalyzeEditionImpact'
import { CurrentEditionStatus } from './CurrentEditionStatus'
import { SharingForm } from './SharingForm'

type PublishedEditionProps = {
  edition: typeof SourceEdition.Type
}

export const PublishedEdition = ({ edition }: PublishedEditionProps) => (
  <>
    <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
      {m['sources.published']()}
      <CurrentEditionStatus edition={edition} />
      <AnalyzeEditionImpact edition={edition} />
    </div>
    <dl className="grid max-w-2xl grid-cols-1 gap-2 text-sm wrap-anywhere sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-muted-foreground">{m['sources.textKind']()}</dt>
      <dd>{textKindNames[edition.textKind]()}</dd>
      <dt className="text-muted-foreground">{m['sources.effectiveFrom']()}</dt>
      <dd>{formatWarsawIsoDate(edition.effectiveFrom)}</dd>
      <dt className="text-muted-foreground">{m['sources.externalUrl']()}</dt>
      <dd>
        <a
          className="underline"
          target="_blank"
          rel="noreferrer"
          href={edition.externalUrl}
        >
          {edition.externalUrl}
        </a>
      </dd>
      {edition.baseText && (
        <>
          <dt className="text-muted-foreground">{m['sources.baseText']()}</dt>
          <dd>{edition.baseText}</dd>
        </>
      )}
      {edition.amendingProvisions.length > 0 && (
        <>
          <dt className="text-muted-foreground">{m['sources.amendments']()}</dt>
          <dd className="whitespace-pre-line">{edition.amendingProvisions.join('\n')}</dd>
        </>
      )}
      {edition.stateDate && (
        <>
          <dt className="text-muted-foreground">{m['sources.stateDate']()}</dt>
          <dd>{formatWarsawIsoDate(edition.stateDate)}</dd>
        </>
      )}
      {edition.pdf && (
        <>
          <dt className="text-muted-foreground">{m['sources.file']()}</dt>
          <dd className="flex flex-wrap gap-3">
            <a
              href={edition.pdf.url}
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              {m['sources.open']()}
            </a>
            {m['sources.pages']({ count: sourceCount(edition.pdf.pageCount) })}
          </dd>
        </>
      )}
    </dl>
    <SharingForm edition={edition} />
  </>
)
