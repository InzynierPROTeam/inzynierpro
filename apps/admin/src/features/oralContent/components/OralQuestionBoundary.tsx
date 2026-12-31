import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Schema } from 'effect'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { ClassificationPaths } from '~admin/features/content/components/ClassificationFields'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { oralQuestionRoute } from '../utils/routes'

type OralQuestionBoundaryProps = {
  fallback: React.ReactNode
  children: React.ReactNode
}

export const OralQuestionBoundary: React.FC<OralQuestionBoundaryProps> = ({
  fallback,
  children,
}) => (
  <SuspenseQueryWrapper
    fallback={fallback}
    errorFallback={props =>
      Schema.is(CatalogueQuestionNotFound)(props.error) ? null : <DefaultErrorFallback {...props} />
    }
  >
    <ExistingOralQuestion>{children}</ExistingOralQuestion>
  </SuspenseQueryWrapper>
)

const ExistingOralQuestion: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {question => <ClassificationPaths value={question.paths}>{children}</ClassificationPaths>}
    </SuspenseQuery>
  )
}
