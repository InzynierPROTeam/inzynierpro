import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { favoriteQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { FavoriteQuestionItem } from './FavoriteQuestionItem'
import { NoFavoriteQuestions } from './NoFavoriteQuestions'

type FavoriteQuestionListProps = { documentId?: ReferenceDocumentId }

export const FavoriteQuestionList: React.FC<FavoriteQuestionListProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper>
      <SuspenseInfiniteQuery
        options={favoriteQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { documentId },
        })}
        isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
        noDataFallback={<NoFavoriteQuestions isCategory={documentId !== undefined} />}
      >
        {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
          <div className="flex flex-col gap-4">
            <ItemGroup render={<ul />}>
              {data.pages
                .flatMap(page => page.data)
                .map(question => (
                  <FavoriteQuestionItem
                    key={question.questionId}
                    question={question}
                  />
                ))}
            </ItemGroup>
            <InfiniteQueryFooter
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              fetchNextPage={fetchNextPage}
            />
          </div>
        )}
      </SuspenseInfiniteQuery>
    </SuspenseQueryWrapper>
  )
}
