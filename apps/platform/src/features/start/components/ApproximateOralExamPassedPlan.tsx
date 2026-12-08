import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Button } from '@inzpro/ui/components/button'
import { formatDate } from '@inzpro/utils/date'
import type React from 'react'
import { OralExamDateDialog } from '~platform/features/processGuide/components/OralExamDateDialog'

import { ExamPassedPlan } from './DailyPlanDetails'

type ApproximateOralExamPassedPlanProps = { examDate: UtcIsoDateTime }

export const ApproximateOralExamPassedPlan: React.FC<ApproximateOralExamPassedPlanProps> = ({
  examDate,
}) => (
  <ExamPassedPlan
    title="Orientacyjny termin egzaminu minął"
    description={`Planowaliśmy naukę do ${formatDate(examDate)}, orientacyjnego terminu egzaminu ustnego. Podaj dzień z zawiadomienia z izby, a dopasujemy plan.`}
    action={
      <OralExamDateDialog
        trigger={
          <Button
            variant="outline"
            size="sm"
          >
            Podaj termin egzaminu
          </Button>
        }
      />
    }
  />
)
