import type { ContentProposalChange } from '@inzpro/api-contracts/modules/content-proposals/responses'

import { SideBySide } from './SideBySide'

type ProposalChangeProps = {
  change: ContentProposalChange
  beforeLabel: string
  afterLabel: string
}

export const ProposalChange: React.FC<ProposalChangeProps> = ({
  change,
  beforeLabel,
  afterLabel,
}) => (
  <SideBySide
    first={
      <ChangeSide
        label={beforeLabel}
        text={change.before}
      />
    }
    second={
      <ChangeSide
        label={afterLabel}
        text={change.after}
      />
    }
  />
)

type ChangeSideProps = {
  label: string
  text: string
}

const ChangeSide: React.FC<ChangeSideProps> = ({ label, text }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <p className="text-muted-foreground text-xs font-medium">{label}</p>
    <p className="text-sm wrap-anywhere whitespace-pre-wrap">{text}</p>
  </div>
)
