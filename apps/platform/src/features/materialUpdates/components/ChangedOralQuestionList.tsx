import { changedOralQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/material-updates/queries'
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
import { RichText } from '@inzpro/ui/components/rich-text'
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

export const ChangedOralQuestionList = () => (
  <section
    aria-labelledby="changed-oral-questions"
    className="flex flex-col gap-4"
  >
    <h2
      id="changed-oral-questions"
      className="text-xl font-semibold"
    >
      Pytania ustne
    </h2>
    <ItemGroup render={<ul />}>
      <SuspenseQueryWrapper
        fallback={<ChangedOralQuestionListSkeleton />}
        errorFallback={({ reset }) => <ChangedOralQuestionListError reset={reset} />}
      >
        <ChangedOralQuestionListContent />
      </SuspenseQueryWrapper>
    </ItemGroup>
  </section>
)

const ChangedOralQuestionListContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { materialUpdateId } = materialUpdateRouteApi.useParams()

  return (
    <SuspenseInfiniteQuery
      options={changedOralQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, materialUpdateId },
        query: {},
      })}
      isDataEmpty={questions => questions.pages.every(page => page.data.length === 0)}
      noDataFallback={<ChangedOralQuestionListEmpty />}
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
                source={question.category.name}
                link={
                  question.isWithdrawn ? undefined : (
                    <Link
                      to="/ustny/pytanie/$questionId"
                      params={{ questionId: question.questionId }}
                    />
                  )
                }
              >
                <RichText
                  content={question.body.content}
                  assets={question.body.assets}
                />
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

const ChangedOralQuestionListSkeleton = () => (
  <>
    <ChangedQuestionItemSkeleton />
    <ChangedQuestionItemSkeleton />
    <ChangedQuestionItemSkeleton />
  </>
)

const ChangedOralQuestionListEmpty = () => (
  <Empty className="w-full max-w-2xl self-center">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleCheck />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Bez zmian</EmptyTitle>
      <EmptyDescription>Brak zmian w pytaniach ustnych.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

type ChangedOralQuestionListErrorProps = { reset: () => void }

const ChangedOralQuestionListError: React.FC<ChangedOralQuestionListErrorProps> = ({ reset }) => (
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
      <EmptyTitle>Nie udało się wczytać zmian w pytaniach ustnych</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
