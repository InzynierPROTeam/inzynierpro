import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { linkedWrittenQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from '@inzpro/ui/components/item'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { referenceDocumentRouteApi } from '../utils'
import { LinkedQuestionListSkeleton } from './LinkedQuestionListSkeleton'

type LinkedWrittenQuestionListProps = { address: DocumentSectionAddress }

export const LinkedWrittenQuestionList: React.FC<LinkedWrittenQuestionListProps> = ({
  address,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { code } = referenceDocumentRouteApi.useParams()
  const { wydanie: editionId } = referenceDocumentRouteApi.useSearch()

  return (
    <ItemGroup>
      <SuspenseQueryWrapper fallback={<LinkedQuestionListSkeleton />}>
        <SuspenseInfiniteQuery
          options={linkedWrittenQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, code },
            query: editionId ? { address, editionId } : { address },
          })}
          isDataEmpty={() => false}
        >
          {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
            <>
              {data.pages
                .flatMap(page => page.data)
                .map(question => (
                  <Item
                    key={question.questionId}
                    variant="background-soft"
                    render={
                      <Link
                        to="/pisemny/pytanie/$questionId"
                        params={{ questionId: question.questionId }}
                      />
                    }
                  >
                    <ItemContent>
                      <ItemTitle className="line-clamp-3">{question.body}</ItemTitle>
                    </ItemContent>
                    <ItemActions>
                      <ChevronRight aria-hidden="true" />
                    </ItemActions>
                  </Item>
                ))}
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={() => void fetchNextPage()}
              />
            </>
          )}
        </SuspenseInfiniteQuery>
      </SuspenseQueryWrapper>
    </ItemGroup>
  )
}
