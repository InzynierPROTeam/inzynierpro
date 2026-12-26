import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { getExamBlueprintPathPreviewQueryOptions } from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { BlueprintPathAvailability } from './BlueprintPathAvailability'

type BlueprintPathPreviewProps = {
  blueprintId: ExamBlueprintId
  pathId: QualificationPathId
  assigned: boolean
}

export const BlueprintPathPreview = ({
  blueprintId,
  pathId,
  assigned,
}: BlueprintPathPreviewProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-32 w-full" />}>
      <SuspenseQuery
        options={getExamBlueprintPathPreviewQueryOptions(apiHttpClient, session.user.id, {
          params: { blueprintId, pathId },
        })}
        isDataEmpty={() => false}
      >
        {preview => (
          <BlueprintPathAvailability
            blueprintId={blueprintId}
            pathId={pathId}
            assigned={assigned}
            preview={preview}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
