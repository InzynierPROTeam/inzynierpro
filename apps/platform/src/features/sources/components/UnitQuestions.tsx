import type { DocumentQuestionCountsResponse } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { documentQuestionCountsQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { referenceDocumentRouteApi } from '../utils'
import { UnitLinkedQuestions } from './UnitLinkedQuestions'

type UnitQuestionsProps = { address: DocumentSectionAddress }

export const UnitQuestions: React.FC<UnitQuestionsProps> = ({ address }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { wydanie: editionId } = referenceDocumentRouteApi.useSearch()
  const { code } = referenceDocumentRouteApi.useParams()

  return (
    <SuspenseQueryWrapper errorFallback={() => null}>
      <SuspenseQuery
        options={{
          ...documentQuestionCountsQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, code },
            query: editionId ? { editionId } : {},
          }),
          select: ({ units }: typeof DocumentQuestionCountsResponse.Type) =>
            units.find(unit => unit.address === address) ?? null,
        }}
        isDataEmpty={unit => unit === null}
        noDataFallback={null}
      >
        {unit => <UnitLinkedQuestions unit={unit} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
