import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { getWrittenQuestionQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Schema } from 'effect'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { questionRouteApi } from '../utils/routes'

type QuestionBoundaryProps = {
  fallback: React.ReactNode
  children: React.ReactNode
}

export const QuestionBoundary: React.FC<QuestionBoundaryProps> = ({ fallback, children }) => (
  <SuspenseQueryWrapper
    fallback={fallback}
    errorFallback={props =>
      Schema.is(CatalogueQuestionNotFound)(props.error) ? null : <DefaultErrorFallback {...props} />
    }
  >
    <ExistingQuestion>{children}</ExistingQuestion>
  </SuspenseQueryWrapper>
)

const ExistingQuestion: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()
  const params = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={getWrittenQuestionQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {() => children}
    </SuspenseQuery>
  )
}
