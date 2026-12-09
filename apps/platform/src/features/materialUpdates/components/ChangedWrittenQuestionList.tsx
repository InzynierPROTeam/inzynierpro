import { changedWrittenQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/material-updates/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Link } from '@tanstack/react-router'
import { CircleAlert, CircleCheck } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { materialUpdateRouteApi } from '../utils'
import { ChangedQuestionItem, ChangedQuestionItemSkeleton } from './ChangedQuestionItem'

export const ChangedWrittenQuestionList = () => (
  <section
    aria-labelledby="changed-written-questions"
    className="flex flex-col gap-4"
  >
    <h2
      id="changed-written-questions"
      className="text-xl font-semibold"
    >
      Pytania pisemne
    </h2>
    <ItemGroup render={<ul />}>
      <SuspenseQueryWrapper
        fallback={<ChangedWrittenQuestionListSkeleton />}
        errorFallback={({ reset }) => <ChangedWrittenQuestionListError reset={reset} />}
      >
        <ChangedWrittenQuestionListContent />
      </SuspenseQueryWrapper>
    </ItemGroup>
  </section>
)

const ChangedWrittenQuestionListContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { materialUpdateId } = materialUpdateRouteApi.useParams()

  return (
    <SuspenseInfiniteQuery
      options={changedWrittenQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, materialUpdateId },
        query: {},
      })}
      isDataEmpty={questions => questions.pages.every(page => page.data.length === 0)}
      noDataFallback={<ChangedWrittenQuestionListEmpty />}
    >
      {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(question => (
              <ChangedQuestionItem
                key={question.questionId}
                change={question.change}
                changedAt={question.changedAt}
                source={question.document.title}
                link={
                  question.isWithdrawn ? undefined : (
                    <Link
                      to="/pisemny/pytanie/$questionId"
                      params={{ questionId: question.questionId }}
                    />
                  )
                }
              >
                {question.body}
              </ChangedQuestionItem>
            ))}
          {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
            <li className="flex flex-col">
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </li>
          )}
        </>
      )}
    </SuspenseInfiniteQuery>
  )
}

const ChangedWrittenQuestionListSkeleton = () => (
  <>
    <ChangedQuestionItemSkeleton />
    <ChangedQuestionItemSkeleton />
    <ChangedQuestionItemSkeleton />
  </>
)

const ChangedWrittenQuestionListEmpty = () => (
  <Empty className="w-full max-w-2xl self-center">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleCheck />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Bez zmian</EmptyTitle>
      <EmptyDescription>Brak zmian w pytaniach pisemnych.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

type ChangedWrittenQuestionListErrorProps = { reset: () => void }

const ChangedWrittenQuestionListError: React.FC<ChangedWrittenQuestionListErrorProps> = ({
  reset,
}) => (
  <Empty
    role="alert"
    className="w-full max-w-2xl self-center"
  >
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać zmian w pytaniach pisemnych</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
