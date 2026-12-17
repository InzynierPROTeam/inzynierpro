import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { ReferenceCheckDetails } from '@inzpro/api-contracts/modules/work-items/responses'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { UnitBody } from '@inzpro/ui/components/document-units'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import { ActionDialog } from '~admin/components/ActionDialog'
import { sectionLabel } from '~admin/features/sources/utils'
import { m } from '~admin/paraglide/messages.js'

import { decideNoReferenceImpact } from '../actions'
import { detailRoute } from '../utils'
import { ItemLink } from './ItemLink'
import { ReferenceDecisionForm } from './ReferenceDecisionForm'

type ReferenceFragmentComparisonProps = Pick<
  ReferenceCheckDetails,
  'beforeLabel' | 'afterLabel'
> & {
  fragment: ReferenceCheckDetails['fragments'][number]
  active: boolean
}

export const ReferenceFragmentComparison = ({
  fragment,
  beforeLabel,
  afterLabel,
  active,
}: ReferenceFragmentComparisonProps) => {
  const params = detailRoute.useParams()
  const { before, after, beforeAddress, afterAddress, decision } = fragment

  const decide = async (reasoning: typeof VerificationReasoning.Type) => {
    await decideNoReferenceImpact({
      params,
      payload: { fragment: { beforeAddress, afterAddress }, reasoning },
    })
  }

  return (
    <div className="flex min-w-0 flex-col items-start gap-3">
      <div className="grid w-full min-w-0 gap-4 md:grid-cols-2">
        <ComparedUnit
          title={beforeLabel}
          unit={before}
        />
        <ComparedUnit
          title={afterLabel}
          unit={after}
        />
      </div>
      {decision && (
        <div className="text-sm wrap-anywhere">
          <h2 className="font-semibold">{m['work.referenceNoImpact']()}</h2>
          <p>{decision.reasoning}</p>
          {decision.itemId !== params.id && (
            <ItemLink id={decision.itemId}>{m['work.referenceDecision']()}</ItemLink>
          )}
        </div>
      )}
      {active && !decision && (
        <ActionDialog
          title={m['work.referenceNoImpact']()}
          description={beforeAddress ? sectionLabel(beforeAddress) : afterLabel}
        >
          {close => (
            <ReferenceDecisionForm
              close={close}
              onResolve={decide}
            />
          )}
        </ActionDialog>
      )}
    </div>
  )
}

type ComparedUnitProps = { title: string; unit: DocumentSection | null }

const ComparedUnit = ({ title, unit }: ComparedUnitProps) => (
  <div className="bg-muted/40 min-w-0 rounded-lg p-3 wrap-anywhere">
    <h2 className="mb-2 text-sm font-semibold">{title}</h2>
    {unit ? (
      <>
        <h3>{sectionLabel(unit.address)}</h3>
        <UnitBody
          section={unit}
          heading="h4"
        />
      </>
    ) : (
      <Empty>
        <EmptyTitle>{m['work.referenceMissingUnit']()}</EmptyTitle>
      </Empty>
    )}
  </div>
)
