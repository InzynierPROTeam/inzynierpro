import type { ContentProposalSource } from '@inzpro/api-contracts/modules/content-proposals/responses'
import { documentSectionLabel } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Badge } from '@inzpro/ui/components/badge'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'

import { ProposalChange } from './ProposalChange'

type ProposalSourcesProps = { sources: ReadonlyArray<ContentProposalSource> }

export const ProposalSources: React.FC<ProposalSourcesProps> = ({ sources }) => (
  <div className="flex min-w-0 flex-col gap-3">
    <h3 className="text-sm font-medium">{m['contentProposals.sources']()}</h3>
    {sources.length === 0 ? (
      <p className="text-muted-foreground text-sm">{m['contentProposals.noSources']()}</p>
    ) : (
      <ul className="flex min-w-0 flex-col gap-4">
        {sources.map(source => (
          <ProposalSourceItem
            key={`${source.documentId}:${source.editionLabel}:${source.address}`}
            source={source}
          />
        ))}
      </ul>
    )}
  </div>
)

type ProposalSourceItemProps = { source: ContentProposalSource }

const ProposalSourceItem: React.FC<ProposalSourceItemProps> = ({ source }) => (
  <li className="flex min-w-0 flex-col gap-2">
    <p className="flex flex-wrap items-center gap-2 text-sm">
      <span className="wrap-anywhere">
        {source.documentAbbreviation} {documentSectionLabel(source.address)}
      </span>
      {source.changed && <Badge variant="secondary">{m['contentProposals.sourceChanged']()}</Badge>}
    </p>
    <p className="text-muted-foreground text-xs wrap-anywhere">
      {joinWithDivider([
        m['contentProposals.readEdition']({ label: source.editionLabel }),
        source.editionLabel === source.currentEditionLabel
          ? null
          : m['contentProposals.currentEdition']({ label: source.currentEditionLabel }),
      ])}
    </p>
    {source.change && (
      <ProposalChange
        change={source.change}
        beforeLabel={m['contentProposals.before']()}
        afterLabel={m['contentProposals.after']()}
      />
    )}
  </li>
)
