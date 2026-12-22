import type {
  DocumentSection,
  DocumentUnitQuestionCount,
  DocumentQuestionCountsResponse,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { documentQuestionCountsQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { type DocumentTree, DocumentUnits } from '@inzpro/ui/components/document-units'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useScrollToUnit } from '../hooks/useScrollToUnit'
import { referenceDocumentRouteApi } from '../utils'
import { UnitLinkedQuestions } from './UnitLinkedQuestions'

type DocumentTextProps = { tree: DocumentTree<DocumentSection> }

export const DocumentText: React.FC<DocumentTextProps> = ({ tree }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { jednostka, wydanie: editionId } = referenceDocumentRouteApi.useSearch()
  const { code } = referenceDocumentRouteApi.useParams()

  const questionCounts = useHydratedQueryData({
    ...documentQuestionCountsQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, code },
      query: editionId ? { editionId } : {},
    }),
    select: (result: typeof DocumentQuestionCountsResponse.Type) =>
      new Map<DocumentSectionAddress, DocumentUnitQuestionCount>(
        result.units.map(unit => [unit.address, unit]),
      ),
  })

  useScrollToUnit(jednostka)

  return (
    <article
      aria-label="Treść dokumentu"
      className="relative flex flex-col gap-6"
    >
      <DocumentUnits
        tree={tree}
        unitProps={section => ({ 'data-highlighted': section.address === jednostka })}
        gutter={section => {
          const linkedQuestions = questionCounts?.get(section.address)

          return linkedQuestions && <UnitLinkedQuestions unit={linkedQuestions} />
        }}
      />
    </article>
  )
}
